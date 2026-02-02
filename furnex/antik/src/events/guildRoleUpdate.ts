import {
  Events,
  AuditLogEvent,
  PermissionFlagsBits,
  ChannelType, EmbedBuilder
} from "discord.js";
import {BotEvent, EventStates} from "../types";
import {jsonDB} from "../jsondb";
import {getThemeColor} from "../functions";
import {clearRolesWithQuarantine} from "../utils/clearRolesWithQuarantine";
import {nanoid} from "nanoid";
import ViolationLog from "../schemas/log";
import ms from "ms";

const violators: {[key: string]: Array<{ id: string, roleId: string, message: string }>} = {}

const event: BotEvent = {
  name: Events.GuildRoleUpdate,
  execute: async (oldRole, newRole) => {
    try {
      const guild = newRole.guild
      const fetchedLogs = await guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.RoleUpdate,
      });

      const roleUpdateLog = fetchedLogs.entries.first()

      const {executorId, targetId: roleId} = roleUpdateLog
      if (executorId === guild.ownerId || executorId === process.env.CLIENT_ID) return

      let desc = ``
      if (oldRole.name !== newRole.name) desc += `\nНазвание: **${oldRole.name}** -> **${newRole.name}**`
      if (oldRole.color !== newRole.color) desc += `\nЦвет: **${oldRole.color}** -> **${newRole.color}**`
      if (oldRole.hoist !== newRole.hoist) {
        if (oldRole.hoist) desc += `\nРоль не отображается отдельно`
        else desc += `\nРоль отображается отдельно`
      }
      const bit1 = oldRole.permissions.bitfield
      const bit2 = newRole.permissions.bitfield
      if (bit1 !== bit2) desc += `\nПрава: **${bit1}** -> **${bit2}**`
      if (oldRole.mentionable !== newRole.mentionable) {
        if (oldRole.mentionable) desc += `\nРоль не пингуется`
        else desc += `\nРоль пингуется`
      }
      if (oldRole.icon !== newRole.icon) desc += `\nИконка: ${oldRole.icon} -> ${newRole.icon}`

      if (!desc) return

      desc = desc.slice(0, 200)

      const clientMember = await guild.members.fetch(guild.client.user.id)
      const executorMember = await guild.members.fetch(executorId)

      const clientHighest = clientMember.roles.highest
      const executorHighest = executorMember.roles.highest

      if (clientHighest.rawPosition <= executorHighest.rawPosition) return

      const eventSettings = await jsonDB.getData(`/${guild.id}/${Events.GuildRoleUpdate}`)
      if (eventSettings.whitelist.includes(executorId)) return

      const search = nanoid(8)

      const vObj = {id: search, roleId, message: desc}
      if (violators.hasOwnProperty(executorId)) {
        violators[executorId].push(vObj)
      } else {
        violators[executorId] = [vObj]
      }

      await ViolationLog.create({
        userid: executorId,
        type: `Обновление роли ${newRole}`,
        event: Events.GuildRoleUpdate,
        target_id: roleId,
        message: desc,
        guild_id: guild.id,
      })

      if (violators[executorId].length > eventSettings.actions_limit) {
        const embed = new EmbedBuilder()
          .setTitle("АнтиКраш Система — Изменение роли")
          .addFields({
            name: "Пользователь",
            value: `<@${executorId}>`,
            inline: true,
          }, {
            name: `Нарушений (${violators[executorId].length})`,
            value: [...new Set(violators[executorId].map(v => `<@&${v.roleId}>`))].join("\n") || "Пусто",
            inline: true,
          }, {name: '\u200b', value: '\u200b', inline: true}, {
            name: `Изменения`,
            value: `${violators[executorId].map(v => `<@&${v.roleId}> - ${v.message}`).join("\n").slice(0, 1024)}`,
          })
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
          type: "Обновление роли",
          event: Events.GuildRoleUpdate,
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
          violators[executorId] = violators[executorId].filter(v => v.id !== search)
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