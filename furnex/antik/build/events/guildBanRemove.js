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
const discord_js_1 = require("discord.js");
const types_1 = require("../types");
const jsondb_1 = require("../jsondb");
const functions_1 = require("../functions");
const clearRolesWithQuarantine_1 = require("../utils/clearRolesWithQuarantine");
const log_1 = __importDefault(require("../schemas/log"));
const ms_1 = __importDefault(require("ms"));
const violators = {};
const event = {
    name: discord_js_1.Events.GuildBanRemove,
    execute: (guildBan) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const guild = guildBan.guild;
            const fetchedLogs = yield guild.fetchAuditLogs({
                limit: 1,
                type: discord_js_1.AuditLogEvent.MemberBanRemove,
            });
            const unbanLog = fetchedLogs.entries.first();
            if (!unbanLog)
                return;
            const { executor, target } = unbanLog;
            if (!executor || !target)
                return;
            if (executor.id === guild.ownerId || executor.id === process.env.CLIENT_ID)
                return;
            const clientMember = yield guild.members.fetch(guildBan.client.user.id);
            const executorMember = yield guild.members.fetch(executor.id);
            const clientHighest = clientMember.roles.highest;
            const executorHighest = executorMember.roles.highest;
            if (clientHighest.rawPosition <= executorHighest.rawPosition)
                return;
            const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${discord_js_1.Events.GuildBanRemove}`);
            if (eventSettings.whitelist.includes(executor.id))
                return;
            if (target.id === guildBan.user.id) {
                const search = `<@${target.id}>`;
                if (violators.hasOwnProperty(executor.id)) {
                    violators[executor.id].push(search);
                }
                else {
                    violators[executor.id] = [search];
                }
                yield log_1.default.create({
                    userid: executor.id,
                    type: "Выдача разбана",
                    event: discord_js_1.Events.GuildBanRemove,
                    target_id: target.id,
                    message: `Разбан пользователя ${target}`,
                    guild_id: guild.id,
                });
                if (violators[executor.id].length > eventSettings.actions_limit) {
                    const embed = new discord_js_1.EmbedBuilder()
                        .setTitle("АнтиКраш Система — Разбан пользователей")
                        .addFields({
                        name: "Пользователь",
                        value: `<@${executor.id}>`,
                        inline: true,
                    }, {
                        name: `Нарушений (${violators[executor.id].length}):`,
                        value: violators[executor.id].join("\n") || "Пусто",
                        inline: true,
                    }, { name: '\u200b', value: '\u200b', inline: true })
                        .setColor((0, functions_1.getThemeColor)("default"));
                    switch (eventSettings.state) {
                        case types_1.EventStates.OFFLINE:
                            embed.addFields({ name: "Наказание", value: "Событие не отслеживается" });
                            break;
                        case types_1.EventStates.DELETING_ROLES:
                            const punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(executorMember, [discord_js_1.PermissionFlagsBits.BanMembers], guild.id);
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
                        userid: executor.id,
                        type: "Выдача разбанов",
                        event: discord_js_1.Events.GuildBanRemove,
                        message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**`,
                        guild_id: guild.id,
                    });
                    if (eventSettings.logs) {
                        const channel = yield guild.channels.fetch(eventSettings.logs);
                        if (channel && channel.type === discord_js_1.ChannelType.GuildText) {
                            channel.send({ embeds: [embed] }).catch(console.error);
                        }
                    }
                }
                setTimeout(() => {
                    try {
                        violators[executor.id] = violators[executor.id].filter(v => v !== search);
                        if (!violators[executor.id].length)
                            delete violators[executor.id];
                    }
                    catch (e) {
                    }
                }, eventSettings.time_limit);
            }
        }
        catch (e) {
            console.error(e);
        }
    })
};
exports.default = event;
