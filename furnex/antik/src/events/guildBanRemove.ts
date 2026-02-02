import {
  Events,
  AuditLogEvent,
  PermissionFlagsBits,
  GuildBan,
  EmbedBuilder,
  ChannelType
} from "discord.js";
import {BotEvent, EventStates} from "../types";
import {jsonDB} from "../jsondb";
import {getThemeColor} from "../functions";
import {clearRolesWithQuarantine} from "../utils/clearRolesWithQuarantine";
import ViolationLog from "../schemas/log";
import ms from "ms";

const violators: {[key: string]: string[]} = {}

const event: BotEvent = {
  name: Events.GuildBanRemove,
  execute: async (guildBan: GuildBan) => {
    try {
      const guild = guildBan.guild

      const fetchedLogs = await guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.MemberBanRemove,
      });

      const unbanLog = fetchedLogs.entries.first();
      if (!unbanLog) return
      const { executor, target } = unbanLog;

      if (!executor || !target) return
      if (executor.id === guild.ownerId || executor.id === process.env.CLIENT_ID) return

      const clientMember = await guild.members.fetch(guildBan.client.user.id)
      const executorMember = await guild.members.fetch(executor.id)

      const clientHighest = clientMember.roles.highest
      const executorHighest = executorMember.roles.highest

      if (clientHighest.rawPosition <= executorHighest.rawPosition) return

      const eventSettings = await jsonDB.getData(`/${guild.id}/${Events.GuildBanRemove}`)
      if (eventSettings.whitelist.includes(executor.id)) return

      if (target.id === guildBan.user.id) {
        const search = `<@${target.id}>`

        if (violators.hasOwnProperty(executor.id)) {
          violators[executor.id].push(search)
        } else {
          violators[executor.id] = [search]
        }

        await ViolationLog.create({
          userid: executor.id,
          type: "Выдача разбана",
          event: Events.GuildBanRemove,
          target_id: target.id,
          message: `Разбан пользователя ${target}`,
          guild_id: guild.id,
        })

        if (violators[executor.id].length > eventSettings.actions_limit) {
          const embed = new EmbedBuilder()
            .setTitle("АнтиКраш Система — Разбан пользователей")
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
            type: "Выдача разбанов",
            event: Events.GuildBanRemove,
            message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**`,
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
            violators[executor.id] = violators[executor.id].filter(v => v !== search)
            if (!violators[executor.id].length) delete violators[executor.id]
          } catch (e) {

          }
        }, eventSettings.time_limit)
      }
    } catch (e) {
      console.error(e)
    }
  }
}

export default event;