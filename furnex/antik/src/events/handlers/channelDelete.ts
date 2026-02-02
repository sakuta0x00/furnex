import {
  ChannelType,
  EmbedBuilder,
  Events,
  Guild,
  GuildAuditLogsEntry, GuildChannel,
  PermissionFlagsBits,
  CategoryChannel,
  TextChannel,
  VoiceChannel,
  ForumChannel,
  StageChannel,
  NewsChannel
} from "discord.js";
import {clearRolesWithQuarantine} from "../../utils/clearRolesWithQuarantine";
import {EventStates, Violators} from "../../types";
import {getThemeColor} from "../../functions";
import ViolationLog from "../../schemas/log";
import {jsonDB} from "../../jsondb";
import ms from "ms";
import {handleTimedViolation} from "./timedViolation";

const violators: Violators = {}

// Хранилище информации о удаленных каналах для восстановления
const deletedChannelsInfo: {[key: string]: {
  name: string;
  type: ChannelType;
  parentId: string | null;
  position: number;
  topic?: string;
  nsfw?: boolean;
  bitrate?: number;
  userLimit?: number;
  rateLimitPerUser?: number;
  permissionOverwrites?: any[];
}} = {}

const channelConvertType: {[key: number]: string} = {
  0: "Серверный текстовый",
  1: "-",
  2: "Серверный голосовой",
  3: "-",
  4: "Серверная категория",
  5: "Канал анонсов",
  6: "-",
  7: "-",
  8: "-",
  9: "-",
  10: "Ветка с анонсами",
  11: "Публичная ветка",
  12: "Приватная ветка",
  13: "Трибуна",
  14: "Папка",
  15: "Форум",
}

// Функция для восстановления канала
const restoreChannel = async (guild: Guild, channelInfo: any) => {
  try {
    console.log(`🔄 Restoring channel: ${channelInfo.name} (type: ${channelInfo.type})`);
    
    let restoredChannel;
    
    switch (channelInfo.type) {
      case ChannelType.GuildText:
        restoredChannel = await guild.channels.create({
          name: channelInfo.name,
          type: ChannelType.GuildText,
          parent: channelInfo.parentId,
          position: channelInfo.position,
          topic: channelInfo.topic,
          nsfw: channelInfo.nsfw,
          rateLimitPerUser: channelInfo.rateLimitPerUser,
          permissionOverwrites: channelInfo.permissionOverwrites,
          reason: 'AntiCrash: Channel restoration'
        });
        break;
        
      case ChannelType.GuildVoice:
        restoredChannel = await guild.channels.create({
          name: channelInfo.name,
          type: ChannelType.GuildVoice,
          parent: channelInfo.parentId,
          position: channelInfo.position,
          bitrate: channelInfo.bitrate,
          userLimit: channelInfo.userLimit,
          permissionOverwrites: channelInfo.permissionOverwrites,
          reason: 'AntiCrash: Channel restoration'
        });
        break;
        
      case ChannelType.GuildCategory:
        restoredChannel = await guild.channels.create({
          name: channelInfo.name,
          type: ChannelType.GuildCategory,
          position: channelInfo.position,
          permissionOverwrites: channelInfo.permissionOverwrites,
          reason: 'AntiCrash: Channel restoration'
        });
        break;
        
      case ChannelType.GuildAnnouncement:
        restoredChannel = await guild.channels.create({
          name: channelInfo.name,
          type: ChannelType.GuildAnnouncement,
          parent: channelInfo.parentId,
          position: channelInfo.position,
          topic: channelInfo.topic,
          nsfw: channelInfo.nsfw,
          permissionOverwrites: channelInfo.permissionOverwrites,
          reason: 'AntiCrash: Channel restoration'
        });
        break;
        
      case ChannelType.GuildStageVoice:
        restoredChannel = await guild.channels.create({
          name: channelInfo.name,
          type: ChannelType.GuildStageVoice,
          parent: channelInfo.parentId,
          position: channelInfo.position,
          bitrate: channelInfo.bitrate,
          permissionOverwrites: channelInfo.permissionOverwrites,
          reason: 'AntiCrash: Channel restoration'
        });
        break;
        
      case ChannelType.GuildForum:
        restoredChannel = await guild.channels.create({
          name: channelInfo.name,
          type: ChannelType.GuildForum,
          parent: channelInfo.parentId,
          position: channelInfo.position,
          topic: channelInfo.topic,
          nsfw: channelInfo.nsfw,
          rateLimitPerUser: channelInfo.rateLimitPerUser,
          permissionOverwrites: channelInfo.permissionOverwrites,
          reason: 'AntiCrash: Channel restoration'
        });
        break;
        
      default:
        // Для других типов каналов создаем текстовый канал
        restoredChannel = await guild.channels.create({
          name: channelInfo.name,
          type: ChannelType.GuildText,
          parent: channelInfo.parentId,
          position: channelInfo.position,
          permissionOverwrites: channelInfo.permissionOverwrites,
          reason: 'AntiCrash: Channel restoration (fallback to text)'
        });
        break;
    }
    
    console.log(`✅ Channel restored: ${restoredChannel.name} (${restoredChannel.id})`);
    return restoredChannel;
    
  } catch (error) {
    console.error(`❌ Failed to restore channel ${channelInfo.name}:`, error);
    return null;
  }
}

export const HandleChannelDelete = async (channelDeleteLog: GuildAuditLogsEntry, guild: Guild) => {
  const {executorId, targetId: channelId, target } = channelDeleteLog
  const channel = target as GuildChannel

  console.log(`🔍 Channel Delete Debug:`)
  console.log(`- Executor: ${executorId}`)
  console.log(`- Guild Owner: ${guild.ownerId}`)
  console.log(`- Channel: ${channel?.name} (${channelId})`)

  if (executorId === guild.ownerId) {
    console.log(`❌ Skipped: Executor is guild owner`)
    return
  }
  if (!channelId || !executorId) {
    console.log(`❌ Skipped: Missing channelId or executorId`)
    return
  }

  const eventSettings = await jsonDB.getData(`/${guild.id}/${Events.ChannelDelete}`)
  console.log(`⚙️ Event Settings:`, eventSettings)
  
  if (eventSettings.whitelist.includes(executorId)) {
    console.log(`❌ Skipped: User ${executorId} is in whitelist`)
    return
  }

  if (!channel) {
    console.log(`❌ Skipped: Channel not found`)
    return
  }

  // Сохраняем информацию о канале для возможного восстановления
  const channelInfo = {
    name: channel.name,
    type: channel.type,
    parentId: channel.parentId,
    position: channel.position,
    topic: (channel as TextChannel).topic || undefined,
    nsfw: (channel as TextChannel).nsfw || undefined,
    bitrate: (channel as VoiceChannel).bitrate || undefined,
    userLimit: (channel as VoiceChannel).userLimit || undefined,
    rateLimitPerUser: (channel as TextChannel).rateLimitPerUser || undefined,
    permissionOverwrites: channel.permissionOverwrites?.cache ? 
      Array.from(channel.permissionOverwrites.cache.values()).map(overwrite => ({
        id: overwrite.id,
        type: overwrite.type,
        allow: overwrite.allow.bitfield.toString(),
        deny: overwrite.deny.bitfield.toString()
      })) : []
  };
  
  deletedChannelsInfo[channelId] = channelInfo;
  console.log(`💾 Saved channel info for restoration: ${channel.name}`);

  const search = `${channel.name}:${channel.type}:${channel.parentId}`

  await ViolationLog.create({
    userid: executorId,
    guild_id: guild.id,
    target_id: channelId,
    type: "Удаление канала",
    event: Events.ChannelDelete,
    message: `Название: **${channel.name}** \n ID: <#${channel.id}> \n ID категории: ${channel.parentId} \n Тип канала: ${channelConvertType[channel.type]}`,
  })

  if (violators.hasOwnProperty(executorId)) {
    violators[executorId].push(search)
  } else {
    violators[executorId] = [search]
  }

  console.log(`📊 Violator count for ${executorId}: ${violators[executorId].length}/${eventSettings.actions_limit}`)

  // Если лимит 0, срабатываем сразу, иначе проверяем превышение лимита
  const limitExceeded = eventSettings.actions_limit === 0 || violators[executorId].length > eventSettings.actions_limit;

  if (limitExceeded) {
    console.log(`🚨 LIMIT EXCEEDED! Taking action...`)
    
    const embed = new EmbedBuilder()
      .setTitle("АнтиКраш Система — Удаление канала")
      .addFields({
        name: "Пользователь",
        value: `<@${executorId}>`,
        inline: true,
      }, {
        name: `Нарушений (${violators[executorId].length})`,
        value: violators[executorId].map(id => id).join("\n") || "Пусто",
        inline: true,
      }, {name: '\u200b', value: '\u200b', inline: true})
      .setColor(getThemeColor("default"))

    const clientMember = await guild.members.fetch(guild.client.user.id)
    const executorMember = await guild.members.fetch(executorId)

    const clientHighest = clientMember.roles.highest
    const executorHighest = executorMember.roles.highest

    console.log(`🔒 Role positions: Bot=${clientHighest.rawPosition}, User=${executorHighest.rawPosition}`)

    if (clientHighest.rawPosition > executorHighest.rawPosition) {
      console.log(`✅ Bot has higher role, executing punishment: ${eventSettings.state}`)
      switch (eventSettings.state) {
        case EventStates.OFFLINE:
          embed.addFields({name: "Наказание", value: "Событие не отслеживается"})
          break
        case EventStates.DELETING_ROLES:
          const punishmentText = await clearRolesWithQuarantine(executorMember, [PermissionFlagsBits.ManageChannels], guild.id);
          embed.addFields({name: "Наказание", value: punishmentText})
          console.log(`🔧 Roles cleared for user ${executorId}`)
          break
        case EventStates.KICK_MEMBER:
          executorMember.kick(EventStates.KICK_MEMBER).catch(console.error)
          embed.addFields({name: "Наказание", value: "Кик"})
          console.log(`👢 User ${executorId} kicked`)
          break
        case EventStates.BAN_MEMBER:
          executorMember.ban({reason: EventStates.BAN_MEMBER}).catch(console.error)
          embed.addFields({name: "Наказание", value: "Бан"})
          console.log(`🔨 User ${executorId} banned`)
          break
      }
    } else {
      console.log(`❌ Bot doesn't have higher role, cannot punish user`)
    }

    // Восстанавливаем удаленные каналы
    console.log(`🔄 Starting channel restoration...`);
    let restoredCount = 0;
    
    for (const violationId of violators[executorId]) {
      const [channelName, channelType, parentId] = violationId.split(':');
      
      // Ищем информацию о канале в нашем хранилище
      for (const [deletedChannelId, channelInfo] of Object.entries(deletedChannelsInfo)) {
        if (channelInfo.name === channelName && channelInfo.type.toString() === channelType) {
          const restoredChannel = await restoreChannel(guild, channelInfo);
          if (restoredChannel) {
            restoredCount++;
            console.log(`✅ Restored channel: ${restoredChannel.name}`);
          }
          // Удаляем информацию о канале после восстановления
          delete deletedChannelsInfo[deletedChannelId];
          break;
        }
      }
    }
    
    if (restoredCount > 0) {
      embed.addFields({
        name: "Восстановление",
        value: `Восстановлено каналов: ${restoredCount}`,
        inline: true
      });
      console.log(`🎉 Successfully restored ${restoredCount} channels`);
    }

    await ViolationLog.create({
      userid: executorId,
      guild_id: guild.id,
      type: "Удаление каналов",
      event: Events.ChannelDelete,
      message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**. Восстановлено каналов: ${restoredCount}`,
    })

    if (eventSettings.logs) {
      const channel = await guild.channels.fetch(eventSettings.logs);
      if (channel && channel.type === ChannelType.GuildText) {
        channel.send({embeds: [embed]}).catch(console.error)
      }
    }
  } else {
    console.log(`✅ Under limit, no action taken`)
  }

  handleTimedViolation(violators, executorId, search, eventSettings.time_limit)
}
