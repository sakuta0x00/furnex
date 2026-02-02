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
exports.eventsList = void 0;
const discord_js_1 = require("discord.js");
const types_1 = require("../types");
const functions_1 = require("../functions");
const jsondb_1 = require("../jsondb");
const ms_1 = __importDefault(require("ms"));
const config_1 = require("../utils/modals/config");
const handleModalError_1 = require("../utils/modals/handleModalError");
const parseTimeToMs_1 = require("../utils/time/parseTimeToMs");
const nanoid_1 = require("nanoid");
exports.eventsList = [
    { name: "Разбан", value: discord_js_1.Events.GuildBanRemove },
    { name: "Выдача бана", value: discord_js_1.Events.GuildBanAdd },
    { name: "Выдача таймаута", value: types_1.CustomEvents.TimeoutAdd },
    { name: "Снятие таймаута", value: types_1.CustomEvents.TimeoutRemove },
    {
        name: "Изменение ролей пользователя",
        value: types_1.CustomEvents.MemberRolesUpdate,
    },
    {
        name: "Изменение никнейма пользователя",
        value: types_1.CustomEvents.MemberNicknameUpdate,
    },
    { name: "Выдача админки", value: types_1.CustomEvents.MemberAdminRoleAdd },
    { name: "Создание роли", value: discord_js_1.Events.GuildRoleCreate },
    { name: "Изменение роли", value: discord_js_1.Events.GuildRoleUpdate },
    { name: "Удаление роли", value: discord_js_1.Events.GuildRoleDelete },
    { name: "Создание канала", value: discord_js_1.Events.ChannelCreate },
    { name: "Обновление канала", value: discord_js_1.Events.ChannelUpdate },
    { name: "Удаление канала", value: discord_js_1.Events.ChannelDelete },
    { name: "Удаление эмодзи", value: discord_js_1.Events.GuildEmojiDelete },
    { name: "Удаление пользователя", value: discord_js_1.Events.GuildMemberRemove },
    { name: "Добавление бота", value: types_1.CustomEvents.BotAdd },
    { name: "Использование вебхука", value: types_1.CustomEvents.UseWebhook },
    { name: "Использование everyone", value: types_1.CustomEvents.MentionEveryone },
    {
        name: "Изменение названия/ссылки сервера",
        value: types_1.CustomEvents.GuildUpdate,
    },
    // DON'T CHANGE ORDER (logs.ts)
    { name: "Whitelist", value: "whitelist" },
];
const command = {
    command: new discord_js_1.SlashCommandBuilder()
        .setName("config")
        .setDescription("Настройки антикраш системы"),
    cooldown: 3,
    execute: (interaction) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const guild = interaction.guild;
            if (!guild)
                return;
            const whitelistCommand = yield jsondb_1.jsonDB.getData(`/${guild.id}/config-whitelist`);
            const owner = yield process.env.OWNER_ID;
            if (owner &&
                !owner.includes(interaction.user.id) &&
                !whitelistCommand.includes(interaction.user.id) &&
                interaction.user.id !== interaction.guild.ownerId) {
                return interaction
                    .reply({
                    embeds: [
                        new discord_js_1.EmbedBuilder()
                            .setDescription(`У вас нет доступа к этой команде`)
                            .setColor((0, functions_1.getThemeColor)("default")),
                    ],
                    ephemeral: true,
                })
                    .catch(console.error);
            }
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle("Выберите пункт, который хотите настроить")
                .setColor((0, functions_1.getThemeColor)("default"));
            const eventsActionRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder()
                .setCustomId("config-select-event")
                .setPlaceholder("Выберите нужное событие")
                .addOptions(...exports.eventsList.map((event) => new discord_js_1.StringSelectMenuOptionBuilder()
                .setLabel(event.name)
                .setValue(event.value))));
            // Кнопки для дополнительных настроек
            const additionalSettingsRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                .setLabel("🔒 Роль карантина")
                .setCustomId("config-quarantine-role")
                .setStyle(discord_js_1.ButtonStyle.Secondary)
                .setEmoji("🔒"), new discord_js_1.ButtonBuilder()
                .setLabel("🛡️ Защищенные каналы")
                .setCustomId("config-protected-channels")
                .setStyle(discord_js_1.ButtonStyle.Secondary)
                .setEmoji("🛡️"));
            let whitelist = yield jsondb_1.jsonDB.getData(`/${guild.id}/whitelistGlobal`);
            whitelist = [...new Set(whitelist)];
            let page = 0;
            let limit = 5;
            const whitelistNavigationRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                .setEmoji("⬅")
                .setCustomId("list-left")
                .setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder()
                .setEmoji("➡")
                .setCustomId("list-right")
                .setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder()
                .setLabel("Назад")
                .setCustomId("config-back")
                .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                .setLabel("Добавить / Убрать")
                .setCustomId("whitelist-create")
                .setStyle(discord_js_1.ButtonStyle.Success));
            const whitelistEmbed = new discord_js_1.EmbedBuilder()
                .setTitle("Список игнорируемых пользователей")
                .setColor((0, functions_1.getThemeColor)("default"));
            const handleWhitelistUpdateReply = () => {
                whitelist = [...new Set(whitelist)];
                const count = whitelist.length;
                const pages = Math.ceil(count / limit);
                whitelistNavigationRow.components.forEach((c) => c.setDisabled(false));
                if (page >= pages - 1) {
                    page = pages - 1;
                    whitelistNavigationRow.components[1].setDisabled(true);
                }
                if (page <= 0) {
                    page = 0;
                    whitelistNavigationRow.components[0].setDisabled(true);
                }
                const startIdx = page * limit;
                const slicedWhitelist = whitelist.slice(startIdx, startIdx + limit);
                const selectUserRow = new discord_js_1.ActionRowBuilder();
                whitelistEmbed
                    .setDescription(slicedWhitelist
                    .map((id, idx) => {
                    selectUserRow.addComponents(new discord_js_1.ButtonBuilder()
                        .setLabel(`${startIdx + idx + 1}`)
                        .setCustomId(`whitelist-user-${id}`)
                        .setStyle(discord_js_1.ButtonStyle.Secondary));
                    return `**${startIdx + idx + 1}.** <@${id}>`;
                })
                    .join("\n") || "Пусто")
                    .setFooter({ text: `Страница — ${page + 1}/${pages}` });
                const whitelistComponents = [];
                if (slicedWhitelist.length)
                    whitelistComponents.push(selectUserRow);
                whitelistComponents.push(whitelistNavigationRow);
                return {
                    embeds: [whitelistEmbed],
                    components: whitelistComponents,
                };
            };
            // Функция для безопасного редактирования interaction
            const safeEditReply = (content) => __awaiter(void 0, void 0, void 0, function* () {
                try {
                    if (!interaction.replied && !interaction.deferred) {
                        yield interaction.reply(content);
                    }
                    else {
                        yield interaction.editReply(content);
                    }
                }
                catch (error) {
                    if (error.code === 10062) {
                        console.log('Interaction expired, ignoring update');
                    }
                    else {
                        console.error('Error updating interaction:', error);
                    }
                }
            });
            const handleEvent = (event) => {
                const embed = new discord_js_1.EmbedBuilder()
                    .setTitle(`Настройка события — ${event.name}`)
                    .setColor((0, functions_1.getThemeColor)("default"));
                if (event.value !== types_1.CustomEvents.UseWebhook) {
                    embed.addFields({
                        name: "Состояние",
                        value: event.state,
                        inline: true,
                    });
                }
                embed.addFields({
                    name: "Лимит действий",
                    value: event.actions_limit.toString(),
                    inline: true,
                }, {
                    name: "Время действия",
                    value: (0, ms_1.default)(event.time_limit, { long: true }),
                    inline: true,
                });
                if (event.value !== types_1.CustomEvents.UseWebhook) {
                    embed.addFields({
                        name: "Whitelist",
                        value: event.whitelist
                            .map((id) => `<@${id}>`)
                            .join("\n") || "Пусто",
                        inline: true,
                    });
                }
                embed.addFields({
                    name: "Канал для логов",
                    value: event.logs ? `<#${event.logs}>` : "Не установлен",
                    inline: true,
                });
                const selectRowState = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder()
                    .setCustomId("config-event-state")
                    .setPlaceholder("Выберите режим события")
                    .addOptions(...Object.entries(types_1.EventStates).map(([value, name]) => new discord_js_1.StringSelectMenuOptionBuilder()
                    .setLabel(name)
                    .setValue(value))));
                const selectLogsRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder()
                    .setCustomId("config-event-logs")
                    .setPlaceholder("Выберите новый канал для логов")
                    .setChannelTypes(discord_js_1.ChannelType.GuildText));
                const configureRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                    .setLabel("Лимит действий")
                    .setCustomId("config-event-actions-limit")
                    .setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder()
                    .setLabel("Время действия")
                    .setCustomId("config-event-time-limit")
                    .setStyle(discord_js_1.ButtonStyle.Secondary));
                if (event.value !== types_1.CustomEvents.UseWebhook) {
                    configureRow.addComponents(new discord_js_1.ButtonBuilder()
                        .setLabel("Whitelist")
                        .setCustomId("config-event-whitelist")
                        .setStyle(discord_js_1.ButtonStyle.Secondary));
                }
                const navRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                    .setLabel("Назад")
                    .setCustomId("config-back")
                    .setStyle(discord_js_1.ButtonStyle.Primary));
                const components = [];
                if (event.value !== types_1.CustomEvents.UseWebhook)
                    components.push(selectRowState);
                interaction
                    .editReply({
                    embeds: [embed],
                    components: [
                        ...components,
                        selectLogsRow,
                        configureRow,
                        navRow,
                    ],
                })
                    .catch(console.error);
            };
            const handleUserEvents = (member) => __awaiter(void 0, void 0, void 0, function* () {
                const guildSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}`);
                const userEmbed = new discord_js_1.EmbedBuilder()
                    .setTitle("Настройка исключений")
                    .setDescription(`Выберите пункт, который хотите настроить \n для пользователя ${member}`)
                    .setColor((0, functions_1.getThemeColor)("default"));
                const userEventsActionRow = new discord_js_1.ActionRowBuilder();
                let count = 0;
                const stringUserEventSelect = new discord_js_1.StringSelectMenuBuilder()
                    .setCustomId(`config-user-event-${member.id}`)
                    .setPlaceholder("Выберите события")
                    .setMinValues(1);
                for (const key of Object.keys(guildSettings)) {
                    if (guildSettings[key].whitelist) {
                        count++;
                        const event = guildSettings[key];
                        stringUserEventSelect.addOptions(new discord_js_1.StringSelectMenuOptionBuilder()
                            .setEmoji(event.whitelist.includes(member.id)
                            ? "✅"
                            : "❌")
                            .setLabel(event.name)
                            .setValue(event.value));
                    }
                }
                stringUserEventSelect.setMaxValues(count);
                userEventsActionRow.addComponents(stringUserEventSelect);
                const navRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                    .setLabel("Назад")
                    .setCustomId("config-back")
                    .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                    .setLabel("Разрешить все")
                    .setCustomId(`user-all-${member.id}`)
                    .setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder()
                    .setLabel("Удалить")
                    .setCustomId(`user-delete-${member.id}`)
                    .setStyle(discord_js_1.ButtonStyle.Secondary));
                return {
                    embeds: [userEmbed],
                    components: [userEventsActionRow, navRow],
                };
            });
            let selectedEvent;
            interaction
                .reply({
                embeds: [embed],
                components: [eventsActionRow, additionalSettingsRow],
                ephemeral: true,
            })
                .then((m) => {
                const filter = (i) => i.user.id === interaction.user.id;
                const collector = m.createMessageComponentCollector({
                    filter,
                    time: 600000,
                });
                collector.on("collect", (i) => __awaiter(void 0, void 0, void 0, function* () {
                    var _a, _b;
                    if (i.isChannelSelectMenu()) {
                        yield i.deferUpdate();
                        if (i.customId === "config-event-logs") {
                            const value = i.values[0];
                            if (selectedEvent) {
                                selectedEvent.logs = value;
                                yield jsondb_1.jsonDB.push(`/${guild.id}/${selectedEvent.value}/logs`, selectedEvent.logs);
                                handleEvent(selectedEvent);
                            }
                        }
                        else if (i.customId === "config-select-protected-channels") {
                            const channelIds = i.values;
                            yield jsondb_1.jsonDB.push(`/${guild.id}/protectedChannels`, channelIds);
                            i.followUp({
                                content: `✅ Защищенные каналы обновлены: ${channelIds.length > 0 ? channelIds.map(id => `<#${id}>`).join(', ') : 'Список очищен'}`,
                                ephemeral: true
                            }).catch(console.error);
                            // Обновляем меню с новыми каналами
                            const protectedEmbed = new discord_js_1.EmbedBuilder()
                                .setTitle("Настройка защищенных каналов")
                                .setDescription("Выберите каналы, в которых будут удаляться все сообщения и применяться карантин")
                                .addFields({
                                name: "Текущие защищенные каналы",
                                value: channelIds.length > 0
                                    ? channelIds.map(id => `<#${id}>`).join('\n')
                                    : "Не установлены",
                                inline: false
                            })
                                .setColor((0, functions_1.getThemeColor)("default"));
                            const protectedChannelsRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder()
                                .setCustomId("config-select-protected-channels")
                                .setPlaceholder("Выберите защищенные каналы")
                                .setChannelTypes(discord_js_1.ChannelType.GuildText)
                                .setMinValues(0)
                                .setMaxValues(25));
                            const protectedNavRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                                .setLabel("Назад")
                                .setCustomId("config-back")
                                .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                                .setLabel("Очистить все")
                                .setCustomId("config-clear-protected-channels")
                                .setStyle(discord_js_1.ButtonStyle.Danger));
                            interaction.editReply({
                                embeds: [protectedEmbed],
                                components: [protectedChannelsRow, protectedNavRow]
                            }).catch(console.error);
                        }
                    }
                    else if (i.isRoleSelectMenu()) {
                        yield i.deferUpdate();
                        if (i.customId === "config-select-quarantine-role") {
                            const roleId = i.values[0];
                            yield jsondb_1.jsonDB.push(`/${guild.id}/quarantineRole`, roleId);
                            const role = guild.roles.cache.get(roleId);
                            i.followUp({
                                content: `✅ Роль карантина установлена: ${role ? role.name : roleId}`,
                                ephemeral: true
                            }).catch(console.error);
                            // Обновляем меню с новой ролью
                            const quarantineEmbed = new discord_js_1.EmbedBuilder()
                                .setTitle("Настройка роли карантина")
                                .setDescription("Выберите роль, которая будет выдаваться нарушителям при снятии ролей")
                                .addFields({
                                name: "Текущая роль карантина",
                                value: `<@&${roleId}>`,
                                inline: false
                            })
                                .setColor((0, functions_1.getThemeColor)("default"));
                            const quarantineRoleRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder()
                                .setCustomId("config-select-quarantine-role")
                                .setPlaceholder("Выберите роль карантина"));
                            const quarantineNavRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                                .setLabel("Назад")
                                .setCustomId("config-back")
                                .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                                .setLabel("Убрать роль")
                                .setCustomId("config-remove-quarantine-role")
                                .setStyle(discord_js_1.ButtonStyle.Danger));
                            interaction.editReply({
                                embeds: [quarantineEmbed],
                                components: [quarantineRoleRow, quarantineNavRow]
                            }).catch(console.error);
                        }
                    }
                    else if (i.isStringSelectMenu()) {
                        yield i.deferUpdate();
                        if (i.customId.startsWith("config-user-event")) {
                            const user_id = i.customId.split("-").pop();
                            if (user_id) {
                                try {
                                    const member = yield guild.members.fetch(user_id);
                                    if (member) {
                                        const guildSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}`);
                                        for (const eventKey of i.values) {
                                            if (guildSettings[eventKey].whitelist.includes(member.id)) {
                                                guildSettings[eventKey].whitelist = guildSettings[eventKey].whitelist.filter((id) => id !== member.id);
                                            }
                                            else {
                                                guildSettings[eventKey].whitelist.push(member.id);
                                            }
                                        }
                                        yield jsondb_1.jsonDB.push(`/${guild.id}`, guildSettings);
                                        i.followUp({
                                            content: "Настройки пользователя обновлены",
                                            ephemeral: true,
                                        }).catch(console.error);
                                        interaction
                                            .editReply(yield handleUserEvents(member))
                                            .catch(console.error);
                                    }
                                }
                                catch (e) { }
                            }
                        }
                        else if (i.customId === "config-select-event") {
                            const value = i.values[0];
                            if (value === "whitelist") {
                                safeEditReply(handleWhitelistUpdateReply());
                            }
                            else {
                                try {
                                    selectedEvent = yield jsondb_1.jsonDB.getData(`/${guild.id}/${value}`);
                                }
                                catch (e) {
                                    selectedEvent = null;
                                }
                                if (selectedEvent)
                                    handleEvent(selectedEvent);
                                else
                                    i.reply({
                                        content: `Событие **${value}** не найдено`,
                                        ephemeral: true,
                                    });
                            }
                        }
                        else if (i.customId === "config-event-state") {
                            const value = i.values[0];
                            if (selectedEvent) {
                                // @ts-ignore
                                selectedEvent.state = types_1.EventStates[value];
                                yield jsondb_1.jsonDB.push(`/${guild.id}/${selectedEvent.value}/state`, selectedEvent.state);
                                handleEvent(selectedEvent);
                            }
                        }
                    }
                    else if (i.isButton()) {
                        if (i.customId === "config-back") {
                            yield i.deferUpdate();
                            safeEditReply({
                                embeds: [embed],
                                components: [eventsActionRow, additionalSettingsRow],
                            });
                        }
                        else if (i.customId === "config-quarantine-role") {
                            yield i.deferUpdate();
                            // Получаем текущую роль карантина
                            let currentQuarantineRole = null;
                            try {
                                currentQuarantineRole = yield jsondb_1.jsonDB.getData(`/${guild.id}/quarantineRole`);
                            }
                            catch (e) {
                                // Роль не установлена
                            }
                            const quarantineEmbed = new discord_js_1.EmbedBuilder()
                                .setTitle("Настройка роли карантина")
                                .setDescription("Выберите роль, которая будет выдаваться нарушителям при снятии ролей")
                                .addFields({
                                name: "Текущая роль карантина",
                                value: currentQuarantineRole ? `<@&${currentQuarantineRole}>` : "Не установлена",
                                inline: false
                            })
                                .setColor((0, functions_1.getThemeColor)("default"));
                            const quarantineRoleRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder()
                                .setCustomId("config-select-quarantine-role")
                                .setPlaceholder("Выберите роль карантина"));
                            const quarantineNavRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                                .setLabel("Назад")
                                .setCustomId("config-back")
                                .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                                .setLabel("Убрать роль")
                                .setCustomId("config-remove-quarantine-role")
                                .setStyle(discord_js_1.ButtonStyle.Danger));
                            interaction.editReply({
                                embeds: [quarantineEmbed],
                                components: [quarantineRoleRow, quarantineNavRow]
                            }).catch(console.error);
                        }
                        else if (i.customId === "config-protected-channels") {
                            yield i.deferUpdate();
                            // Получаем текущие защищенные каналы
                            let currentProtectedChannels = [];
                            try {
                                currentProtectedChannels = yield jsondb_1.jsonDB.getData(`/${guild.id}/protectedChannels`);
                            }
                            catch (e) {
                                // Каналы не установлены
                            }
                            const protectedEmbed = new discord_js_1.EmbedBuilder()
                                .setTitle("Настройка защищенных каналов")
                                .setDescription("Выберите каналы, в которых будут удаляться все сообщения и применяться карантин")
                                .addFields({
                                name: "Текущие защищенные каналы",
                                value: currentProtectedChannels.length > 0
                                    ? currentProtectedChannels.map(id => `<#${id}>`).join('\n')
                                    : "Не установлены",
                                inline: false
                            })
                                .setColor((0, functions_1.getThemeColor)("default"));
                            const protectedChannelsRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder()
                                .setCustomId("config-select-protected-channels")
                                .setPlaceholder("Выберите защищенные каналы")
                                .setChannelTypes(discord_js_1.ChannelType.GuildText)
                                .setMinValues(0)
                                .setMaxValues(25));
                            const protectedNavRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                                .setLabel("Назад")
                                .setCustomId("config-back")
                                .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                                .setLabel("Очистить все")
                                .setCustomId("config-clear-protected-channels")
                                .setStyle(discord_js_1.ButtonStyle.Danger));
                            interaction.editReply({
                                embeds: [protectedEmbed],
                                components: [protectedChannelsRow, protectedNavRow]
                            }).catch(console.error);
                        }
                        else if (i.customId === "config-event-actions-limit") {
                            const rdId = (0, nanoid_1.nanoid)(8);
                            yield i.showModal((0, config_1.actionsLimitModal)(rdId));
                            const filter = (i) => i.customId.endsWith(rdId);
                            interaction
                                .awaitModalSubmit({ filter, time: 60000 })
                                .then((interaction) => __awaiter(void 0, void 0, void 0, function* () {
                                if (!selectedEvent)
                                    return;
                                const limit = +interaction.fields.getTextInputValue("limit") || 0;
                                yield jsondb_1.jsonDB.push(`/${guild.id}/${selectedEvent.value}/actions_limit`, limit);
                                yield interaction.reply({
                                    content: `Установлен лимит действий на **${limit}**`,
                                    ephemeral: true,
                                });
                                selectedEvent.actions_limit = limit;
                                handleEvent(selectedEvent);
                            }))
                                .catch(handleModalError_1.handleModalError);
                        }
                        else if (i.customId === "config-event-time-limit") {
                            const rdId = (0, nanoid_1.nanoid)(8);
                            yield i.showModal((0, config_1.timeLimitModal)(rdId));
                            const filter = (i) => i.customId.endsWith(rdId);
                            interaction
                                .awaitModalSubmit({ filter, time: 60000 })
                                .then((interaction) => __awaiter(void 0, void 0, void 0, function* () {
                                if (!selectedEvent)
                                    return;
                                const hardLimit = interaction.fields.getTextInputValue("limit");
                                const limitMs = (0, parseTimeToMs_1.parseTimeToMs)(hardLimit);
                                yield jsondb_1.jsonDB.push(`/${guild.id}/${selectedEvent.value}/time_limit`, limitMs);
                                yield interaction.reply({
                                    content: `Установлено время действия на **${(0, ms_1.default)(limitMs, { long: true })}**`,
                                    ephemeral: true,
                                });
                                selectedEvent.time_limit = limitMs;
                                handleEvent(selectedEvent);
                            }))
                                .catch(handleModalError_1.handleModalError);
                        }
                        else if (i.customId === "config-event-whitelist") {
                            const rdId = (0, nanoid_1.nanoid)(8);
                            yield i.showModal((0, config_1.whiteListModal)(rdId));
                            const filter = (i) => i.customId.endsWith(rdId);
                            interaction
                                .awaitModalSubmit({ filter, time: 60000 })
                                .then((interaction) => __awaiter(void 0, void 0, void 0, function* () {
                                if (!selectedEvent)
                                    return;
                                const user_id = interaction.fields.getTextInputValue("id");
                                const member = yield guild.members.fetch(user_id);
                                if (member) {
                                    let desc;
                                    if (selectedEvent.whitelist.includes(member.id)) {
                                        whitelist = whitelist.filter((id) => id !== member.id);
                                        selectedEvent.whitelist =
                                            selectedEvent.whitelist.filter((id) => id !== member.id);
                                        desc = `Пользователь ${member} удален из whitelist события ${selectedEvent.value}`;
                                    }
                                    else {
                                        whitelist.push(member.id);
                                        selectedEvent.whitelist.push(member.id);
                                        desc = `Пользователь ${member} добавлен в whitelist события ${selectedEvent.value}`;
                                    }
                                    whitelist = [...new Set(whitelist)];
                                    yield jsondb_1.jsonDB.push(`/${guild.id}/${selectedEvent.value}/whitelist`, selectedEvent.whitelist);
                                    yield jsondb_1.jsonDB.push(`/${guild.id}/whitelistGlobal`, whitelist);
                                    yield interaction.reply({
                                        content: desc,
                                        ephemeral: true,
                                    });
                                    handleEvent(selectedEvent);
                                }
                                else {
                                    yield interaction.reply({
                                        content: `Пользователь с id: ${user_id} не найден`,
                                        ephemeral: true,
                                    });
                                }
                            }))
                                .catch(handleModalError_1.handleModalError);
                        }
                        else if (i.customId === "whitelist-create") {
                            const rdId = (0, nanoid_1.nanoid)(8);
                            yield i.showModal((0, config_1.whiteListModal)(rdId));
                            const filter = (i) => i.customId.endsWith(rdId);
                            interaction
                                .awaitModalSubmit({ filter, time: 60000 })
                                .then((i) => __awaiter(void 0, void 0, void 0, function* () {
                                var _c;
                                const user_id = i.fields.getTextInputValue("id");
                                const member = yield guild.members.fetch(user_id);
                                if (member) {
                                    let desc;
                                    if (whitelist.includes(member.id)) {
                                        whitelist = whitelist.filter((id) => id !== member.id);
                                        desc = `Пользователь ${member} удален из whitelist`;
                                        if (selectedEvent &&
                                            selectedEvent.whitelist.includes(member.id)) {
                                            selectedEvent.whitelist =
                                                selectedEvent.whitelist.filter((id) => id !== member.id);
                                        }
                                        const guildSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}`);
                                        for (const key of Object.keys(guildSettings)) {
                                            if ((_c = guildSettings[key]) === null || _c === void 0 ? void 0 : _c.whitelist) {
                                                guildSettings[key].whitelist =
                                                    guildSettings[key].whitelist.filter((id) => id !==
                                                        member.id);
                                            }
                                        }
                                        yield jsondb_1.jsonDB.push(`/${guild.id}`, guildSettings);
                                    }
                                    else {
                                        whitelist.push(member.id);
                                        desc = `Пользователь ${member} добавлен в whitelist`;
                                    }
                                    whitelist = [...new Set(whitelist)];
                                    yield jsondb_1.jsonDB.push(`/${guild.id}/whitelistGlobal`, whitelist);
                                    yield i.reply({
                                        content: desc,
                                        ephemeral: true,
                                    });
                                    interaction
                                        .editReply(handleWhitelistUpdateReply())
                                        .catch(console.error);
                                }
                                else {
                                    yield i.reply({
                                        content: `Пользователь с id: ${user_id} не найден`,
                                        ephemeral: true,
                                    });
                                }
                            }))
                                .catch(handleModalError_1.handleModalError);
                        }
                        else if (i.customId === "list-left") {
                            page--;
                            i.deferUpdate().catch(console.error);
                            interaction
                                .editReply(handleWhitelistUpdateReply())
                                .catch(console.error);
                        }
                        else if (i.customId === "list-right") {
                            page++;
                            i.deferUpdate().catch(console.error);
                            interaction
                                .editReply(handleWhitelistUpdateReply())
                                .catch(console.error);
                        }
                        else if (i.customId.startsWith("whitelist-user")) {
                            yield i.deferUpdate();
                            const user_id = i.customId.split("-").pop();
                            if (user_id) {
                                const member = yield guild.members.fetch(user_id);
                                if (member) {
                                    interaction
                                        .editReply(yield handleUserEvents(member))
                                        .catch(console.error);
                                }
                                else {
                                    yield i.reply({
                                        content: `Пользователь с id: ${user_id} не найден`,
                                        ephemeral: true,
                                    });
                                }
                            }
                        }
                        else if (i.customId.startsWith("user-delete")) {
                            const user_id = i.customId.split("-").pop();
                            whitelist = whitelist.filter((id) => id !== user_id);
                            whitelist = [...new Set(whitelist)];
                            yield jsondb_1.jsonDB.push(`/${guild.id}/whitelistGlobal`, whitelist);
                            if (selectedEvent &&
                                user_id &&
                                selectedEvent.whitelist.includes(user_id)) {
                                selectedEvent.whitelist =
                                    selectedEvent.whitelist.filter((id) => id !== user_id);
                            }
                            const guildSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}`);
                            for (const key of Object.keys(guildSettings)) {
                                if ((_a = guildSettings[key]) === null || _a === void 0 ? void 0 : _a.whitelist) {
                                    guildSettings[key].whitelist =
                                        guildSettings[key].whitelist.filter((id) => id !== user_id);
                                }
                            }
                            yield jsondb_1.jsonDB.push(`/${guild.id}`, guildSettings);
                            i.reply({
                                content: `Пользователь <@${user_id}> удален из whitelist`,
                                ephemeral: true,
                            }).catch(console.error);
                            interaction
                                .editReply(handleWhitelistUpdateReply())
                                .catch(console.error);
                        }
                        else if (i.customId === "config-remove-quarantine-role") {
                            yield i.deferUpdate();
                            // Удаляем роль карантина
                            yield jsondb_1.jsonDB.push(`/${guild.id}/quarantineRole`, null);
                            i.followUp({
                                content: `✅ Роль карантина удалена`,
                                ephemeral: true
                            }).catch(console.error);
                            // Обновляем меню
                            const quarantineEmbed = new discord_js_1.EmbedBuilder()
                                .setTitle("Настройка роли карантина")
                                .setDescription("Выберите роль, которая будет выдаваться нарушителям при снятии ролей")
                                .addFields({
                                name: "Текущая роль карантина",
                                value: "Не установлена",
                                inline: false
                            })
                                .setColor((0, functions_1.getThemeColor)("default"));
                            const quarantineRoleRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder()
                                .setCustomId("config-select-quarantine-role")
                                .setPlaceholder("Выберите роль карантина"));
                            const quarantineNavRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                                .setLabel("Назад")
                                .setCustomId("config-back")
                                .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                                .setLabel("Убрать роль")
                                .setCustomId("config-remove-quarantine-role")
                                .setStyle(discord_js_1.ButtonStyle.Danger)
                                .setDisabled(true));
                            interaction.editReply({
                                embeds: [quarantineEmbed],
                                components: [quarantineRoleRow, quarantineNavRow]
                            }).catch(console.error);
                        }
                        else if (i.customId === "config-clear-protected-channels") {
                            yield i.deferUpdate();
                            // Очищаем защищенные каналы
                            yield jsondb_1.jsonDB.push(`/${guild.id}/protectedChannels`, []);
                            i.followUp({
                                content: `✅ Все защищенные каналы удалены`,
                                ephemeral: true
                            }).catch(console.error);
                            // Обновляем меню
                            const protectedEmbed = new discord_js_1.EmbedBuilder()
                                .setTitle("Настройка защищенных каналов")
                                .setDescription("Выберите каналы, в которых будут удаляться все сообщения и применяться карантин")
                                .addFields({
                                name: "Текущие защищенные каналы",
                                value: "Не установлены",
                                inline: false
                            })
                                .setColor((0, functions_1.getThemeColor)("default"));
                            const protectedChannelsRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder()
                                .setCustomId("config-select-protected-channels")
                                .setPlaceholder("Выберите защищенные каналы")
                                .setChannelTypes(discord_js_1.ChannelType.GuildText)
                                .setMinValues(0)
                                .setMaxValues(25));
                            const protectedNavRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                                .setLabel("Назад")
                                .setCustomId("config-back")
                                .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
                                .setLabel("Очистить все")
                                .setCustomId("config-clear-protected-channels")
                                .setStyle(discord_js_1.ButtonStyle.Danger)
                                .setDisabled(true));
                            interaction.editReply({
                                embeds: [protectedEmbed],
                                components: [protectedChannelsRow, protectedNavRow]
                            }).catch(console.error);
                        }
                        else if (i.customId.startsWith("user-all")) {
                            const user_id = i.customId.split("-").pop();
                            if (selectedEvent &&
                                user_id &&
                                !selectedEvent.whitelist.includes(user_id)) {
                                selectedEvent.whitelist.push(user_id);
                            }
                            const guildSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}`);
                            for (const key of Object.keys(guildSettings)) {
                                if ((_b = guildSettings[key]) === null || _b === void 0 ? void 0 : _b.whitelist) {
                                    guildSettings[key].whitelist.push(user_id);
                                    guildSettings[key].whitelist = [
                                        ...new Set(guildSettings[key].whitelist),
                                    ];
                                }
                            }
                            yield jsondb_1.jsonDB.push(`/${guild.id}`, guildSettings);
                            i.reply({
                                content: `Вы разрешили <@${user_id}> все события`,
                                ephemeral: true,
                            }).catch(console.error);
                            interaction
                                .editReply(handleWhitelistUpdateReply())
                                .catch(console.error);
                        }
                    }
                }));
                collector.on("end", (ct, reason) => {
                    if (reason === "time") {
                        interaction.deleteReply().catch(console.error);
                    }
                });
            })
                .catch(console.error);
        }
        catch (error) {
            console.error(error);
        }
    }),
};
exports.default = command;
