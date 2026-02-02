import { BotEvent } from "../types";
import { AuditLogEvent, Events, Guild, GuildAuditLogsEntry } from "discord.js";
import { HandleChannelCreate } from "./handlers/channelCreate";
import { HandleChannelDelete } from "./handlers/channelDelete";
import { HandleChannelUpdate } from "./handlers/channelUpdate";
import { HandleMemberBanAdd } from "./handlers/memberBanAdd";
import { HandleMemberUpdate } from "./handlers/MemberUpdate";
import { handleMemberRolesUpdate } from "./handlers/MemberUpdate/handleRolesUpdate";
import { HandleGuildUpdate } from "./handlers/guildUpdate";
import { handleMemberAdminRolesUpdate } from "./handlers/MemberUpdate/handleAdminRolesUpdate";

const event: BotEvent = {
    name: Events.GuildAuditLogEntryCreate,
    execute: async (guildAuditLogsEntry: GuildAuditLogsEntry, guild: Guild) => {
        if (guildAuditLogsEntry.executorId === process.env.CLIENT_ID) {
            return;
        }

        switch (guildAuditLogsEntry.action) {
            case AuditLogEvent.ChannelCreate:
                return await HandleChannelCreate(guildAuditLogsEntry, guild);
            case AuditLogEvent.ChannelDelete:
                return await HandleChannelDelete(guildAuditLogsEntry, guild);
            case AuditLogEvent.ChannelUpdate:
                return await HandleChannelUpdate(guildAuditLogsEntry, guild);
            case AuditLogEvent.MemberBanAdd:
                return await HandleMemberBanAdd(guildAuditLogsEntry, guild);
            case AuditLogEvent.MemberUpdate:
                return await HandleMemberUpdate(guildAuditLogsEntry, guild);
            case AuditLogEvent.MemberRoleUpdate:
                handleMemberRolesUpdate(guildAuditLogsEntry, guild).catch(
                    console.error
                );
                handleMemberAdminRolesUpdate(guildAuditLogsEntry, guild).catch(
                    console.error
                );
                return;
            case AuditLogEvent.GuildUpdate:
                return await HandleGuildUpdate(guildAuditLogsEntry, guild);
            default:
                return;
        }
    },
};

export default event;
