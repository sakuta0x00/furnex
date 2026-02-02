import {BotEvent, EventStates} from "../types";
import {AuditLogEvent, ChannelType, EmbedBuilder, Events, PermissionFlagsBits, Role} from "discord.js";
import {jsonDB} from "../jsondb";
import {getThemeColor} from "../functions";
import {clearRolesWithQuarantine} from "../utils/clearRolesWithQuarantine";
import ViolationLog from "../schemas/log";
import ms from "ms";

const violators: {[key: string]: string[]} = {}

const event: BotEvent = {
  name: Events.GuildRoleDelete,
  execute: async (role: Role) => {
    try {
      const guild = role.guild
      const fetchedLogs = await guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.RoleDelete,
      });

      const roleDeleteLog = fetchedLogs.entries.first()

      if (!roleDeleteLog) return
      const {executorId, targetId: roleId} = roleDeleteLog

      if (executorId === guild.ownerId || !roleId || !executorId || executorId === process.env.CLIENT_ID) return

      const clientMember = await guild.members.fetch(guild.client.user.id)
      const executorMember = await guild.members.fetch(executorId)

      const clientHighest = clientMember.roles.highest
      const executorHighest = executorMember.roles.highest

      if (clientHighest.rawPosition <= executorHighest.rawPosition) return

      const eventSettings = await jsonDB.getData(`/${guild.id}/${Events.GuildRoleDelete}`)
      if (eventSettings.whitelist.includes(executorId)) return

      const search = `${role.name}-${role.id}`

      if (violators.hasOwnProperty(executorId)) {
        violators[executorId].push(search)
      } else {
        violators[executorId] = [search]
      }

      await ViolationLog.create({
        userid: executorId,
        target_id: role.id,
        type: "Удаление роли",
        event: Events.GuildRoleDelete,
        message: `Название: **${role.name}** \n ID: ${role.id}`,
        guild_id: guild.id,
      })

      if (violators[executorId].length > eventSettings.actions_limit) {
        const embed = new EmbedBuilder()
          .setTitle("АнтиКраш Система — Удаление роли")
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

        switch (eventSettings.state) {
          case EventStates.OFFLINE:
            embed.addFields({name: "Наказание", value: "Событие не отслеживается"})
            break
          case EventStates.DELETING_ROLES:
            const punishmentText = await clearRolesWithQuarantine(executorMember, [PermissionFlagsBits.ManageRoles], guild.id);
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
          type: "Удаление роли",
          event: Events.GuildRoleDelete,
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
          violators[executorId] = violators[executorId].filter(id => id !== search)
          if (!violators[executorId].length) delete violators[executorId]
        } catch (e) {

        }
      }, eventSettings.time_limit)
    } catch (e) {
      console.error(e)
    }
  }
}

export default event;