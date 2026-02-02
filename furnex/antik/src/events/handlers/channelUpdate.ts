import {
  ChannelType,
  EmbedBuilder,
  Events,
  Guild,
  GuildAuditLogsEntry,
  PermissionFlagsBits,
  TextChannel,
  VoiceChannel,
  GuildChannel
} from "discord.js";
import {clearRolesWithQuarantine} from "../../utils/clearRolesWithQuarantine";
import {EventStates} from "../../types";
import {getThemeColor} from "../../functions";
import ViolationLog from "../../schemas/log";
import {jsonDB} from "../../jsondb";
import {nanoid} from "nanoid";
import ms from "ms";

const violators: {[key: string]: Array<{ id: string, channelId: string, message: string, oldSettings: any}>} = {}

// Функция для восстановления настроек канала
const restoreChannelSettings = async (guild: Guild, channelId: string, oldSettings: any) => {
  try {
    const channel = await guild.channels.fetch(channelId);
    if (!channel) {
      console.log(`❌ Channel ${channelId} not found for restoration`);
      return false;
    }

    console.log(`🔄 Restoring channel settings for: ${channel.name}`);
    
    const updateData: any = {};
    
    // Восстанавливаем различные настройки в зависимости от того, что было изменено
    if (oldSettings.name !== undefined) {
      updateData.name = oldSettings.name;
      console.log(`🔄 Restoring name: ${oldSettings.name}`);
    }
    
    if (oldSettings.user_limit !== undefined && channel.type === ChannelType.GuildVoice) {
      updateData.userLimit = oldSettings.user_limit;
      console.log(`🔄 Restoring user limit: ${oldSettings.user_limit}`);
    }
    
    if (oldSettings.bitrate !== undefined && channel.type === ChannelType.GuildVoice) {
      updateData.bitrate = oldSettings.bitrate;
      console.log(`🔄 Restoring bitrate: ${oldSettings.bitrate}`);
    }
    
    if (oldSettings.nsfw !== undefined && (channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildAnnouncement)) {
      updateData.nsfw = oldSettings.nsfw;
      console.log(`🔄 Restoring NSFW: ${oldSettings.nsfw}`);
    }
    
    if (oldSettings.topic !== undefined && (channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildAnnouncement)) {
      updateData.topic = oldSettings.topic;
      console.log(`🔄 Restoring topic: ${oldSettings.topic}`);
    }
    
    if (oldSettings.rate_limit_per_user !== undefined && channel.type === ChannelType.GuildText) {
      updateData.rateLimitPerUser = oldSettings.rate_limit_per_user;
      console.log(`🔄 Restoring rate limit: ${oldSettings.rate_limit_per_user}`);
    }

    // Применяем изменения
    if (Object.keys(updateData).length > 0) {
      updateData.reason = 'AntiCrash: Channel settings restoration';
      await channel.edit(updateData);
      console.log(`✅ Channel settings restored for: ${channel.name}`);
      return true;
    } else {
      console.log(`ℹ️ No settings to restore for: ${channel.name}`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ Failed to restore channel settings for ${channelId}:`, error);
    return false;
  }
}

export const HandleChannelUpdate = async (channelUpdateLog: GuildAuditLogsEntry, guild: Guild) => {
  const {executorId, targetId: channelId} = channelUpdateLog

  if (!executorId || !channelId) return
  if (executorId === guild.ownerId) return

  if (!channelUpdateLog.changes.length) return
  let desc = ""
  const oldSettings: any = {}

  for (const ch of channelUpdateLog.changes) {
    const change = {old: 0, new: 0, ...ch}
    switch (change.key) {
      case "user_limit":
        desc += `\nЛимит пользователей: **${change.old}** -> **${change.new}**`
        oldSettings.user_limit = change.old
        break
      case "bitrate":
        desc += `\nБитрейт: **${change.old}** -> **${change.new}**`
        oldSettings.bitrate = change.old
        break
      case "name":
        desc += `\nНазвание: **${change.old}** -> **${change.new}**`
        oldSettings.name = change.old
        break
      case "nsfw":
        desc += `\nNsfw: **${change.old}** -> **${change.new}**`
        oldSettings.nsfw = change.old
        break
      case "topic":
        desc += `\nТема: **${change.old}** -> **${change.new}**`
        oldSettings.topic = change.old
        break
      case "rate_limit_per_user":
        desc += `\nЗадержка сообщений: **${change.old}** -> **${change.new}**`
        oldSettings.rate_limit_per_user = change.old
        break
      default:
        return
    }
  }

  desc = desc.slice(0, 200)

  const clientMember = await guild.members.fetch(guild.client.user.id)
  const executorMember = await guild.members.fetch(executorId)

  const clientHighest = clientMember.roles.highest
  const executorHighest = executorMember.roles.highest

  if (clientHighest.rawPosition <= executorHighest.rawPosition) return

  const eventSettings = await jsonDB.getData(`/${guild.id}/${Events.ChannelUpdate}`)
  if (eventSettings.whitelist.includes(executorId)) return

  const search = nanoid(8)

  console.log(`💾 Saving old channel settings for restoration:`, oldSettings);

  const vObj = {id: search, channelId, message: desc, oldSettings}
  if (violators.hasOwnProperty(executorId)) {
    violators[executorId].push(vObj)
  } else {
    violators[executorId] = [vObj]
  }

  const newChannel = await guild.channels.fetch(channelId)

  await ViolationLog.create({
    userid: executorId,
    type: `Обновление канала ${newChannel}`,
    event: Events.ChannelUpdate,
    target_id: channelId,
    message: desc,
    guild_id: guild.id,
  })

  console.log(`📊 Channel update violator count for ${executorId}: ${violators[executorId].length}/${eventSettings.actions_limit}`)

  // Если лимит 0, срабатываем сразу, иначе проверяем превышение лимита
  const limitExceeded = eventSettings.actions_limit === 0 || violators[executorId].length > eventSettings.actions_limit;

  if (limitExceeded) {
    console.log(`🚨 CHANNEL UPDATE LIMIT EXCEEDED! Taking action...`)
    console.log(executorId)
    console.log(violators)
    
    const embed = new EmbedBuilder()
      .setTitle("АнтиКраш Система — Изменение канала")
      .addFields({
        name: "Пользователь",
        value: `<@${executorId}>`,
        inline: true,
      }, {
        name: `Нарушений (${violators[executorId].length})`,
        value: [...new Set(violators[executorId].map(v => `<#${v.channelId}>`))].join("\n") || "Пусто",
        inline: true,
      }, {name: '\u200b', value: '\u200b', inline: true}, {
        name: `Изменения`,
        value: `${violators[executorId].map(v => `<#${v.channelId}> - ${v.message}`).join("\n").slice(0, 1024)}`,
      })
      .setColor(getThemeColor("default"))

    switch (eventSettings.state) {
      case EventStates.OFFLINE:
        embed.addFields({name: "Наказание", value: "Событие не отслеживается"})
        break
      case EventStates.DELETING_ROLES:
        const punishmentText = await clearRolesWithQuarantine(executorMember, [PermissionFlagsBits.ManageChannels], guild.id);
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

    // Восстанавливаем настройки измененных каналов
    console.log(`🔄 Starting channel settings restoration...`);
    let restoredCount = 0;
    
    for (const violation of violators[executorId]) {
      const restored = await restoreChannelSettings(guild, violation.channelId, violation.oldSettings);
      if (restored) {
        restoredCount++;
      }
    }
    
    if (restoredCount > 0) {
      embed.addFields({
        name: "Восстановление",
        value: `Восстановлено настроек каналов: ${restoredCount}`,
        inline: true
      });
      console.log(`🎉 Successfully restored settings for ${restoredCount} channels`);
    }

    await ViolationLog.create({
      userid: executorId,
      type: "Обновление каналов",
      event: Events.ChannelUpdate,
      message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**. Восстановлено настроек: ${restoredCount}`,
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
