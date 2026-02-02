"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const functions_1 = require("../functions");
const handleWebhook_1 = require("../utils/messageEvents/handleWebhook");
const handleEveryone_1 = require("../utils/messageEvents/handleEveryone");
const handleProtectedChannels_1 = require("../utils/messageEvents/handleProtectedChannels");
const event = {
    name: discord_js_1.Events.MessageCreate,
    execute: (message) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            if (!message.guild || message.system)
                return;
            (0, handleWebhook_1.handleWebhook)(message).catch(console.error);
            (0, handleEveryone_1.handleEveryone)(message).catch(console.error);
            (0, handleProtectedChannels_1.handleProtectedChannels)(message).catch(console.error);
            if (!message.member || message.member.user.bot)
                return;
            const prefix = process.env.PREFIX;
            if (!message.content.startsWith(prefix))
                return;
            if (message.channel.type !== discord_js_1.ChannelType.GuildText)
                return;
            const args = message.content.substring(prefix.length).split(" ");
            let command = message.client.commands.get(args[0]);
            if (!command) {
                let commandFromAlias = message.client.commands.find((command) => {
                    if (command.aliases)
                        return command.aliases.includes(args[0]);
                });
                if (commandFromAlias)
                    command = commandFromAlias;
                else
                    return;
            }
            const cooldown = message.client.cooldowns.get(`${command.name}-${message.member.user.username}`);
            const neededPermissions = (0, functions_1.checkPermissions)(message.member, command.permissions);
            if (neededPermissions !== null)
                return (0, functions_1.sendTimedMessage)(`
            У вас недостаточно разрешений, чтобы использовать эту команду. 
            \n Необходимые разрешения: ${neededPermissions.join(", ")}
            `, message.channel, 5000);
            if (command.cooldown && cooldown) {
                if (Date.now() < cooldown) {
                    (0, functions_1.sendTimedMessage)(`Вам нужно подождать **${Math.floor(Math.abs(Date.now() - cooldown) / 1000)} second(s)**, чтобы использовать эту команду снова.`, message.channel, 5000);
                    return;
                }
                message.client.cooldowns.set(`${command.name}-${message.member.user.username}`, Date.now() + command.cooldown * 1000);
                setTimeout(() => {
                    var _a;
                    message.client.cooldowns.delete(`${command === null || command === void 0 ? void 0 : command.name}-${(_a = message.member) === null || _a === void 0 ? void 0 : _a.user.username}`);
                }, command.cooldown * 1000);
            }
            else if (command.cooldown && !cooldown) {
                message.client.cooldowns.set(`${command.name}-${message.member.user.username}`, Date.now() + command.cooldown * 1000);
            }
            command.execute(message, args);
        }
        catch (e) {
            console.error(e);
        }
    })
};
exports.default = event;
