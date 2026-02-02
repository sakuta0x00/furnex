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
exports.HandleGuildUpdate = void 0;
const discord_js_1 = require("discord.js");
const VanityClientUrl_1 = __importDefault(require("../../utils/VanityClientUrl"));
const types_1 = require("../../types");
const jsondb_1 = require("../../jsondb");
const nanoid_1 = require("nanoid");
const log_1 = __importDefault(require("../../schemas/log"));
const functions_1 = require("../../functions");
const clearRolesWithQuarantine_1 = require("../../utils/clearRolesWithQuarantine");
const ms_1 = __importDefault(require("ms"));
const violators = {};
const HandleGuildUpdate = (guildUpdateLog, guild) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        if (guildUpdateLog.action != discord_js_1.AuditLogEvent.GuildUpdate)
            return;
        const { executorId } = guildUpdateLog;
        if (!executorId || executorId === process.env.CLIENT_ID || executorId === guild.ownerId)
            return;
        const clientMember = yield guild.members.fetch(guild.client.user.id);
        const executorMember = yield guild.members.fetch(executorId);
        const clientHighest = clientMember.roles.highest;
        const executorHighest = executorMember.roles.highest;
        if (clientHighest.rawPosition <= executorHighest.rawPosition)
            return;
        let event = types_1.CustomEvents.GuildUpdate;
        let eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${event}`);
        if (eventSettings.whitelist.includes(executorId))
            return;
        const tokenSelf = process.env.TOKEN_SELF;
        const urlClient = new VanityClientUrl_1.default(tokenSelf, guild.id, false);
        const search = (0, nanoid_1.nanoid)(8);
        const message = guildUpdateLog.changes.map(change => {
            let msg = "Unknown change";
            if (change.key === "name") {
                msg = `・Смена названия: ${change.old} -> ${change.new}`;
            }
            else if (change.key == "vanity_url_code") {
                msg = `・Смена ссылки сервера: ${change.old} -> ${change.new}`;
            }
            const vObj = { id: search, change, message: msg };
            if (violators.hasOwnProperty(executorId)) {
                violators[executorId].push(vObj);
            }
            else {
                violators[executorId] = [vObj];
            }
            return msg;
        }).join("\n").slice(0, 200);
        const typeText = "Обновление сервера";
        yield log_1.default.create({
            event,
            userid: executorId,
            type: `${typeText} ${(0, discord_js_1.time)(new Date(), discord_js_1.TimestampStyles.ShortDateTime)}`,
            message, guild_id: guild.id,
        });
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
                    return `${v.message}`;
                }).join("\n") || "Пусто",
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
                event,
                userid: executorId,
                type: typeText,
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
                const change = violation.change;
                if (change.key == "name") {
                    yield guild.edit({ name: (change.old || ".").toString() });
                }
                else if (change.key == "vanity_url_code") {
                    urlClient.setVanityURL(change.old);
                }
            }
        }
        // urlClient.on("VanitySuccess", async(res) => {
        //   console.log(`The server url with code ${res.vanityURL} has been set successfully!`);
        //   })
        // urlClient.on('VanityError', async(err) => {
        //   console.log(`An error occurred while setting the server url with code ${change.old}!\nError; ${err.error}`);
        //   })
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
exports.HandleGuildUpdate = HandleGuildUpdate;
