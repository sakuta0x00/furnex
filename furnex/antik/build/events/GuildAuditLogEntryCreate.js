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
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const channelCreate_1 = require("./handlers/channelCreate");
const channelDelete_1 = require("./handlers/channelDelete");
const channelUpdate_1 = require("./handlers/channelUpdate");
const memberBanAdd_1 = require("./handlers/memberBanAdd");
const MemberUpdate_1 = require("./handlers/MemberUpdate");
const handleRolesUpdate_1 = require("./handlers/MemberUpdate/handleRolesUpdate");
const guildUpdate_1 = require("./handlers/guildUpdate");
const handleAdminRolesUpdate_1 = require("./handlers/MemberUpdate/handleAdminRolesUpdate");
const event = {
    name: discord_js_1.Events.GuildAuditLogEntryCreate,
    execute: (guildAuditLogsEntry, guild) => __awaiter(void 0, void 0, void 0, function* () {
        if (guildAuditLogsEntry.executorId === process.env.CLIENT_ID) {
            return;
        }
        switch (guildAuditLogsEntry.action) {
            case discord_js_1.AuditLogEvent.ChannelCreate:
                return yield (0, channelCreate_1.HandleChannelCreate)(guildAuditLogsEntry, guild);
            case discord_js_1.AuditLogEvent.ChannelDelete:
                return yield (0, channelDelete_1.HandleChannelDelete)(guildAuditLogsEntry, guild);
            case discord_js_1.AuditLogEvent.ChannelUpdate:
                return yield (0, channelUpdate_1.HandleChannelUpdate)(guildAuditLogsEntry, guild);
            case discord_js_1.AuditLogEvent.MemberBanAdd:
                return yield (0, memberBanAdd_1.HandleMemberBanAdd)(guildAuditLogsEntry, guild);
            case discord_js_1.AuditLogEvent.MemberUpdate:
                return yield (0, MemberUpdate_1.HandleMemberUpdate)(guildAuditLogsEntry, guild);
            case discord_js_1.AuditLogEvent.MemberRoleUpdate:
                (0, handleRolesUpdate_1.handleMemberRolesUpdate)(guildAuditLogsEntry, guild).catch(console.error);
                (0, handleAdminRolesUpdate_1.handleMemberAdminRolesUpdate)(guildAuditLogsEntry, guild).catch(console.error);
                return;
            case discord_js_1.AuditLogEvent.GuildUpdate:
                return yield (0, guildUpdate_1.HandleGuildUpdate)(guildAuditLogsEntry, guild);
            default:
                return;
        }
    }),
};
exports.default = event;
