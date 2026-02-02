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
exports.handleMemberRolesUpdate = void 0;
const discord_js_1 = require("discord.js");
const nanoid_1 = require("nanoid");
const ms_1 = __importDefault(require("ms"));
const types_1 = require("../../../types");
const jsondb_1 = require("../../../jsondb");
const log_1 = __importDefault(require("../../../schemas/log"));
const functions_1 = require("../../../functions");
const clearRolesWithQuarantine_1 = require("../../../utils/clearRolesWithQuarantine");
const violators = {};
const handleMemberRolesUpdate = (memberRoleUpdateLog, guild) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        if (memberRoleUpdateLog.action != discord_js_1.AuditLogEvent.MemberRoleUpdate)
            return;
        const { executorId, targetId } = memberRoleUpdateLog;
        if (!executorId || !targetId ||
            executorId === process.env.CLIENT_ID ||
            executorId === guild.ownerId ||
            executorId == targetId)
            return;
        const clientMember = yield guild.members.fetch(guild.client.user.id);
        const executorMember = yield guild.members.fetch(executorId);
        const targetMember = yield guild.members.fetch(targetId);
        const clientHighest = clientMember.roles.highest;
        const executorHighest = executorMember.roles.highest;
        if (clientHighest.rawPosition <= executorHighest.rawPosition)
            return;
        let event = types_1.CustomEvents.MemberRolesUpdate;
        let eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${event}`);
        if (eventSettings.whitelist.includes(executorId))
            return;
        const search = (0, nanoid_1.nanoid)(8);
        const message = memberRoleUpdateLog.changes.map(change => {
            if (change.key === "$add") {
                if (change.new && Array.isArray(change.new)) {
                    return `・Добавлено: ${change.new.map(role => `<@&${role === null || role === void 0 ? void 0 : role.id}>`).join(" ")}`;
                }
            }
            else if (change.key === "$remove") { // @ts-ignore
                if (change.new && Array.isArray(change.new)) {
                    return `・Удалено: ${change.new.map(role => `<@&${role === null || role === void 0 ? void 0 : role.id}>`).join(" ")}`;
                }
            }
        }).join("\n").slice(0, 200);
        const vObj = { id: search, targetId, changes: memberRoleUpdateLog.changes, message };
        if (violators.hasOwnProperty(executorId)) {
            violators[executorId].push(vObj);
        }
        else {
            violators[executorId] = [vObj];
        }
        yield log_1.default.create({
            event,
            userid: executorId,
            target_id: targetId,
            type: `Обновление ролей <@${targetId}> ${(0, discord_js_1.time)(new Date(), discord_js_1.TimestampStyles.ShortDateTime)}`,
            message, guild_id: guild.id,
        });
        const typeText = "Изменение ролей пользователя";
        if (violators[executorId].length > eventSettings.actions_limit) {
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle(`АнтиКраш Система — ${typeText}`)
                .addFields({
                name: "Пользователь",
                value: `<@${executorId}>`,
                inline: true,
            }, {
                name: `Нарушений (${violators[executorId].length})`,
                value: violators[executorId].map(v => {
                    return `<@${v.targetId}>${v.message}`;
                }).join("\n") || "Пусто",
                inline: true,
            }, { name: '\u200b', value: '\u200b', inline: true })
                .setColor((0, functions_1.getThemeColor)("default"));
            switch (eventSettings.state) {
                case types_1.EventStates.OFFLINE:
                    embed.addFields({ name: "Наказание", value: "Событие не отслеживается" });
                    break;
                case types_1.EventStates.DELETING_ROLES:
                    const punishmentTextExecutor = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(executorMember, [discord_js_1.PermissionFlagsBits.ManageRoles], guild.id);
                    // Убираем наказание цели - наказываем только исполнителя
                    embed.addFields({ name: "Наказание", value: `Исполнитель: ${punishmentTextExecutor}` });
                    break;
                case types_1.EventStates.KICK_MEMBER:
                    executorMember.kick(types_1.EventStates.KICK_MEMBER).catch(console.error);
                    targetMember.kick(types_1.EventStates.KICK_MEMBER).catch(console.error);
                    embed.addFields({ name: "Наказание", value: "Кик" });
                    break;
                case types_1.EventStates.BAN_MEMBER:
                    executorMember.ban({ reason: types_1.EventStates.BAN_MEMBER }).catch(console.error);
                    targetMember.ban({ reason: types_1.EventStates.BAN_MEMBER }).catch(console.error);
                    embed.addFields({ name: "Наказание", value: "Бан" });
                    break;
            }
            yield log_1.default.create({
                event,
                userid: executorId,
                type: typeText,
                message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**`,
                guild_id: guild.id,
            });
            for (const v of violators[executorId]) {
                const member = guild.members.cache.get(v.targetId);
                if (member) {
                    for (const change of v.changes) {
                        if (change.key == "$add") {
                            for (const role of change.new) {
                                const guildRole = guild.roles.cache.get(role.id);
                                if (guildRole)
                                    member.roles.remove(guildRole).catch(console.error);
                            }
                        }
                        else if (change.key == "$remove") {
                            for (const role of change.new) {
                                const guildRole = guild.roles.cache.get(role.id);
                                if (guildRole)
                                    member.roles.add(guildRole).catch(console.error);
                            }
                        }
                    }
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
exports.handleMemberRolesUpdate = handleMemberRolesUpdate;
