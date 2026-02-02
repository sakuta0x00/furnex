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
exports.HandleChannelCreate = void 0;
const discord_js_1 = require("discord.js");
const clearRolesWithQuarantine_1 = require("../../utils/clearRolesWithQuarantine");
const types_1 = require("../../types");
const functions_1 = require("../../functions");
const log_1 = __importDefault(require("../../schemas/log"));
const jsondb_1 = require("../../jsondb");
const ms_1 = __importDefault(require("ms"));
const timedViolation_1 = require("./timedViolation");
const violators = {};
const HandleChannelCreate = (channelCreateLog, guild) => __awaiter(void 0, void 0, void 0, function* () {
    const { executorId, targetId: channelId } = channelCreateLog;
    if (!channelId || !executorId)
        return;
    if (executorId === guild.ownerId)
        return;
    const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${discord_js_1.Events.ChannelCreate}`);
    if (eventSettings.whitelist.includes(executorId))
        return;
    yield log_1.default.create({
        userid: executorId,
        type: "Создание канала",
        event: discord_js_1.Events.ChannelCreate,
        target_id: channelId,
        message: `Создан канал <#${channelId}>`,
        guild_id: guild.id,
    });
    if (violators.hasOwnProperty(executorId)) {
        violators[executorId].push(channelId);
    }
    else {
        violators[executorId] = [channelId];
    }
    if (violators[executorId].length > eventSettings.actions_limit) {
        const clientMember = yield guild.members.fetch(guild.client.user.id);
        const executorMember = yield guild.members.fetch(executorId);
        const clientHighest = clientMember.roles.highest;
        const executorHighest = executorMember.roles.highest;
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle("АнтиКраш Система — Создание канала")
            .addFields({
            name: "Пользователь",
            value: `<@${executorId}>`,
            inline: true,
        }, {
            name: `Нарушений (${violators[executorId].length})`,
            value: violators[executorId].map(id => `<#${id}>`).join("\n") || "Пусто",
            inline: true,
        }, { name: '\u200b', value: '\u200b', inline: true })
            .setColor((0, functions_1.getThemeColor)("default"));
        if (clientHighest.rawPosition > executorHighest.rawPosition) {
            switch (eventSettings.state) {
                case types_1.EventStates.OFFLINE:
                    embed.addFields({ name: "Наказание", value: "Событие не отслеживается" });
                    break;
                case types_1.EventStates.DELETING_ROLES:
                    const punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(executorMember, [discord_js_1.PermissionFlagsBits.ManageChannels], guild.id);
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
        }
        embed.setFooter({ text: "Созданные каналы удалены" });
        for (const id of violators[executorId]) {
            try {
                const channel = yield guild.channels.fetch(id);
                if (channel)
                    channel.delete().catch(console.error);
            }
            catch (e) {
                console.error(e);
            }
        }
        yield log_1.default.create({
            userid: executorId,
            guild_id: guild.id,
            event: discord_js_1.Events.ChannelCreate,
            type: "Лимит создания каналов",
            message: `Превышен лимит **${eventSettings.actions_limit}** созданных каналов за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**, каналы удалены`,
        });
        if (eventSettings.logs) {
            const channel = yield guild.channels.fetch(eventSettings.logs);
            if (channel && channel.type === discord_js_1.ChannelType.GuildText) {
                channel.send({ embeds: [embed] }).catch(console.error);
            }
        }
    }
    (0, timedViolation_1.handleTimedViolation)(violators, executorId, channelId, eventSettings.time_limit);
});
exports.HandleChannelCreate = HandleChannelCreate;
