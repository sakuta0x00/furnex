import {
  AuditLogChange,
  AuditLogEvent, ChannelType,
  EmbedBuilder,
  Guild,
  GuildAuditLogsEntry,
  PermissionFlagsBits,
  time,
  TimestampStyles
} from "discord.js";
import VanityClient from "../../utils/VanityClientUrl";
import {CustomEvents, EventStates} from "../../types";
import {jsonDB} from "../../jsondb";
import {nanoid} from "nanoid";
import ViolationLog from "../../schemas/log";
import {getThemeColor} from "../../functions";
import {clearRolesWithQuarantine} from "../../utils/clearRolesWithQuarantine";
import ms from "ms";

const violators: {[key: string]: Array<{ id: string, change: AuditLogChange, message: string }>} = {}

export const HandleGuildUpdate = async (guildUpdateLog: GuildAuditLogsEntry, guild: Guild) => {
  try {
    if (guildUpdateLog.action != AuditLogEvent.GuildUpdate) return

    const {executorId} = guildUpdateLog
    if (!executorId || executorId === process.env.CLIENT_ID || executorId === guild.ownerId) return

    const clientMember = await guild.members.fetch(guild.client.user.id)
    const executorMember = await guild.members.fetch(executorId)

    const clientHighest = clientMember.roles.highest
    const executorHighest = executorMember.roles.highest

    if (clientHighest.rawPosition <= executorHighest.rawPosition) return

    let event = CustomEvents.GuildUpdate
    let eventSettings = await jsonDB.getData(`/${guild.id}/${event}`)
    if (eventSettings.whitelist.includes(executorId)) return
    const tokenSelf = process.env.TOKEN_SELF;
    
    const urlClient = new VanityClient(
      tokenSelf as string, 
      guild.id as string, 
      false);
    const search = nanoid(8)

    const message =  guildUpdateLog.changes.map(change => {
      let msg = "Unknown change";

      if (change.key === "name") {
        msg = `・Смена названия: ${change.old} -> ${change.new}`
      } else if (change.key == "vanity_url_code") {
        msg = `・Смена ссылки сервера: ${change.old} -> ${change.new}`
      }

      const vObj = {id: search, change, message: msg}
      if (violators.hasOwnProperty(executorId)) {
        violators[executorId].push(vObj)
      } else {
        violators[executorId] = [vObj]
      }

      return msg
    }).join("\n").slice(0, 200)

    const typeText = "Обновление сервера"

    await ViolationLog.create({
      event,
      userid: executorId,
      type: `${typeText} ${time(new Date(), TimestampStyles.ShortDateTime)}`,
      message, guild_id: guild.id,
    })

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
            return `${v.message}`
          }).join("\n") || "Пусто",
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
        event,
        userid: executorId,
        type: typeText,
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
          const change = violation.change;
          if (change.key == "name") {
            await guild.edit({ name: (change.old || ".").toString() });
          } else if (change.key == "vanity_url_code") {
          urlClient.setVanityURL(change.old as string);
        }
      }
    }
    // urlClient.on("VanitySuccess", async(res) => {
    //   console.log(`The server url with code ${res.vanityURL} has been set successfully!`);
    //   })
    // urlClient.on('VanityError', async(err) => {
    //   console.log(`An error occurred while setting the server url with code ${change.old}!\nError; ${err.error}`);
    //   })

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