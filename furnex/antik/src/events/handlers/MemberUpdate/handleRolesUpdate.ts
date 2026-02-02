import {
  AuditLogChange,
  AuditLogEvent,
  ChannelType,
  EmbedBuilder, Guild, GuildAuditLogsEntry,
  PermissionFlagsBits,
  time, APIRole,
  TimestampStyles
} from "discord.js";
import {nanoid} from "nanoid";
import ms from "ms";
import {CustomEvents, EventStates} from "../../../types";
import {jsonDB} from "../../../jsondb";
import ViolationLog from "../../../schemas/log";
import {getThemeColor} from "../../../functions";
import {clearRolesWithQuarantine} from "../../../utils/clearRolesWithQuarantine";

const violators: {[key: string]: Array<{ id: string, targetId: string, changes: AuditLogChange[],  message: string}>} = {}

export const handleMemberRolesUpdate = async (memberRoleUpdateLog: GuildAuditLogsEntry, guild: Guild) => {
  try {
    if (memberRoleUpdateLog.action != AuditLogEvent.MemberRoleUpdate) return

    const {executorId, targetId} = memberRoleUpdateLog
    if (
      !executorId || !targetId ||
      executorId === process.env.CLIENT_ID ||
      executorId === guild.ownerId ||
      executorId == targetId
    ) return

    const clientMember = await guild.members.fetch(guild.client.user.id)
    const executorMember = await guild.members.fetch(executorId)
    const targetMember = await guild.members.fetch(targetId)

    const clientHighest = clientMember.roles.highest
    const executorHighest = executorMember.roles.highest

    if (clientHighest.rawPosition <= executorHighest.rawPosition) return

    let event = CustomEvents.MemberRolesUpdate
    let eventSettings = await jsonDB.getData(`/${guild.id}/${event}`)
    if (eventSettings.whitelist.includes(executorId)) return

    const search = nanoid(8)

    const message =  memberRoleUpdateLog.changes.map(change => {
      if (change.key === "$add") {
        if (change.new && Array.isArray(change.new)) {
          return `・Добавлено: ${change.new.map(role => `<@&${(role as APIRole)?.id}>`).join(" ")}`
        }
      } else if (change.key === "$remove") { // @ts-ignore
        if (change.new && Array.isArray(change.new)) {
          return `・Удалено: ${change.new.map(role => `<@&${(role as APIRole)?.id}>`).join(" ")}`
        }
      }
    }).join("\n").slice(0, 200)

    const vObj = {id: search, targetId, changes: memberRoleUpdateLog.changes, message}
    if (violators.hasOwnProperty(executorId)) {
      violators[executorId].push(vObj)
    } else {
      violators[executorId] = [vObj]
    }

    await ViolationLog.create({
      event,
      userid: executorId,
      target_id: targetId,
      type: `Обновление ролей <@${targetId}> ${time(new Date(), TimestampStyles.ShortDateTime)}`,
      message, guild_id: guild.id,
    })

    const typeText = "Изменение ролей пользователя"

    if (violators[executorId].length > eventSettings.actions_limit) {
      const embed = new EmbedBuilder()
        .setTitle(`АнтиКраш Система — ${typeText}`)
        .addFields({
          name: "Пользователь",
          value: `<@${executorId}>`,
          inline: true,
        }, {
          name: `Нарушений (${violators[executorId].length})`,
          value: violators[executorId].map(v => {
            return `<@${v.targetId}>${v.message}`
          }).join("\n") || "Пусто",
          inline: true,
        }, {name: '\u200b', value: '\u200b', inline: true})
        .setColor(getThemeColor("default"))

      switch (eventSettings.state) {
        case EventStates.OFFLINE:
          embed.addFields({name: "Наказание", value: "Событие не отслеживается"})
          break
        case EventStates.DELETING_ROLES:
          const punishmentTextExecutor = await clearRolesWithQuarantine(executorMember, [PermissionFlagsBits.ManageRoles], guild.id);
          // Убираем наказание цели - наказываем только исполнителя
          embed.addFields({name: "Наказание", value: `Исполнитель: ${punishmentTextExecutor}`})
          break
        case EventStates.KICK_MEMBER:
          executorMember.kick(EventStates.KICK_MEMBER).catch(console.error)
          targetMember.kick(EventStates.KICK_MEMBER).catch(console.error)
          embed.addFields({name: "Наказание", value: "Кик"})
          break
        case EventStates.BAN_MEMBER:
          executorMember.ban({reason: EventStates.BAN_MEMBER}).catch(console.error)
          targetMember.ban({reason: EventStates.BAN_MEMBER}).catch(console.error)
          embed.addFields({name: "Наказание", value: "Бан"})
          break
      }

      await ViolationLog.create({
        event,
        userid: executorId,
        type: typeText,
        message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**`,
        guild_id: guild.id,
      })

      for (const v of violators[executorId]) {
        const member = guild.members.cache.get(v.targetId)
        if (member) {
          for (const change of v.changes) {
            if (change.key == "$add") {
              for (const role of (change.new as APIRole[])) {
                const guildRole = guild.roles.cache.get(role.id)
                if (guildRole) member.roles.remove(guildRole).catch(console.error)
              }
            } else if (change.key == "$remove") {
              for (const role of (change.new as APIRole[])) {
                const guildRole = guild.roles.cache.get(role.id)
                if (guildRole) member.roles.add(guildRole).catch(console.error)
              }
            }
          }
        }
      }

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
  } catch (e) {
    console.error(e)
  }
}