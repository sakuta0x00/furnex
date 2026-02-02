import {CustomEvents, EventStates} from "../../../types";
import {jsonDB} from "../../../jsondb";
import {nanoid} from "nanoid";
import {
  ChannelType,
  EmbedBuilder,
  Guild,
  GuildAuditLogsEntry,
  PermissionFlagsBits,
  time,
  TimestampStyles
} from "discord.js";
import ViolationLog from "../../../schemas/log";
import {getThemeColor} from "../../../functions";
import {clearRolesWithQuarantine} from "../../../utils/clearRolesWithQuarantine";
import ms from "ms";

const violators: {[key: string]: Array<{ id: string, targetId: string, message: string, oldTimeout: any, newTimeout: any }>} = {}

// Функция для восстановления таймаута
const restoreTimeout = async (guild: Guild, targetId: string, oldTimeout: any, newTimeout: any, actionType: string) => {
  try {
    const member = await guild.members.fetch(targetId);
    if (!member) {
      console.log(`❌ Member ${targetId} not found for timeout restoration`);
      return false;
    }

    console.log(`🔄 Restoring timeout for: ${member.user.tag}, action: ${actionType}`);
    console.log(`🔍 Old timeout: ${oldTimeout}, New timeout: ${newTimeout}`);
    
    if (actionType === CustomEvents.TimeoutAdd) {
      // Если был выдан таймаут, снимаем его (отменяем действие)
      await member.timeout(null, 'AntiCrash: Timeout restoration - removing timeout');
      console.log(`✅ Timeout removed from: ${member.user.tag}`);
      return true;
    } else if (actionType === CustomEvents.TimeoutRemove && oldTimeout) {
      // Если был снят таймаут, возвращаем его обратно
      const timeoutDate = new Date(oldTimeout as string);
      if (timeoutDate > new Date()) {
        const timeoutMs = timeoutDate.getTime() - Date.now();
        await member.timeout(timeoutMs, 'AntiCrash: Timeout restoration - restoring timeout');
        console.log(`✅ Timeout restored for: ${member.user.tag} until ${timeoutDate}`);
        return true;
      } else {
        console.log(`⚠️ Old timeout ${timeoutDate} has already expired, cannot restore`);
      }
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Failed to restore timeout for ${targetId}:`, error);
    return false;
  }
}

export const HandleTimeout = async (memberUpdateLog: GuildAuditLogsEntry, guild: Guild) => {
  const change = memberUpdateLog.changes[0]
  if (change.key !== "communication_disabled_until") return

  const {executorId, targetId} = memberUpdateLog
  if (!executorId || executorId === guild.ownerId || !targetId) return

  const clientMember = await guild.members.fetch(guild.client.user.id)
  const executorMember = await guild.members.fetch(executorId)

  const clientHighest = clientMember.roles.highest
  const executorHighest = executorMember.roles.highest

  if (clientHighest.rawPosition <= executorHighest.rawPosition) return

  const type = change.new ? CustomEvents.TimeoutAdd : CustomEvents.TimeoutRemove

  const eventSettings = await jsonDB.getData(`/${guild.id}/${type}`)
  if (eventSettings.whitelist.includes(executorId)) return

  const search = nanoid(8)

  let message = time(new Date(), TimestampStyles.ShortDate);
  if (change.new) message += ` Выдача таймаута <@${targetId}> до: ${time(new Date(`${change.new}`), TimestampStyles.ShortTime)}`
  else message += ` Снятие таймаута <@${targetId}> (${time(new Date(`${change.old}`), TimestampStyles.ShortTime)})`

  const vObj = {id: search, targetId, message, oldTimeout: change.old, newTimeout: change.new}
  if (violators.hasOwnProperty(executorId)) {
    violators[executorId].push(vObj)
  } else {
    violators[executorId] = [vObj]
  }

  await ViolationLog.create({
    userid: executorId,
    event: type,
    target_id: targetId,
    type: type === CustomEvents.TimeoutAdd ? "Выдача таймаута" : "Снятие таймаута",
    message, guild_id: guild.id,
  })

  console.log(`📊 Timeout violator count for ${executorId}: ${violators[executorId].length}/${eventSettings.actions_limit}`)

  // Если лимит 0, срабатываем сразу, иначе проверяем превышение лимита
  const limitExceeded = eventSettings.actions_limit === 0 || violators[executorId].length > eventSettings.actions_limit;

  if (limitExceeded) {
    console.log(`🚨 TIMEOUT LIMIT EXCEEDED! Taking action...`)
    const embed = new EmbedBuilder()
      .setTitle(`АнтиКраш Система — ${type === CustomEvents.TimeoutAdd ? "Выдача таймаута" : "Снятие таймаута"}`)
      .addFields({
        name: "Пользователь",
        value: `<@${executorId}>`,
        inline: true,
      }, {
        name: `Нарушений (${violators[executorId].length})`,
        value: [...new Set(violators[executorId].map(v => `<@${v.targetId}>`))].join("\n") || "Пусто",
        inline: true,
      }, {name: '\u200b', value: '\u200b', inline: true}, {
        name: `Изменения`,
        value: violators[executorId].map(v => v.message).reverse().join("\n").slice(0, 1024) || "Пусто",
      })
      .setColor(getThemeColor("default"))

    switch (eventSettings.state) {
      case EventStates.OFFLINE:
        embed.addFields({name: "Наказание", value: "Событие не отслеживается"})
        break
      case EventStates.DELETING_ROLES:
        const punishmentText = await clearRolesWithQuarantine(executorMember, [PermissionFlagsBits.ModerateMembers], guild.id);
        embed.addFields({name: "Наказание", value: punishmentText})
        break
      case EventStates.KICK_MEMBER:
        executorMember.kick(EventStates.KICK_MEMBER).catch(console.error)
        embed.addFields({name: "Наказание", value: "Кик"})
        break
      case EventStates.BAN_MEMBER:
        executorMember.ban({reason: EventStates.BAN_MEMBER}).catch(console.error)
        embed.addFields({name: "Наказание", value: "Бан"})
        break
    }

    // Восстанавливаем таймауты
    console.log(`🔄 Starting timeout restoration...`);
    let restoredCount = 0;
    
    for (const violation of violators[executorId]) {
      const restored = await restoreTimeout(guild, violation.targetId, violation.oldTimeout, violation.newTimeout, type);
      if (restored) {
        restoredCount++;
      }
    }
    
    if (restoredCount > 0) {
      embed.addFields({
        name: "Восстановление",
        value: `Восстановлено таймаутов: ${restoredCount}`,
        inline: true
      });
      console.log(`🎉 Successfully restored ${restoredCount} timeouts`);
    }

    await ViolationLog.create({
      userid: executorId,
      event: type,
      type: "Выдача/Снятие таймаута",
      message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**. Восстановлено таймаутов: ${restoredCount}`,
      guild_id: guild.id,
    })

    if (eventSettings.logs) {
      const channel = await guild.channels.fetch(eventSettings.logs);
      if (channel && channel.type === ChannelType.GuildText) {
        channel.send({embeds: [embed]}).catch(console.error)
      }
    }
  }

  setTimeout(() => {
    try {
      violators[executorId] = violators[executorId].filter(v => v.id !== search)
      if (!violators[executorId].length) delete violators[executorId]
    } catch (e) {

    }
  }, eventSettings.time_limit)
}