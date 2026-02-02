import {
  AuditLogChange,
  AuditLogEvent,
  ChannelType,
  EmbedBuilder, Guild, GuildAuditLogsEntry,
  PermissionFlagsBits,
  time,
  TimestampStyles
} from "discord.js";
import {nanoid} from "nanoid";
import ms from "ms";
import {CustomEvents, EventStates} from "../../../types";
import {jsonDB} from "../../../jsondb";
import ViolationLog from "../../../schemas/log";
import {getThemeColor} from "../../../functions";
import {clearRolesWithQuarantine} from "../../../utils/clearRolesWithQuarantine";

const violators: {[key: string]: Array<{ id: string, targetId: string, change: AuditLogChange,  message: string}>} = {}

export const handleMemberNicknameUpdate = async (memberUpdateLog: GuildAuditLogsEntry, guild: Guild) => {
  try {
    if (memberUpdateLog.action != AuditLogEvent.MemberUpdate) return

    const nickChanges = memberUpdateLog.changes.filter(change => change.key === "nick")
    if (nickChanges.length === 0) return

    const {executorId, targetId} = memberUpdateLog
    if (
      !executorId || !targetId ||
      executorId === guild.ownerId ||
      executorId == targetId
    ) return

    const clientMember = await guild.members.fetch(guild.client.user.id)
    const executorMember = await guild.members.fetch(executorId)

    const clientHighest = clientMember.roles.highest
    const executorHighest = executorMember.roles.highest

    if (clientHighest.rawPosition <= executorHighest.rawPosition) return

    const change = nickChanges[0]
    const type = CustomEvents.MemberNicknameUpdate

    const eventSettings = await jsonDB.getData(`/${guild.id}/${type}`)
    if (eventSettings.whitelist.includes(executorId)) return

    const search = nanoid(8)
    const message = `${time(new Date(), TimestampStyles.ShortDate)} Изменение никнейма <@${targetId}>: ${change.old} -> ${change.new}`

    const vObj = {id: search, targetId, change, message}
    if (violators.hasOwnProperty(executorId)) {
      violators[executorId].push(vObj)
    } else {
      violators[executorId] = [vObj]
    }

    await ViolationLog.create({
      userid: executorId,
      event: type,
      target_id: targetId,
      type: "Изменение никнейма пользователя",
      message, guild_id: guild.id,
    })

    if (violators[executorId].length > eventSettings.actions_limit) {
      const embed = new EmbedBuilder()
        .setTitle(`АнтиКраш Система — Изменени никнейма пользователя`)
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

      await ViolationLog.create({
        userid: executorId,
        event: type,
        type: "Изменение никнейма пользователя",
        message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**`,
        guild_id: guild.id,
      })

      if (eventSettings.logs) {
        const channel = await guild.channels.fetch(eventSettings.logs);
        if (channel && channel.type === ChannelType.GuildText) {
          channel.send({embeds: [embed]}).catch(console.error)
        }
      }

      for (const violation of violators[executorId]) {
        const {targetId, change} = violation
        if (change.key == "nick") {
          const targetMember = guild.members.cache.get(targetId)
          await targetMember?.edit({nick: (change.old || targetMember?.user.username).toString()})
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