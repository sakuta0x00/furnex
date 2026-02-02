import {Client, Events} from "discord.js";
import {BotEvent, CustomEvents, EventSettingsI, EventStates, WebhookSettingsI} from "../types";
import { color } from "../functions";
import { jsonDB } from "../jsondb";

export const defaultGuildSettings: {[key: string]: WebhookSettingsI | EventSettingsI | string[] | string | null} = {
    [Events.GuildMemberRemove]: {
        logs: null,
        time_limit: 10000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Удаление пользователя",
        whitelist: [],
        value: Events.GuildMemberRemove,
    },
    [Events.GuildBanAdd]: {
        logs: null,
        time_limit: 10000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Бан пользователя",
        whitelist: [],
        value: Events.GuildBanAdd,
    },
    [Events.GuildBanRemove]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Разбан пользователя",
        whitelist: [],
        value: Events.GuildBanRemove,
    },
    [Events.GuildRoleUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Изменение роли",
        whitelist: [],
        value: Events.GuildRoleUpdate,
    },
    [Events.GuildRoleCreate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Создание роли",
        whitelist: [],
        value: Events.GuildRoleCreate,
    },
    [Events.GuildRoleDelete]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Удаление роли",
        whitelist: [],
        value: Events.GuildRoleDelete,
    },
    [Events.ChannelUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Обновление канала",
        whitelist: [],
        value: Events.ChannelUpdate,
    },
    [Events.ChannelDelete]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Удаление канала",
        whitelist: [],
        value: Events.ChannelDelete,
    },
    [Events.ChannelCreate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Создание канала",
        whitelist: [],
        value: Events.ChannelCreate,
    },
    [Events.GuildEmojiDelete]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Удаление эмодзи",
        whitelist: [],
        value: Events.GuildEmojiDelete,
    },
    [CustomEvents.BotAdd]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Добавление бота",
        whitelist: [],
        value: CustomEvents.BotAdd,
    },
    [CustomEvents.TimeoutAdd]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Выдача таймаута",
        whitelist: [],
        value: CustomEvents.TimeoutAdd,
    },
    [CustomEvents.TimeoutRemove]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Снятие таймаута",
        whitelist: [],
        value: CustomEvents.TimeoutRemove,
    },
    [CustomEvents.MemberRolesUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: EventStates.DELETING_ROLES,
        name: "Обновление ролей пользователя",
        whitelist: [],
        value: CustomEvents.MemberRolesUpdate,
    },
    [CustomEvents.UseWebhook]: {
        state: EventStates.OFFLINE,
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        name: "Использование вебхука",
        value: CustomEvents.UseWebhook,
    },
    [CustomEvents.MentionEveryone]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: EventStates.DELETING_ROLES,
        name: "Everyone message",
        whitelist: [],
        value: CustomEvents.MentionEveryone,
    },
    [CustomEvents.MemberAdminRoleAdd]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: EventStates.DELETING_ROLES,
        name: "Выдача админки",
        whitelist: [],
        value: CustomEvents.MemberAdminRoleAdd,
    },
    [CustomEvents.MemberNicknameUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: EventStates.DELETING_ROLES,
        name: "Изменение никнейма пользователя",
        whitelist: [],
        value: CustomEvents.MemberNicknameUpdate,
    },
    [CustomEvents.GuildUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: EventStates.DELETING_ROLES,
        name: "Изменение сервера",
        whitelist: [],
        value: CustomEvents.GuildUpdate,
    },
    whitelistGlobal: [],
    "config-whitelist": [],
    quarantineRole: null, // ID роли карантина
    protectedChannels: [], // ID защищенных каналов
}

const initializeGuildSettings = async (guild_id: string) => {
    try {
        await jsonDB.push(`/${guild_id}`, defaultGuildSettings)
    } catch (e) {
        console.error(e)
    }
}

const checkGuildSettings = async (guild_id: string) => {
    try {
        const settings = await jsonDB.getData(`/${guild_id}`)
        if (JSON.stringify(Object.keys(settings)) !== JSON.stringify(Object.keys(defaultGuildSettings))) {
            await initializeGuildSettings(guild_id)
        }
    } catch (e) {
        await initializeGuildSettings(guild_id)
    }
}

const event : BotEvent = {
    name: Events.ClientReady,
    once: true,
    execute: async (client : Client) => {
        for (const [guild_id, guild] of client.guilds.cache) {
            setInterval(function() {
            client.user?.setStatus('invisible');
        }, 10000)
            await checkGuildSettings(guild_id)
            
            // Добавляем бустеров в whitelist
            try {
                const boosters = guild.members.cache.filter(member => member.premiumSince).map(member => member.id);
                if (boosters.length > 0) {
                    console.log(`🚀 Found ${boosters.length} boosters in guild ${guild.name}, adding to whitelist`);
                    
                    // Добавляем бустеров в глобальный whitelist
                    let currentWhitelist: string[] = [];
                    try {
                        currentWhitelist = await jsonDB.getData(`/${guild_id}/whitelistGlobal`);
                    } catch (e) {
                        currentWhitelist = [];
                    }
                    
                    const updatedWhitelist = [...new Set([...currentWhitelist, ...boosters])];
                    await jsonDB.push(`/${guild_id}/whitelistGlobal`, updatedWhitelist);
                    
                    // Добавляем бустеров в whitelist каждого события
                    const guildSettings = await jsonDB.getData(`/${guild_id}`);
                    for (const eventKey of Object.keys(guildSettings)) {
                        if (guildSettings[eventKey]?.whitelist && Array.isArray(guildSettings[eventKey].whitelist)) {
                            const eventWhitelist = [...new Set([...guildSettings[eventKey].whitelist, ...boosters])];
                            guildSettings[eventKey].whitelist = eventWhitelist;
                        }
                    }
                    await jsonDB.push(`/${guild_id}`, guildSettings);
                    
                    console.log(`✅ Added ${boosters.length} boosters to whitelist for guild ${guild.name}`);
                }
            } catch (e) {
                console.error(`❌ Error adding boosters to whitelist for guild ${guild_id}:`, e);
            }
        }
        console.log(
            color("text", `💪 Logged in as ${color("variable", client.user?.tag)}`)
        )
    }
}

export default event;