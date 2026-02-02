"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const functions_1 = require("../functions");
const command = {
    name: "ping",
    cooldown: 3,
    permissions: [discord_js_1.PermissionFlagsBits.Administrator],
    execute: (message, args) => {
        message.reply({
            embeds: [new discord_js_1.EmbedBuilder()
                    .setDescription(`🏓 Pong! \n 📡 Ping: ${message.client.ws.ping}`)
                    .setColor((0, functions_1.getThemeColor)("default"))
            ]
        }).catch(console.error);
    },
};
exports.default = command;
