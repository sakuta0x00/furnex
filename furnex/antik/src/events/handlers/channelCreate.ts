import {
  ChannelType,
  EmbedBuilder,
  Events,
  Guild,
  GuildAuditLogsEntry,
  PermissionFlagsBits
} from "discord.js";
import {clearRolesWithQuarantine} from "../../utils/clearRolesWithQuarantine";
import {EventStates, Violators} from "../../types";
import {getThemeColor} from "../../functions";
import ViolationLog from "../../schemas/log";
import {jsonDB} from "../../jsondb";
import ms from "ms";
import {handleTimedViolation} from "./timedViolation";

const violators: Violators = {}

export const HandleChannelCreate = async (channelCreateLog: GuildAuditLogsEntry, guild: Guild) => {
  const {executorId, targetId: channelId} = channelCreateLog

  if (!channelId || !executorId) return
  if (executorId === guild.ownerId) return

  const eventSettings = await jsonDB.getData(`/${guild.id}/${Events.ChannelCreate}`)
  if (eventSettings.whitelist.includes(executorId)) return

  await ViolationLog.create({
    userid: executorId,
    type: "Создание канала",
    event: Events.ChannelCreate,
    target_id: channelId,
    message: `Создан канал <#${channelId}>`,
    guild_id: guild.id,
  })

  if (violators.hasOwnProperty(executorId)) {
    violators[executorId].push(channelId)
  } else {
    violators[executorId] = [channelId]
  }

  if (violators[executorId].length > eventSettings.actions_limit) {
    const clientMember = await guild.members.fetch(guild.client.user.id)
    const executorMember = await guild.members.fetch(executorId)

    const clientHighest = clientMember.roles.highest
    const executorHighest = executorMember.roles.highest

    const embed = new EmbedBuilder()
      .setTitle("АнтиКраш Система — Создание канала")
      .addFields({
        name: "Пользователь",
        value: `<@${executorId}>`,
        inline: true,
      }, {
        name: `Нарушений (${violators[executorId].length})`,
        value: violators[executorId].map(id => `<#${id}>`).join("\n") || "Пусто",
        inline: true,
      }, {name: '\u200b', value: '\u200b', inline: true})
      .setColor(getThemeColor("default"))

    if (clientHighest.rawPosition > executorHighest.rawPosition) {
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
    }

    embed.setFooter({text: "Созданные каналы удалены"})
    for (const id of violators[executorId]) {
      try {
        const channel = await guild.channels.fetch(id)
        if (channel) channel.delete().catch(console.error)
      } catch (e) {
        console.error(e)
      }
    }

    await ViolationLog.create({
      userid: executorId,
      guild_id: guild.id,
      event: Events.ChannelCreate,
      type: "Лимит создания каналов",
      message: `Превышен лимит **${eventSettings.actions_limit}** созданных каналов за **${ms(eventSettings.time_limit, {long: true})}**, каналы удалены`,
    })

    if (eventSettings.logs) {
      const channel = await guild.channels.fetch(eventSettings.logs);
      if (channel && channel.type === ChannelType.GuildText) {
        channel.send({embeds: [embed]}).catch(console.error)
      }
    }
  }

  handleTimedViolation(violators, executorId, channelId, eventSettings.time_limit)
}
