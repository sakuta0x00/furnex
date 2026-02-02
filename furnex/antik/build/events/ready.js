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
exports.defaultGuildSettings = void 0;
const discord_js_1 = require("discord.js");
const types_1 = require("../types");
const functions_1 = require("../functions");
const jsondb_1 = require("../jsondb");
exports.defaultGuildSettings = {
    [discord_js_1.Events.GuildMemberRemove]: {
        logs: null,
        time_limit: 10000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Удаление пользователя",
        whitelist: [],
        value: discord_js_1.Events.GuildMemberRemove,
    },
    [discord_js_1.Events.GuildBanAdd]: {
        logs: null,
        time_limit: 10000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Бан пользователя",
        whitelist: [],
        value: discord_js_1.Events.GuildBanAdd,
    },
    [discord_js_1.Events.GuildBanRemove]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Разбан пользователя",
        whitelist: [],
        value: discord_js_1.Events.GuildBanRemove,
    },
    [discord_js_1.Events.GuildRoleUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Изменение роли",
        whitelist: [],
        value: discord_js_1.Events.GuildRoleUpdate,
    },
    [discord_js_1.Events.GuildRoleCreate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Создание роли",
        whitelist: [],
        value: discord_js_1.Events.GuildRoleCreate,
    },
    [discord_js_1.Events.GuildRoleDelete]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Удаление роли",
        whitelist: [],
        value: discord_js_1.Events.GuildRoleDelete,
    },
    [discord_js_1.Events.ChannelUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Обновление канала",
        whitelist: [],
        value: discord_js_1.Events.ChannelUpdate,
    },
    [discord_js_1.Events.ChannelDelete]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Удаление канала",
        whitelist: [],
        value: discord_js_1.Events.ChannelDelete,
    },
    [discord_js_1.Events.ChannelCreate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Создание канала",
        whitelist: [],
        value: discord_js_1.Events.ChannelCreate,
    },
    [discord_js_1.Events.GuildEmojiDelete]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Удаление эмодзи",
        whitelist: [],
        value: discord_js_1.Events.GuildEmojiDelete,
    },
    [types_1.CustomEvents.BotAdd]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Добавление бота",
        whitelist: [],
        value: types_1.CustomEvents.BotAdd,
    },
    [types_1.CustomEvents.TimeoutAdd]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Выдача таймаута",
        whitelist: [],
        value: types_1.CustomEvents.TimeoutAdd,
    },
    [types_1.CustomEvents.TimeoutRemove]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Снятие таймаута",
        whitelist: [],
        value: types_1.CustomEvents.TimeoutRemove,
    },
    [types_1.CustomEvents.MemberRolesUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Обновление ролей пользователя",
        whitelist: [],
        value: types_1.CustomEvents.MemberRolesUpdate,
    },
    [types_1.CustomEvents.UseWebhook]: {
        state: types_1.EventStates.OFFLINE,
        logs: null,
        time_limit: 5000,
        actions_limit: 3,
        name: "Использование вебхука",
        value: types_1.CustomEvents.UseWebhook,
    },
    [types_1.CustomEvents.MentionEveryone]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Everyone message",
        whitelist: [],
        value: types_1.CustomEvents.MentionEveryone,
    },
    [types_1.CustomEvents.MemberAdminRoleAdd]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Выдача админки",
        whitelist: [],
        value: types_1.CustomEvents.MemberAdminRoleAdd,
    },
    [types_1.CustomEvents.MemberNicknameUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Изменение никнейма пользователя",
        whitelist: [],
        value: types_1.CustomEvents.MemberNicknameUpdate,
    },
    [types_1.CustomEvents.GuildUpdate]: {
        logs: null,
        time_limit: 5000,
        actions_limit: 1,
        state: types_1.EventStates.DELETING_ROLES,
        name: "Изменение сервера",
        whitelist: [],
        value: types_1.CustomEvents.GuildUpdate,
    },
    whitelistGlobal: [],
    "config-whitelist": [],
    quarantineRole: null,
    protectedChannels: [], // ID защищенных каналов
};
const initializeGuildSettings = (guild_id) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield jsondb_1.jsonDB.push(`/${guild_id}`, exports.defaultGuildSettings);
    }
    catch (e) {
        console.error(e);
    }
});
const checkGuildSettings = (guild_id) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const settings = yield jsondb_1.jsonDB.getData(`/${guild_id}`);
        if (JSON.stringify(Object.keys(settings)) !== JSON.stringify(Object.keys(exports.defaultGuildSettings))) {
            yield initializeGuildSettings(guild_id);
        }
    }
    catch (e) {
        yield initializeGuildSettings(guild_id);
    }
});
const event = {
    name: discord_js_1.Events.ClientReady,
    once: true,
    execute: (client) => __awaiter(void 0, void 0, void 0, function* () {
        var _a, _b;
        for (const [guild_id, guild] of client.guilds.cache) {
            setInterval(function () {
                var _a;
                (_a = client.user) === null || _a === void 0 ? void 0 : _a.setStatus('invisible');
            }, 10000);
            yield checkGuildSettings(guild_id);
            // Добавляем бустеров в whitelist
            try {
                const boosters = guild.members.cache.filter(member => member.premiumSince).map(member => member.id);
                if (boosters.length > 0) {
                    console.log(`🚀 Found ${boosters.length} boosters in guild ${guild.name}, adding to whitelist`);
                    // Добавляем бустеров в глобальный whitelist
                    let currentWhitelist = [];
                    try {
                        currentWhitelist = yield jsondb_1.jsonDB.getData(`/${guild_id}/whitelistGlobal`);
                    }
                    catch (e) {
                        currentWhitelist = [];
                    }
                    const updatedWhitelist = [...new Set([...currentWhitelist, ...boosters])];
                    yield jsondb_1.jsonDB.push(`/${guild_id}/whitelistGlobal`, updatedWhitelist);
                    // Добавляем бустеров в whitelist каждого события
                    const guildSettings = yield jsondb_1.jsonDB.getData(`/${guild_id}`);
                    for (const eventKey of Object.keys(guildSettings)) {
                        if (((_a = guildSettings[eventKey]) === null || _a === void 0 ? void 0 : _a.whitelist) && Array.isArray(guildSettings[eventKey].whitelist)) {
                            const eventWhitelist = [...new Set([...guildSettings[eventKey].whitelist, ...boosters])];
                            guildSettings[eventKey].whitelist = eventWhitelist;
                        }
                    }
                    yield jsondb_1.jsonDB.push(`/${guild_id}`, guildSettings);
                    console.log(`✅ Added ${boosters.length} boosters to whitelist for guild ${guild.name}`);
                }
            }
            catch (e) {
                console.error(`❌ Error adding boosters to whitelist for guild ${guild_id}:`, e);
            }
        }
        console.log((0, functions_1.color)("text", `💪 Logged in as ${(0, functions_1.color)("variable", (_b = client.user) === null || _b === void 0 ? void 0 : _b.tag)}`));
    })
};
exports.default = event;
