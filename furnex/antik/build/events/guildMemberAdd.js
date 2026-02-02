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
    name: discord_js_1.Events.GuildMemberAdd,
    execute: (member) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            if (!member.user.bot)
                return;
            const guild = member.guild;
            const fetchedLogs = yield guild.fetchAuditLogs({
                limit: 1,
                type: discord_js_1.AuditLogEvent.BotAdd,
            });
            const botAddLog = fetchedLogs.entries.first();
            if (!botAddLog || botAddLog.targetId !== member.id)
                return;
            const { executorId, targetId } = botAddLog;
            if (executorId === guild.ownerId || !executorId || executorId === process.env.CLIENT_ID)
                return;
            const clientMember = yield guild.members.fetch(member.client.user.id);
            const executorMember = yield guild.members.fetch(executorId);
            const clientHighest = clientMember.roles.highest;
            const executorHighest = executorMember.roles.highest;
            if (clientHighest.rawPosition <= executorHighest.rawPosition)
                return;
            const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${types_1.CustomEvents.BotAdd}`);
            if (eventSettings.whitelist.includes(executorId))
                return;
            const search = targetId;
            // Добавление нарушителя
            if (violators[executorId]) {
                violators[executorId].push(search);
            }
            else {
                violators[executorId] = [search];
            }
            yield log_1.default.create({
                userid: executorId,
                type: "Добавление бота",
                target_id: targetId,
                event: types_1.CustomEvents.BotAdd,
                message: `Добавлен бот <@${targetId}>`,
                guild_id: guild.id,
            });
            // Проверка на превышение лимита
            if (violators[executorId].length > eventSettings.actions_limit) {
                for (const botId of violators[executorId]) {
                    const botMember = yield guild.members.fetch(botId);
                    botMember.kick(types_1.EventStates.KICK_MEMBER).catch(console.error);
                }
                const embed = new discord_js_1.EmbedBuilder()
                    .setTitle("АнтиКраш Система — Добавление бота")
                    .addFields({ name: "Пользователь", value: `<@${executorId}>`, inline: true }, {
                    name: `Нарушений (${violators[executorId].length}):`,
                    value: violators[executorId].length ? violators[executorId].map(id => `<@${id}>`).join("\n") : "Пусто",
                    inline: true,
                }, { name: '\u200b', value: '\u200b', inline: true })
                    .setFooter({ text: "Добавленные боты выгнаны" })
                    .setColor((0, functions_1.getThemeColor)("default"));
                switch (eventSettings.state) {
                    case types_1.EventStates.OFFLINE:
                        embed.addFields({ name: "Наказание для пользователя", value: "Не выбрано" });
                        break;
                    case types_1.EventStates.DELETING_ROLES:
                        const punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(executorMember, [discord_js_1.PermissionFlagsBits.KickMembers], guild.id);
                        embed.addFields({ name: "Наказание", value: punishmentText });
                        break;
                    case types_1.EventStates.KICK_MEMBER:
                        yield executorMember.kick(types_1.EventStates.KICK_MEMBER).catch(console.error);
                        embed.addFields({ name: "Наказание", value: "Кик" });
                        break;
                    case types_1.EventStates.BAN_MEMBER:
                        yield executorMember.ban({ reason: types_1.EventStates.BAN_MEMBER }).catch(console.error);
                        embed.addFields({ name: "Наказание", value: "Бан" });
                        break;
                }
                yield log_1.default.create({
                    userid: executorId,
                    type: "Добавление бота",
                    event: types_1.CustomEvents.BotAdd,
                    message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**`,
                    guild_id: guild.id,
                });
                // Отправка лога в канал
                if (eventSettings.logs) {
                    const logChannel = yield guild.channels.fetch(eventSettings.logs);
                    if (logChannel && logChannel.type === discord_js_1.ChannelType.GuildText) {
                        logChannel.send({ embeds: [embed] }).catch(console.error);
                    }
                }
            }
        }
        catch (error) {
            console.error("Ошибка в обработчике события GuildMemberAdd:", error);
        }
    }),
};
exports.default = event;
