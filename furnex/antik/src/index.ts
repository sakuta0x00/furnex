import {Client, GatewayIntentBits, Collection} from "discord.js";
process.on("unhandledRejection", (reason, p) => {
    console.log("Unhandled Rejection");
    console.log(reason, p);
});

process.on("uncaughtException", (err, origin) => {
    console.log("Uncaught Exception");
    console.log(err, origin);
});

process.on("uncaughtExceptionMonitor", (err, origin) => {
    console.log("Uncaught Monitor Exception");
    console.log(err, origin);
});


const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildBans,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildEmojisAndStickers,
  ]
})

import {Command, SlashCommand} from "./types";
import {config} from "dotenv";
import {readdirSync} from "fs";
import {join} from "path";

config()

client.slashCommands = new Collection<string, SlashCommand>()
client.commands = new Collection<string, Command>()
client.cooldowns = new Collection<string, number>()

const handlersDir = join(__dirname, "./handlers")
readdirSync(handlersDir).forEach(handler => {
  require(`${handlersDir}/${handler}`)(client)
})

client.login(process.env.TOKEN)