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
exports.HandleTimeout = void 0;
const types_1 = require("../../../types");
const jsondb_1 = require("../../../jsondb");
const nanoid_1 = require("nanoid");
const discord_js_1 = require("discord.js");
const log_1 = __importDefault(require("../../../schemas/log"));
const functions_1 = require("../../../functions");
const clearRolesWithQuarantine_1 = require("../../../utils/clearRolesWithQuarantine");
const ms_1 = __importDefault(require("ms"));
const violators = {};
// Функция для восстановления таймаута
const restoreTimeout = (guild, targetId, oldTimeout, newTimeout, actionType) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const member = yield guild.members.fetch(targetId);
        if (!member) {
            console.log(`❌ Member ${targetId} not found for timeout restoration`);
            return false;
        }
        console.log(`🔄 Restoring timeout for: ${member.user.tag}, action: ${actionType}`);
        console.log(`🔍 Old timeout: ${oldTimeout}, New timeout: ${newTimeout}`);
        if (actionType === types_1.CustomEvents.TimeoutAdd) {
            // Если был выдан таймаут, снимаем его (отменяем действие)
            yield member.timeout(null, 'AntiCrash: Timeout restoration - removing timeout');
            console.log(`✅ Timeout removed from: ${member.user.tag}`);
            return true;
        }
        else if (actionType === types_1.CustomEvents.TimeoutRemove && oldTimeout) {
            // Если был снят таймаут, возвращаем его обратно
            const timeoutDate = new Date(oldTimeout);
            if (timeoutDate > new Date()) {
                const timeoutMs = timeoutDate.getTime() - Date.now();
                yield member.timeout(timeoutMs, 'AntiCrash: Timeout restoration - restoring timeout');
                console.log(`✅ Timeout restored for: ${member.user.tag} until ${timeoutDate}`);
                return true;
            }
            else {
                console.log(`⚠️ Old timeout ${timeoutDate} has already expired, cannot restore`);
            }
        }
        return false;
    }
    catch (error) {
        console.error(`❌ Failed to restore timeout for ${targetId}:`, error);
        return false;
    }
});
const HandleTimeout = (memberUpdateLog, guild) => __awaiter(void 0, void 0, void 0, function* () {
    const change = memberUpdateLog.changes[0];
    if (change.key !== "communication_disabled_until")
        return;
    const { executorId, targetId } = memberUpdateLog;
    if (!executorId || executorId === guild.ownerId || !targetId)
        return;
    const clientMember = yield guild.members.fetch(guild.client.user.id);
    const executorMember = yield guild.members.fetch(executorId);
    const clientHighest = clientMember.roles.highest;
    const executorHighest = executorMember.roles.highest;
    if (clientHighest.rawPosition <= executorHighest.rawPosition)
        return;
    const type = change.new ? types_1.CustomEvents.TimeoutAdd : types_1.CustomEvents.TimeoutRemove;
    const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${type}`);
    if (eventSettings.whitelist.includes(executorId))
        return;
    const search = (0, nanoid_1.nanoid)(8);
    let message = (0, discord_js_1.time)(new Date(), discord_js_1.TimestampStyles.ShortDate);
    if (change.new)
        message += ` Выдача таймаута <@${targetId}> до: ${(0, discord_js_1.time)(new Date(`${change.new}`), discord_js_1.TimestampStyles.ShortTime)}`;
    else
        message += ` Снятие таймаута <@${targetId}> (${(0, discord_js_1.time)(new Date(`${change.old}`), discord_js_1.TimestampStyles.ShortTime)})`;
    const vObj = { id: search, targetId, message, oldTimeout: change.old, newTimeout: change.new };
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
        type: type === types_1.CustomEvents.TimeoutAdd ? "Выдача таймаута" : "Снятие таймаута",
        message, guild_id: guild.id,
    });
    console.log(`📊 Timeout violator count for ${executorId}: ${violators[executorId].length}/${eventSettings.actions_limit}`);
    // Если лимит 0, срабатываем сразу, иначе проверяем превышение лимита
    const limitExceeded = eventSettings.actions_limit === 0 || violators[executorId].length > eventSettings.actions_limit;
    if (limitExceeded) {
        console.log(`🚨 TIMEOUT LIMIT EXCEEDED! Taking action...`);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(`АнтиКраш Система — ${type === types_1.CustomEvents.TimeoutAdd ? "Выдача таймаута" : "Снятие таймаута"}`)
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
        // Восстанавливаем таймауты
        console.log(`🔄 Starting timeout restoration...`);
        let restoredCount = 0;
        for (const violation of violators[executorId]) {
            const restored = yield restoreTimeout(guild, violation.targetId, violation.oldTimeout, violation.newTimeout, type);
            if (restored) {
                restoredCount++;
            }
        }
        if (restoredCount > 0) {
            embed.addFields({
                name: "Восстановление",
                value: `Восстановлено таймаутов: ${restoredCount}`,
                inline: true
            });
            console.log(`🎉 Successfully restored ${restoredCount} timeouts`);
        }
        yield log_1.default.create({
            userid: executorId,
            event: type,
            type: "Выдача/Снятие таймаута",
            message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**. Восстановлено таймаутов: ${restoredCount}`,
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
            violators[executorId] = violators[executorId].filter(v => v.id !== search);
            if (!violators[executorId].length)
                delete violators[executorId];
        }
        catch (e) {
        }
    }, eventSettings.time_limit);
});
exports.HandleTimeout = HandleTimeout;
