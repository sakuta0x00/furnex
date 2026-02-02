import {ChannelType, EmbedBuilder, GuildChannel, Message} from "discord.js";
import {jsonDB} from "../../jsondb";
import {getThemeColor} from "../../functions";
import {CustomEvents} from "../../types";
import ViolationLog from "../../schemas/log";
import ms from "ms";

const violators: {[key: string]: string[]} = {}

export const handleWebhook = async (message: Message) => {
  try {
    if (!message.webhookId || !message.guild) return

    const guild = message.guild

    try {
      await guild?.members.fetch(message.author.id)
      return
    } catch (e) { }

    const eventSettings = await jsonDB.getData(`/${guild.id}/${CustomEvents.UseWebhook}`)

    const search = message.id
    const wbhId = message.webhookId

    if (violators.hasOwnProperty(wbhId)) {
      violators[wbhId].push(search)
    } else {
      violators[wbhId] = [search]
    }

    await ViolationLog.create({
      userid: message.author.id,
      type: `Использование вебхука`,
      target_id: wbhId,
      event: CustomEvents.UseWebhook,
      message: `Webhook ID: ${wbhId}`,
      guild_id: guild.id,
    })

    if (violators[wbhId].length > eventSettings.actions_limit) {
      const embed = new EmbedBuilder()
        .setTitle("АнтиКраш Система — Использование вебхука")
        .addFields({
          name: "Вебхук",
          value: `${wbhId}`,
          inline: true,
        }, {
          name: `Нарушений (${violators[wbhId].length}):`,
          value: violators[wbhId].join("\n") || "Пусто",
          inline: true,
        }, {name: '\u200b', value: '\u200b', inline: true})
        .setColor(getThemeColor("default"))

      for (const id of violators[wbhId]) {
        try {
          const messageOld = await message.channel.messages.fetch(id)
          if (messageOld) {
            messageOld.delete().catch(console.error)
          }
        } catch (e) {

        }
      }

      await ViolationLog.create({
        userid: message.author.id,
        type: "Использование вебхука",
        event: CustomEvents.UseWebhook,
        message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, {long: true})}**`,
        guild_id: guild.id,
      })

      try {
        const channel = message.channel
        if (channel && channel.type == ChannelType.GuildText) {
          const webhooks = await channel.fetchWebhooks();
          if (webhooks) {
            const webhook = webhooks.find(wh => wh.id === wbhId);
            if (webhook) webhook.delete().catch(console.error)
          }
        }
      } catch (e) {
        console.error(e)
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
        violators[wbhId] = violators[wbhId].filter(v => v !== search)
        if (!violators[wbhId].length) delete violators[wbhId]
      } catch (e) {

      }
    }, eventSettings.time_limit)
  } catch (e) {

  }
}