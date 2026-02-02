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
const nanoid_1 = require("nanoid");
const log_1 = __importDefault(require("../schemas/log"));
const ms_1 = __importDefault(require("ms"));
const violators = {};
const event = {
    name: discord_js_1.Events.GuildRoleUpdate,
    execute: (oldRole, newRole) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const guild = newRole.guild;
            const fetchedLogs = yield guild.fetchAuditLogs({
                limit: 1,
                type: discord_js_1.AuditLogEvent.RoleUpdate,
            });
            const roleUpdateLog = fetchedLogs.entries.first();
            const { executorId, targetId: roleId } = roleUpdateLog;
            if (executorId === guild.ownerId || executorId === process.env.CLIENT_ID)
                return;
            let desc = ``;
            if (oldRole.name !== newRole.name)
                desc += `\nНазвание: **${oldRole.name}** -> **${newRole.name}**`;
            if (oldRole.color !== newRole.color)
                desc += `\nЦвет: **${oldRole.color}** -> **${newRole.color}**`;
            if (oldRole.hoist !== newRole.hoist) {
                if (oldRole.hoist)
                    desc += `\nРоль не отображается отдельно`;
                else
                    desc += `\nРоль отображается отдельно`;
            }
            const bit1 = oldRole.permissions.bitfield;
            const bit2 = newRole.permissions.bitfield;
            if (bit1 !== bit2)
                desc += `\nПрава: **${bit1}** -> **${bit2}**`;
            if (oldRole.mentionable !== newRole.mentionable) {
                if (oldRole.mentionable)
                    desc += `\nРоль не пингуется`;
                else
                    desc += `\nРоль пингуется`;
            }
            if (oldRole.icon !== newRole.icon)
                desc += `\nИконка: ${oldRole.icon} -> ${newRole.icon}`;
            if (!desc)
                return;
            desc = desc.slice(0, 200);
            const clientMember = yield guild.members.fetch(guild.client.user.id);
            const executorMember = yield guild.members.fetch(executorId);
            const clientHighest = clientMember.roles.highest;
            const executorHighest = executorMember.roles.highest;
            if (clientHighest.rawPosition <= executorHighest.rawPosition)
                return;
            const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${discord_js_1.Events.GuildRoleUpdate}`);
            if (eventSettings.whitelist.includes(executorId))
                return;
            const search = (0, nanoid_1.nanoid)(8);
            const vObj = { id: search, roleId, message: desc };
            if (violators.hasOwnProperty(executorId)) {
                violators[executorId].push(vObj);
            }
            else {
                violators[executorId] = [vObj];
            }
            yield log_1.default.create({
                userid: executorId,
                type: `Обновление роли ${newRole}`,
                event: discord_js_1.Events.GuildRoleUpdate,
                target_id: roleId,
                message: desc,
                guild_id: guild.id,
            });
            if (violators[executorId].length > eventSettings.actions_limit) {
                const embed = new discord_js_1.EmbedBuilder()
                    .setTitle("АнтиКраш Система — Изменение роли")
                    .addFields({
                    name: "Пользователь",
                    value: `<@${executorId}>`,
                    inline: true,
                }, {
                    name: `Нарушений (${violators[executorId].length})`,
                    value: [...new Set(violators[executorId].map(v => `<@&${v.roleId}>`))].join("\n") || "Пусто",
                    inline: true,
                }, { name: '\u200b', value: '\u200b', inline: true }, {
                    name: `Изменения`,
                    value: `${violators[executorId].map(v => `<@&${v.roleId}> - ${v.message}`).join("\n").slice(0, 1024)}`,
                })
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
                    type: "Обновление роли",
                    event: discord_js_1.Events.GuildRoleUpdate,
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
    })
};
exports.default = event;
