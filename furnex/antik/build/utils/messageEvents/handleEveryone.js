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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleEveryone = void 0;
const discord_js_1 = require("discord.js");
const jsondb_1 = require("../../jsondb");
const types_1 = require("../../types");
const functions_1 = require("../../functions");
const clearRolesWithQuarantine_1 = require("../clearRolesWithQuarantine");
const log_1 = __importDefault(require("../../schemas/log"));
const ms_1 = __importDefault(require("ms"));
const violators = {};
const handleEveryone = (message) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        if (!message.guild || message.guild.ownerId === message.author.id)
            return;
        if (!message.mentions.everyone)
            return;
        const guild = message.guild;
        const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${types_1.CustomEvents.MentionEveryone}`);
        if (eventSettings.whitelist.includes(message.author.id))
            return;
        const search = message.id;
        const memberId = ((_a = message === null || message === void 0 ? void 0 : message.author) === null || _a === void 0 ? void 0 : _a.id) || "0";
        if (violators.hasOwnProperty(memberId)) {
            violators[memberId].push(search);
        }
        else {
            violators[memberId] = [search];
        }
        yield log_1.default.create({
            userid: memberId,
            type: "Пинг @everyone",
            target_id: guild.id,
            event: types_1.CustomEvents.MentionEveryone,
            message: `Сообщение ${message.url}`,
            guild_id: guild.id,
        });
        if (violators[memberId].length > eventSettings.actions_limit) {
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle("АнтиКраш Система — Пинг Everyone")
                .addFields({
                name: "Пользователь",
                value: `<@${memberId}>`,
                inline: true,
            }, {
                name: `Нарушений (${violators[memberId].length})`,
                value: violators[memberId].join("\n") || "Пусто",
                inline: true,
            }, { name: '\u200b', value: '\u200b', inline: true })
                .setColor((0, functions_1.getThemeColor)("default"));
            const member = yield guild.members.fetch(memberId);
            switch (eventSettings.state) {
                case types_1.EventStates.OFFLINE:
                    embed.addFields({ name: "Наказание", value: "Событие не отслеживается" });
                    break;
                case types_1.EventStates.DELETING_ROLES:
                    const punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(member, [discord_js_1.PermissionFlagsBits.Administrator], guild.id);
                    embed.addFields({ name: "Наказание", value: punishmentText });
                    break;
                case types_1.EventStates.KICK_MEMBER:
                    member.kick(types_1.EventStates.KICK_MEMBER).catch(console.error);
                    embed.addFields({ name: "Наказание", value: "Кик" });
                    break;
                case types_1.EventStates.BAN_MEMBER:
                    member.ban({ reason: types_1.EventStates.BAN_MEMBER }).catch(console.error);
                    embed.addFields({ name: "Наказание", value: "Бан" });
                    break;
            }
            yield log_1.default.create({
                userid: memberId,
                type: "Пинг @everyone",
                event: types_1.CustomEvents.MentionEveryone,
                message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**`,
                guild_id: guild.id,
            });
            for (const id of violators[memberId]) {
                try {
                    const messageOld = yield message.channel.messages.fetch(id);
                    if (messageOld) {
                        messageOld.delete().catch(console.error);
                    }
                }
                catch (e) {
                }
            }
            if (eventSettings.logs) {
                const channel = yield guild.channels.fetch(eventSettings.logs);
                if (channel && channel.type === discord_js_1.ChannelType.GuildText) {
                    channel.send({ embeds: [embed] }).catch(console.error);
                }
            }
        }
        setTimeout(() => {
            try {
                violators[memberId] = violators[memberId].filter(id => id !== search);
                if (!violators[memberId].length)
                    delete violators[memberId];
            }
            catch (e) {
            }
        }, eventSettings.time_limit);
    }
    catch (e) {
        console.error(e);
    }
});
exports.handleEveryone = handleEveryone;
