import {jsonDB} from "../../jsondb";
import {
  ChannelType,
  EmbedBuilder,
  Events,
  Guild,
  GuildAuditLogsEntry,
  PermissionFlagsBits, User
} from "discord.js";
import ViolationLog from "../../schemas/log";
import {getThemeColor} from "../../functions";
import {EventStates, Violators} from "../../types";
import {clearRolesWithQuarantine} from "../../utils/clearRolesWithQuarantine";
import ms from "ms";
import {handleTimedViolation} from "./timedViolation";

const violators: Violators = {}

export const HandleMemberBanAdd = async (banLog: GuildAuditLogsEntry, guild: Guild) => {
  const { executor, target } = banLog;
  const user = target as User

  if (!executor || !target) return
  if (executor.id === guild.ownerId) return

  const clientMember = await guild.members.fetch(guild.client.user.id)
  const executorMember = await guild.members.fetch(executor.id)

  const clientHighest = clientMember.roles.highest
  const executorHighest = executorMember.roles.highest

  if (clientHighest.rawPosition <= executorHighest.rawPosition) return

  const eventSettings = await jsonDB.getData(`/${guild.id}/${Events.GuildBanAdd}`)
  if (eventSettings.whitelist.includes(executor.id)) return

  const search = `<@${user.id}>`

  if (violators.hasOwnProperty(executor.id)) {
    violators[executor.id].push(search)
  } else {
    violators[executor.id] = [search]
  }

  await ViolationLog.create({
    userid: executor.id,
    type: "Выдача бана",
    target_id: user.id,
    event: Events.GuildBanAdd,
    message: `Бан пользователя ${target}`,
    guild_id: guild.id,
  })

  if (violators[executor.id].length > eventSettings.actions_limit) {
    const embed = new EmbedBuilder()
      .setTitle("АнтиКраш Система — Бан пользователей")
      .addFields({
        name: "Пользователь",
        value: `<@${executor.id}>`,
        inline: true,
      }, {
        name: `Нарушений (${violators[executor.id].length}):`,
        value: violators[executor.id].join("\n") || "Пусто",
        inline: true,
      }, {name: '\u200b', value: '\u200b', inline: true})
      .setColor(getThemeColor("default"))

    switch (eventSettings.state) {
      case EventStates.OFFLINE:
        embed.addFields({name: "Наказание", value: "Событие не отслеживается"})
        break
      case EventStates.DELETING_ROLES:
        const punishmentText = await clearRolesWithQuarantine(executorMember, [PermissionFlagsBits.BanMembers], guild.id);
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
      userid: executor.id,
      guild_id: guild.id,
      type: "Выдача банов",
      event: Events.GuildBanAdd,
      message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**`,
    })

    if (eventSettings.logs) {
      const channel = await guild.channels.fetch(eventSettings.logs);
      if (channel && channel.type === ChannelType.GuildText) {
        channel.send({embeds: [embed]}).catch(console.error)
      }
    }
  }

  handleTimedViolation(violators, executor.id, user.id, eventSettings.time_limit)
}