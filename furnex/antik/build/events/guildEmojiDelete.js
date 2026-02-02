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
const types_1 = require("../types");
const discord_js_1 = require("discord.js");
const jsondb_1 = require("../jsondb");
const functions_1 = require("../functions");
const clearRolesWithQuarantine_1 = require("../utils/clearRolesWithQuarantine");
const log_1 = __importDefault(require("../schemas/log"));
const ms_1 = __importDefault(require("ms"));
const violators = {};
const event = {
    name: discord_js_1.Events.GuildEmojiDelete,
    execute: (emoji) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const guild = emoji.guild;
            const fetchedLogs = yield guild.fetchAuditLogs({
                limit: 1,
                type: discord_js_1.AuditLogEvent.EmojiDelete,
            });
            const emojiDeleteLog = fetchedLogs.entries.first();
            if (!emojiDeleteLog)
                return;
            const { executorId, targetId: emojiId } = emojiDeleteLog;
            if (!emojiId || !executorId)
                return;
            if (executorId === guild.ownerId || executorId === process.env.CLIENT_ID)
                return;
            const clientMember = yield guild.members.fetch(guild.client.user.id);
            const executorMember = yield guild.members.fetch(executorId);
            const clientHighest = clientMember.roles.highest;
            const executorHighest = executorMember.roles.highest;
            if (clientHighest.rawPosition <= executorHighest.rawPosition)
                return;
            const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${discord_js_1.Events.GuildEmojiDelete}`);
            if (eventSettings.whitelist.includes(executorId))
                return;
            const search = `<${emoji.animated ? "a" : ""}:${emoji.name}:${emoji.id}>`;
            if (violators.hasOwnProperty(executorId)) {
                violators[executorId].push(search);
            }
            else {
                violators[executorId] = [search];
            }
            yield log_1.default.create({
                userid: executorId,
                type: "Удаление эмодзи",
                event: discord_js_1.Events.GuildEmojiDelete,
                message: `Эмодзи ${search} удалена`,
                guild_id: guild.id,
            });
            if (violators[executorId].length > eventSettings.actions_limit) {
                const embed = new discord_js_1.EmbedBuilder()
                    .setTitle("АнтиКраш Система — Удаление эмодзи")
                    .addFields({
                    name: "Пользователь",
                    value: `<@${executorId}>`,
                    inline: true,
                }, {
                    name: `Нарушений (${violators[executorId].length})`,
                    value: violators[executorId].map(id => id).join("\n") || "Пусто",
                    inline: true,
                }, { name: '\u200b', value: '\u200b', inline: true })
                    .setColor((0, functions_1.getThemeColor)("default"));
                switch (eventSettings.state) {
                    case types_1.EventStates.OFFLINE:
                        embed.addFields({ name: "Наказание", value: "Событие не отслеживается" });
                        break;
                    case types_1.EventStates.DELETING_ROLES:
                        const punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(executorMember, [discord_js_1.PermissionFlagsBits.ManageRoles], guild.id);
                        embed.addFields({ name: "Наказание", value: punishmentText });
                        break;
                    case types_1.EventStates.KICK_MEMBER:
                        executorMember.kick(types_1.EventStates.KICK_MEMBER).catch(console.error);
                        embed.addFields({ name: "Наказание", value: "Кик" });
                        break;
                    case types_1.EventStates.BAN_MEMBER:
                        executorMember.ban({ reason: types_1.EventStates.BAN_MEMBER }).catch(console.error);
                        embed.addFields({ name: "Наказание", value: "Бан" });
                        break;
                }
                yield log_1.default.create({
                    userid: executorId,
                    type: "Удаление эмодзи",
                    event: discord_js_1.Events.GuildEmojiDelete,
                    message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**`,
                    guild_id: guild.id,
                });
                if (eventSettings.logs) {
                    try {
                        const channel = yield guild.channels.fetch(eventSettings.logs);
                        if (channel && channel.type === discord_js_1.ChannelType.GuildText) {
                            channel.send({ embeds: [embed] }).catch(console.error);
                        }
                    }
                    catch (e) {
                        console.error(e);
                    }
                }
            }
            setTimeout(() => {
                try {
                    violators[executorId] = violators[executorId].filter(id => id !== search);
                    if (!violators[executorId].length)
                        delete violators[executorId];
                }
                catch (e) {
                }
            }, eventSettings.time_limit);
        }
        catch (e) {
            console.error(e);
        }
    })
};
exports.default = event;
