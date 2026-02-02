import {ChannelType, EmbedBuilder, Message, PermissionFlagsBits} from "discord.js";
import {jsonDB} from "../../jsondb";
import {CustomEvents, EventStates} from "../../types";
import {getThemeColor} from "../../functions";
import {clearRolesWithQuarantine} from "../clearRolesWithQuarantine";
import ViolationLog from "../../schemas/log";
import ms from "ms";

const violators: {[key: string]: string[]} = {}

export const handleEveryone = async (message: Message) => {
  try {
    if (!message.guild || message.guild.ownerId === message.author.id) return
    if (!message.mentions.everyone) return

    const guild = message.guild
    const eventSettings = await jsonDB.getData(`/${guild.id}/${CustomEvents.MentionEveryone}`)
    if (eventSettings.whitelist.includes(message.author.id)) return

    const search = message.id
    const memberId = message?.author?.id || "0"

    if (violators.hasOwnProperty(memberId)) {
      violators[memberId].push(search)
    } else {
      violators[memberId] = [search]
    }

    await ViolationLog.create({
      userid: memberId,
      type: "Пинг @everyone",
      target_id: guild.id,
      event: CustomEvents.MentionEveryone,
      message: `Сообщение ${message.url}`,
      guild_id: guild.id,
    })

    if (violators[memberId].length > eventSettings.actions_limit) {
      const embed = new EmbedBuilder()
        .setTitle("АнтиКраш Система — Пинг Everyone")
        .addFields({
          name: "Пользователь",
          value: `<@${memberId}>`,
          inline: true,
        }, {
          name: `Нарушений (${violators[memberId].length})`,
          value: violators[memberId].join("\n") || "Пусто",
          inline: true,
        }, {name: '\u200b', value: '\u200b', inline: true})
        .setColor(getThemeColor("default"))

      const member = await guild.members.fetch(memberId)

      switch (eventSettings.state) {
        case EventStates.OFFLINE:
          embed.addFields({name: "Наказание", value: "Событие не отслеживается"})
          break
        case EventStates.DELETING_ROLES:
          const punishmentText = await clearRolesWithQuarantine(member, [PermissionFlagsBits.Administrator], guild.id);
          embed.addFields({name: "Наказание", value: punishmentText})
          break
        case EventStates.KICK_MEMBER:
          member.kick(EventStates.KICK_MEMBER).catch(console.error)
          embed.addFields({name: "Наказание", value: "Кик"})
          break
        case EventStates.BAN_MEMBER:
          member.ban({reason: EventStates.BAN_MEMBER}).catch(console.error)
          embed.addFields({name: "Наказание", value: "Бан"})
          break
      }

      await ViolationLog.create({
        userid: memberId,
        type: "Пинг @everyone",
        event: CustomEvents.MentionEveryone,
        message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**`,
        guild_id: guild.id,
      })

      for (const id of violators[memberId]) {
        try {
          const messageOld = await message.channel.messages.fetch(id)
          if (messageOld) {
            messageOld.delete().catch(console.error)
          }
        } catch (e) {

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
        violators[memberId] = violators[memberId].filter(id => id !== search)
        if (!violators[memberId].length) delete violators[memberId]
      } catch (e) {

      }
    }, eventSettings.time_limit)
  } catch (e) {
    console.error(e)
  }
}