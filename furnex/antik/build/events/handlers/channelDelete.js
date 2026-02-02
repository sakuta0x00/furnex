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
exports.HandleChannelDelete = void 0;
const discord_js_1 = require("discord.js");
const clearRolesWithQuarantine_1 = require("../../utils/clearRolesWithQuarantine");
const types_1 = require("../../types");
const functions_1 = require("../../functions");
const log_1 = __importDefault(require("../../schemas/log"));
const jsondb_1 = require("../../jsondb");
const ms_1 = __importDefault(require("ms"));
const timedViolation_1 = require("./timedViolation");
const violators = {};
// Хранилище информации о удаленных каналах для восстановления
const deletedChannelsInfo = {};
const channelConvertType = {
    0: "Серверный текстовый",
    1: "-",
    2: "Серверный голосовой",
    3: "-",
    4: "Серверная категория",
    5: "Канал анонсов",
    6: "-",
    7: "-",
    8: "-",
    9: "-",
    10: "Ветка с анонсами",
    11: "Публичная ветка",
    12: "Приватная ветка",
    13: "Трибуна",
    14: "Папка",
    15: "Форум",
};
// Функция для восстановления канала
const restoreChannel = (guild, channelInfo) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log(`🔄 Restoring channel: ${channelInfo.name} (type: ${channelInfo.type})`);
        let restoredChannel;
        switch (channelInfo.type) {
            case discord_js_1.ChannelType.GuildText:
                restoredChannel = yield guild.channels.create({
                    name: channelInfo.name,
                    type: discord_js_1.ChannelType.GuildText,
                    parent: channelInfo.parentId,
                    position: channelInfo.position,
                    topic: channelInfo.topic,
                    nsfw: channelInfo.nsfw,
                    rateLimitPerUser: channelInfo.rateLimitPerUser,
                    permissionOverwrites: channelInfo.permissionOverwrites,
                    reason: 'AntiCrash: Channel restoration'
                });
                break;
            case discord_js_1.ChannelType.GuildVoice:
                restoredChannel = yield guild.channels.create({
                    name: channelInfo.name,
                    type: discord_js_1.ChannelType.GuildVoice,
                    parent: channelInfo.parentId,
                    position: channelInfo.position,
                    bitrate: channelInfo.bitrate,
                    userLimit: channelInfo.userLimit,
                    permissionOverwrites: channelInfo.permissionOverwrites,
                    reason: 'AntiCrash: Channel restoration'
                });
                break;
            case discord_js_1.ChannelType.GuildCategory:
                restoredChannel = yield guild.channels.create({
                    name: channelInfo.name,
                    type: discord_js_1.ChannelType.GuildCategory,
                    position: channelInfo.position,
                    permissionOverwrites: channelInfo.permissionOverwrites,
                    reason: 'AntiCrash: Channel restoration'
                });
                break;
            case discord_js_1.ChannelType.GuildAnnouncement:
                restoredChannel = yield guild.channels.create({
                    name: channelInfo.name,
                    type: discord_js_1.ChannelType.GuildAnnouncement,
                    parent: channelInfo.parentId,
                    position: channelInfo.position,
                    topic: channelInfo.topic,
                    nsfw: channelInfo.nsfw,
                    permissionOverwrites: channelInfo.permissionOverwrites,
                    reason: 'AntiCrash: Channel restoration'
                });
                break;
            case discord_js_1.ChannelType.GuildStageVoice:
                restoredChannel = yield guild.channels.create({
                    name: channelInfo.name,
                    type: discord_js_1.ChannelType.GuildStageVoice,
                    parent: channelInfo.parentId,
                    position: channelInfo.position,
                    bitrate: channelInfo.bitrate,
                    permissionOverwrites: channelInfo.permissionOverwrites,
                    reason: 'AntiCrash: Channel restoration'
                });
                break;
            case discord_js_1.ChannelType.GuildForum:
                restoredChannel = yield guild.channels.create({
                    name: channelInfo.name,
                    type: discord_js_1.ChannelType.GuildForum,
                    parent: channelInfo.parentId,
                    position: channelInfo.position,
                    topic: channelInfo.topic,
                    nsfw: channelInfo.nsfw,
                    rateLimitPerUser: channelInfo.rateLimitPerUser,
                    permissionOverwrites: channelInfo.permissionOverwrites,
                    reason: 'AntiCrash: Channel restoration'
                });
                break;
            default:
                // Для других типов каналов создаем текстовый канал
                restoredChannel = yield guild.channels.create({
                    name: channelInfo.name,
                    type: discord_js_1.ChannelType.GuildText,
                    parent: channelInfo.parentId,
                    position: channelInfo.position,
                    permissionOverwrites: channelInfo.permissionOverwrites,
                    reason: 'AntiCrash: Channel restoration (fallback to text)'
                });
                break;
        }
        console.log(`✅ Channel restored: ${restoredChannel.name} (${restoredChannel.id})`);
        return restoredChannel;
    }
    catch (error) {
        console.error(`❌ Failed to restore channel ${channelInfo.name}:`, error);
        return null;
    }
});
const HandleChannelDelete = (channelDeleteLog, guild) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const { executorId, targetId: channelId, target } = channelDeleteLog;
    const channel = target;
    console.log(`🔍 Channel Delete Debug:`);
    console.log(`- Executor: ${executorId}`);
    console.log(`- Guild Owner: ${guild.ownerId}`);
    console.log(`- Channel: ${channel === null || channel === void 0 ? void 0 : channel.name} (${channelId})`);
    if (executorId === guild.ownerId) {
        console.log(`❌ Skipped: Executor is guild owner`);
        return;
    }
    if (!channelId || !executorId) {
        console.log(`❌ Skipped: Missing channelId or executorId`);
        return;
    }
    const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${discord_js_1.Events.ChannelDelete}`);
    console.log(`⚙️ Event Settings:`, eventSettings);
    if (eventSettings.whitelist.includes(executorId)) {
        console.log(`❌ Skipped: User ${executorId} is in whitelist`);
        return;
    }
    if (!channel) {
        console.log(`❌ Skipped: Channel not found`);
        return;
    }
    // Сохраняем информацию о канале для возможного восстановления
    const channelInfo = {
        name: channel.name,
        type: channel.type,
        parentId: channel.parentId,
        position: channel.position,
        topic: channel.topic || undefined,
        nsfw: channel.nsfw || undefined,
        bitrate: channel.bitrate || undefined,
        userLimit: channel.userLimit || undefined,
        rateLimitPerUser: channel.rateLimitPerUser || undefined,
        permissionOverwrites: ((_a = channel.permissionOverwrites) === null || _a === void 0 ? void 0 : _a.cache) ?
            Array.from(channel.permissionOverwrites.cache.values()).map(overwrite => ({
                id: overwrite.id,
                type: overwrite.type,
                allow: overwrite.allow.bitfield.toString(),
                deny: overwrite.deny.bitfield.toString()
            })) : []
    };
    deletedChannelsInfo[channelId] = channelInfo;
    console.log(`💾 Saved channel info for restoration: ${channel.name}`);
    const search = `${channel.name}:${channel.type}:${channel.parentId}`;
    yield log_1.default.create({
        userid: executorId,
        guild_id: guild.id,
        target_id: channelId,
        type: "Удаление канала",
        event: discord_js_1.Events.ChannelDelete,
        message: `Название: **${channel.name}** \n ID: <#${channel.id}> \n ID категории: ${channel.parentId} \n Тип канала: ${channelConvertType[channel.type]}`,
    });
    if (violators.hasOwnProperty(executorId)) {
        violators[executorId].push(search);
    }
    else {
        violators[executorId] = [search];
    }
    console.log(`📊 Violator count for ${executorId}: ${violators[executorId].length}/${eventSettings.actions_limit}`);
    // Если лимит 0, срабатываем сразу, иначе проверяем превышение лимита
    const limitExceeded = eventSettings.actions_limit === 0 || violators[executorId].length > eventSettings.actions_limit;
    if (limitExceeded) {
        console.log(`🚨 LIMIT EXCEEDED! Taking action...`);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle("АнтиКраш Система — Удаление канала")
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
        const clientMember = yield guild.members.fetch(guild.client.user.id);
        const executorMember = yield guild.members.fetch(executorId);
        const clientHighest = clientMember.roles.highest;
        const executorHighest = executorMember.roles.highest;
        console.log(`🔒 Role positions: Bot=${clientHighest.rawPosition}, User=${executorHighest.rawPosition}`);
        if (clientHighest.rawPosition > executorHighest.rawPosition) {
            console.log(`✅ Bot has higher role, executing punishment: ${eventSettings.state}`);
            switch (eventSettings.state) {
                case types_1.EventStates.OFFLINE:
                    embed.addFields({ name: "Наказание", value: "Событие не отслеживается" });
                    break;
                case types_1.EventStates.DELETING_ROLES:
                    const punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(executorMember, [discord_js_1.PermissionFlagsBits.ManageChannels], guild.id);
                    embed.addFields({ name: "Наказание", value: punishmentText });
                    console.log(`🔧 Roles cleared for user ${executorId}`);
                    break;
                case types_1.EventStates.KICK_MEMBER:
                    executorMember.kick(types_1.EventStates.KICK_MEMBER).catch(console.error);
                    embed.addFields({ name: "Наказание", value: "Кик" });
                    console.log(`👢 User ${executorId} kicked`);
                    break;
                case types_1.EventStates.BAN_MEMBER:
                    executorMember.ban({ reason: types_1.EventStates.BAN_MEMBER }).catch(console.error);
                    embed.addFields({ name: "Наказание", value: "Бан" });
                    console.log(`🔨 User ${executorId} banned`);
                    break;
            }
        }
        else {
            console.log(`❌ Bot doesn't have higher role, cannot punish user`);
        }
        // Восстанавливаем удаленные каналы
        console.log(`🔄 Starting channel restoration...`);
        let restoredCount = 0;
        for (const violationId of violators[executorId]) {
            const [channelName, channelType, parentId] = violationId.split(':');
            // Ищем информацию о канале в нашем хранилище
            for (const [deletedChannelId, channelInfo] of Object.entries(deletedChannelsInfo)) {
                if (channelInfo.name === channelName && channelInfo.type.toString() === channelType) {
                    const restoredChannel = yield restoreChannel(guild, channelInfo);
                    if (restoredChannel) {
                        restoredCount++;
                        console.log(`✅ Restored channel: ${restoredChannel.name}`);
                    }
                    // Удаляем информацию о канале после восстановления
                    delete deletedChannelsInfo[deletedChannelId];
                    break;
                }
            }
        }
        if (restoredCount > 0) {
            embed.addFields({
                name: "Восстановление",
                value: `Восстановлено каналов: ${restoredCount}`,
                inline: true
            });
            console.log(`🎉 Successfully restored ${restoredCount} channels`);
        }
        yield log_1.default.create({
            userid: executorId,
            guild_id: guild.id,
            type: "Удаление каналов",
            event: discord_js_1.Events.ChannelDelete,
            message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**. Восстановлено каналов: ${restoredCount}`,
        });
        if (eventSettings.logs) {
            const channel = yield guild.channels.fetch(eventSettings.logs);
            if (channel && channel.type === discord_js_1.ChannelType.GuildText) {
                channel.send({ embeds: [embed] }).catch(console.error);
            }
        }
    }
    else {
        console.log(`✅ Under limit, no action taken`);
    }
    (0, timedViolation_1.handleTimedViolation)(violators, executorId, search, eventSettings.time_limit);
});
exports.HandleChannelDelete = HandleChannelDelete;
