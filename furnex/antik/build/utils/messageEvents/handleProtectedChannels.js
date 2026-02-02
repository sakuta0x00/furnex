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
exports.handleProtectedChannels = void 0;
const discord_js_1 = require("discord.js");
const jsondb_1 = require("../../jsondb");
const clearRolesWithQuarantine_1 = require("../clearRolesWithQuarantine");
const functions_1 = require("../../functions");
const log_1 = __importDefault(require("../../schemas/log"));
const violators = {};
const handleProtectedChannels = (message) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        if (!message.guild || message.author.bot || message.system)
            return;
        if (message.channel.type !== discord_js_1.ChannelType.GuildText)
            return;
        // Проверяем является ли канал защищенным
        let protectedChannels = [];
        try {
            protectedChannels = yield jsondb_1.jsonDB.getData(`/${message.guild.id}/protectedChannels`);
        }
        catch (e) {
            // Нет защищенных каналов
            return;
        }
        if (!protectedChannels.includes(message.channel.id))
            return;
        console.log(`🛡️ Message in protected channel detected: ${message.channel.name} by ${message.author.tag}`);
        // Проверяем whitelist
        let whitelist = [];
        try {
            whitelist = yield jsondb_1.jsonDB.getData(`/${message.guild.id}/whitelistGlobal`);
        }
        catch (e) {
            whitelist = [];
        }
        if (whitelist.includes(message.author.id)) {
            console.log(`✅ User ${message.author.tag} is in whitelist, allowing message`);
            return;
        }
        // Проверяем является ли пользователь владельцем сервера
        if (message.author.id === message.guild.ownerId) {
            console.log(`✅ User ${message.author.tag} is guild owner, allowing message`);
            return;
        }
        // Удаляем сообщение
        yield message.delete().catch(console.error);
        console.log(`🗑️ Deleted message from ${message.author.tag} in protected channel`);
        const userId = message.author.id;
        const now = Date.now();
        const oneHourAgo = now - (60 * 60 * 1000); // 1 час назад
        // Инициализируем или обновляем данные нарушителя
        if (!violators[userId]) {
            violators[userId] = { messageIds: [], timestamp: now };
        }
        violators[userId].messageIds.push(message.id);
        // СНАЧАЛА ВЫДАЕМ КАРАНТИН
        let punishmentText = "";
        try {
            const member = yield message.guild.members.fetch(userId);
            if (member) {
                console.log(`🚨 Applying quarantine to ${message.author.tag} for writing in protected channel`);
                punishmentText = yield (0, clearRolesWithQuarantine_1.clearRolesWithQuarantine)(member, [], message.guild.id);
                console.log(`✅ Successfully applied quarantine to ${message.author.tag}: ${punishmentText}`);
            }
        }
        catch (e) {
            console.error(`❌ Error applying quarantine:`, e);
            punishmentText = "Ошибка применения карантина";
        }
        // ЗАТЕМ УДАЛЯЕМ ВСЕ СООБЩЕНИЯ ПОЛЬЗОВАТЕЛЯ НА ВСЕМ СЕРВЕРЕ ЗА ПОСЛЕДНИЙ ЧАС
        console.log(`🔍 Searching for messages from ${message.author.tag} on entire server in the last hour...`);
        let totalDeletedCount = 0;
        try {
            // Получаем все текстовые каналы сервера
            const textChannels = message.guild.channels.cache.filter(channel => {
                var _a, _b, _c;
                return channel.type === discord_js_1.ChannelType.GuildText &&
                    ((_a = channel.permissionsFor(message.guild.members.me)) === null || _a === void 0 ? void 0 : _a.has('ViewChannel')) &&
                    ((_b = channel.permissionsFor(message.guild.members.me)) === null || _b === void 0 ? void 0 : _b.has('ReadMessageHistory')) &&
                    ((_c = channel.permissionsFor(message.guild.members.me)) === null || _c === void 0 ? void 0 : _c.has('ManageMessages'));
            });
            console.log(`🔍 Found ${textChannels.size} accessible text channels to search`);
            // Проходим по всем доступным каналам
            for (const [, channel] of textChannels) {
                try {
                    console.log(`🔍 Searching in channel: ${channel.name}`);
                    // Проверяем что канал действительно текстовый
                    if (channel.type !== discord_js_1.ChannelType.GuildText)
                        continue;
                    // Получаем сообщения из канала (максимум 100 за раз)
                    const messages = yield channel.messages.fetch({ limit: 100 });
                    const userMessages = messages.filter((msg) => msg.author.id === userId &&
                        msg.createdTimestamp > oneHourAgo &&
                        msg.id !== message.id // Исключаем уже удаленное сообщение
                    );
                    let channelDeletedCount = 0;
                    for (const [, msg] of userMessages) {
                        try {
                            yield msg.delete();
                            channelDeletedCount++;
                            totalDeletedCount++;
                            console.log(`🗑️ Deleted message from ${message.author.tag} in ${channel.name}`);
                            // Небольшая задержка чтобы не превысить rate limit
                            yield new Promise(resolve => setTimeout(resolve, 100));
                        }
                        catch (e) {
                            // Сообщение уже удалено или нет прав
                            console.log(`⚠️ Could not delete message in ${channel.name}: ${e.message}`);
                        }
                    }
                    if (channelDeletedCount > 0) {
                        console.log(`🧹 Deleted ${channelDeletedCount} messages from ${message.author.tag} in ${channel.name}`);
                    }
                }
                catch (e) {
                    console.error(`❌ Error searching in channel ${channel.name}:`, e.message);
                }
            }
            if (totalDeletedCount > 0) {
                console.log(`🧹 Total deleted ${totalDeletedCount} messages from ${message.author.tag} across the server`);
            }
            else {
                console.log(`ℹ️ No messages found to delete from ${message.author.tag} in the last hour`);
            }
        }
        catch (e) {
            console.error(`❌ Error during server-wide message cleanup:`, e);
        }
        // ЛОГИРУЕМ НАРУШЕНИЕ И ОТПРАВЛЯЕМ В КАНАЛ ЛОГОВ
        try {
            // Логируем нарушение
            yield log_1.default.create({
                userid: userId,
                guild_id: message.guild.id,
                target_id: message.channel.id,
                type: "Сообщение в защищенном канале",
                event: "ProtectedChannel",
                message: `Канал: <#${message.channel.id}>\nСодержание: ${message.content.slice(0, 100)}${message.content.length > 100 ? '...' : ''}\nУдалено сообщений на сервере: ${totalDeletedCount}`,
            });
            // Отправляем уведомление в канал логов (если настроен)
            try {
                // Ищем канал логов из любого события (используем первый найденный)
                const guildSettings = yield jsondb_1.jsonDB.getData(`/${message.guild.id}`);
                let logsChannelId = null;
                for (const eventKey of Object.keys(guildSettings)) {
                    if ((_a = guildSettings[eventKey]) === null || _a === void 0 ? void 0 : _a.logs) {
                        logsChannelId = guildSettings[eventKey].logs;
                        break;
                    }
                }
                if (logsChannelId) {
                    const logsChannel = yield message.guild.channels.fetch(logsChannelId);
                    if (logsChannel && logsChannel.type === discord_js_1.ChannelType.GuildText) {
                        const embed = new discord_js_1.EmbedBuilder()
                            .setTitle("🛡️ АнтиКраш Система — Защищенный канал")
                            .addFields({
                            name: "Пользователь",
                            value: `<@${userId}>`,
                            inline: true,
                        }, {
                            name: "Канал",
                            value: `<#${message.channel.id}>`,
                            inline: true,
                        }, {
                            name: "Наказание",
                            value: punishmentText,
                            inline: true,
                        }, {
                            name: "Удалено сообщений",
                            value: `${totalDeletedCount} сообщений за последний час`,
                            inline: true,
                        }, {
                            name: "Сообщение",
                            value: message.content.slice(0, 1000) || "Пустое сообщение",
                            inline: false,
                        })
                            .setColor((0, functions_1.getThemeColor)("default"))
                            .setTimestamp();
                        yield logsChannel.send({ embeds: [embed] });
                    }
                }
            }
            catch (e) {
                console.error(`❌ Error sending log message:`, e);
            }
        }
        catch (e) {
            console.error(`❌ Error logging violation:`, e);
        }
        // Очищаем старые записи нарушителей (старше 1 часа)
        for (const [violatorId, data] of Object.entries(violators)) {
            if (data.timestamp < oneHourAgo) {
                delete violators[violatorId];
            }
        }
    }
    catch (error) {
        console.error(`❌ Error in handleProtectedChannels:`, error);
    }
});
exports.handleProtectedChannels = handleProtectedChannels;
