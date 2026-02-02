import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import { Command } from "../types";
import { getThemeColor } from "../functions";

const command : Command = {
    name: "ping",
    cooldown: 3,
    permissions: [PermissionFlagsBits.Administrator],
    execute: (message, args) => {
        message.reply({
            embeds: [new EmbedBuilder()
              .setDescription(`🏓 Pong! \n 📡 Ping: ${message.client.ws.ping}`)
              .setColor(getThemeColor("default"))
            ]
        }).catch(console.error)
    },
}

export default command