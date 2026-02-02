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
exports.handleMemberNicknameUpdate = void 0;
const discord_js_1 = require("discord.js");
const nanoid_1 = require("nanoid");
const ms_1 = __importDefault(require("ms"));
const types_1 = require("../../../types");
const jsondb_1 = require("../../../jsondb");
const log_1 = __importDefault(require("../../../schemas/log"));
const functions_1 = require("../../../functions");
const clearRolesWithQuarantine_1 = require("../../../utils/clearRolesWithQuarantine");
const violators = {};
const handleMemberNicknameUpdate = (memberUpdateLog, guild) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        if (memberUpdateLog.action != discord_js_1.AuditLogEvent.MemberUpdate)
            return;
        const nickChanges = memberUpdateLog.changes.filter(change => change.key === "nick");
        if (nickChanges.length === 0)
            return;
        const { executorId, targetId } = memberUpdateLog;
        if (!executorId || !targetId ||
            executorId === guild.ownerId ||
            executorId == targetId)
            return;
        const clientMember = yield guild.members.fetch(guild.client.user.id);
        const executorMember = yield guild.members.fetch(executorId);
        const clientHighest = clientMember.roles.highest;
        const executorHighest = executorMember.roles.highest;
        if (clientHighest.rawPosition <= executorHighest.rawPosition)
            return;
        const change = nickChanges[0];
        const type = types_1.CustomEvents.MemberNicknameUpdate;
        const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${type}`);
        if (eventSettings.whitelist.includes(executorId))
            return;
        const search = (0, nanoid_1.nanoid)(8);
        const message = `${(0, discord_js_1.time)(new Date(), discord_js_1.TimestampStyles.ShortDate)} Изменение никнейма <@${targetId}>: ${change.old} -> ${change.new}`;
        const vObj = { id: search, targetId, change, message };
        if (violators.hasOwnProperty(executorId)) {
            violators[executorId].push(vObj);
        }
        else {
            violators[executorId] = [vObj];
        }
        yield log_1.default.create({
            userid: executorId,
            event: type,
            target_id: targetId,
            type: "Изменение никнейма пользователя",
            message, guild_id: guild.id,
        });
        if (violators[executorId].length > eventSettings.actions_limit) {
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle(`АнтиКраш Система — Изменени никнейма пользователя`)
                .addFields({
                name: "Пользователь",
                value: `<@${executorId}>`,
                inline: true,
            }, {
                name: `Нарушений (${violators[executorId].length})`,
                value: [...new Set(violators[executorId].map(v => `<@${v.targetId}>`))].join("\n") || "Пусто",
                inline: true,
            }, { name: '\u200b', value: '\u200b', inline: true }, {
                name: `Изменения`,
                value: violators[executorId].map(v => v.message).reverse().join("\n").slice(0, 1024) || "Пусто",
            })
                .setColor((0, functions_1.getThemeColor)("default"));
            switch (eventSettings.state) {
                case types_1.EventStates.OFFLINE:
                    embed.addFields({ name: "Наказание", value: "Событие не отслеживается" });
                    break;
                case types_1.EventStates.DELETING_ROLES:
                    const punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(executorMember, [discord_js_1.PermissionFlagsBits.ModerateMembers], guild.id);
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
                event: type,
                type: "Изменение никнейма пользователя",
                message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**`,
                guild_id: guild.id,
            });
            if (eventSettings.logs) {
                const channel = yield guild.channels.fetch(eventSettings.logs);
                if (channel && channel.type === discord_js_1.ChannelType.GuildText) {
                    channel.send({ embeds: [embed] }).catch(console.error);
                }
            }
            for (const violation of violators[executorId]) {
                const { targetId, change } = violation;
                if (change.key == "nick") {
                    const targetMember = guild.members.cache.get(targetId);
                    yield (targetMember === null || targetMember === void 0 ? void 0 : targetMember.edit({ nick: (change.old || (targetMember === null || targetMember === void 0 ? void 0 : targetMember.user.username)).toString() }));
                }
            }
        }
        setTimeout(() => {
            try {
                violators[executorId] = violators[executorId].filter(v => v.id !== search);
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
});
exports.handleMemberNicknameUpdate = handleMemberNicknameUpdate;
