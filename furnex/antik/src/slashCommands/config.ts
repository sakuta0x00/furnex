import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelSelectMenuBuilder,
    ChannelType,
    EmbedBuilder,
    Events,
    GuildMember,
    Interaction,
    ModalSubmitInteraction,
    RoleSelectMenuBuilder,
    SlashCommandBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
} from "discord.js";
import {
    CustomEvents,
    EventSettingsI,
    EventStates,
    SlashCommand,
} from "../types";
import { getThemeColor } from "../functions";
import { jsonDB } from "../jsondb";
import ms from "ms";
import {
    actionsLimitModal,
    timeLimitModal,
    whiteListModal,
} from "../utils/modals/config";
import { handleModalError } from "../utils/modals/handleModalError";
import { parseTimeToMs } from "../utils/time/parseTimeToMs";
import { nanoid } from "nanoid";

export const eventsList = [
    { name: "Разбан", value: Events.GuildBanRemove },
    { name: "Выдача бана", value: Events.GuildBanAdd },
    { name: "Выдача таймаута", value: CustomEvents.TimeoutAdd },
    { name: "Снятие таймаута", value: CustomEvents.TimeoutRemove },
    {
        name: "Изменение ролей пользователя",
        value: CustomEvents.MemberRolesUpdate,
    },
    {
        name: "Изменение никнейма пользователя",
        value: CustomEvents.MemberNicknameUpdate,
    },
    { name: "Выдача админки", value: CustomEvents.MemberAdminRoleAdd },
    { name: "Создание роли", value: Events.GuildRoleCreate },
    { name: "Изменение роли", value: Events.GuildRoleUpdate },
    { name: "Удаление роли", value: Events.GuildRoleDelete },
    { name: "Создание канала", value: Events.ChannelCreate },
    { name: "Обновление канала", value: Events.ChannelUpdate },
    { name: "Удаление канала", value: Events.ChannelDelete },
    { name: "Удаление эмодзи", value: Events.GuildEmojiDelete },
    { name: "Удаление пользователя", value: Events.GuildMemberRemove },
    { name: "Добавление бота", value: CustomEvents.BotAdd },
    { name: "Использование вебхука", value: CustomEvents.UseWebhook },
    { name: "Использование everyone", value: CustomEvents.MentionEveryone },
    {
        name: "Изменение названия/ссылки сервера",
        value: CustomEvents.GuildUpdate,
    },
    // DON'T CHANGE ORDER (logs.ts)
    { name: "Whitelist", value: "whitelist" },
];

const command: SlashCommand = {
    command: new SlashCommandBuilder()
        .setName("config")
        .setDescription("Настройки антикраш системы"),
    cooldown: 3,
    execute: async (interaction) => {
        try {
            const guild = interaction.guild;
            if (!guild) return;

            const whitelistCommand = await jsonDB.getData(
                `/${guild.id}/config-whitelist`
            );
            const owner = await process.env.OWNER_ID;
            if (
                owner &&
                !owner.includes(interaction.user.id) &&
                !whitelistCommand.includes(interaction.user.id) &&
                interaction.user.id !== interaction.guild.ownerId
            ) {
                return interaction
                    .reply({
                        embeds: [
                            new EmbedBuilder()
                                .setDescription(
                                    `У вас нет доступа к этой команде`
                                )
                                .setColor(getThemeColor("default")),
                        ],
                        ephemeral: true,
                    })
                    .catch(console.error);
            }

            const embed = new EmbedBuilder()
                .setTitle("Выберите пункт, который хотите настроить")
                .setColor(getThemeColor("default"));

            const eventsActionRow =
                new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId("config-select-event")
                        .setPlaceholder("Выберите нужное событие")
                        .addOptions(
                            ...eventsList.map((event) =>
                                new StringSelectMenuOptionBuilder()
                                    .setLabel(event.name)
                                    .setValue(event.value)
                            )
                        )
                );

            // Кнопки для дополнительных настроек
            const additionalSettingsRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                new ButtonBuilder()
                    .setLabel("🔒 Роль карантина")
                    .setCustomId("config-quarantine-role")
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji("🔒"),
                new ButtonBuilder()
                    .setLabel("🛡️ Защищенные каналы")
                    .setCustomId("config-protected-channels")
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji("🛡️")
            );

            let whitelist: string[] = await jsonDB.getData(
                `/${guild.id}/whitelistGlobal`
            );
            whitelist = [...new Set(whitelist)];
            let page = 0;
            let limit = 5;

            const whitelistNavigationRow =
                new ActionRowBuilder<ButtonBuilder>().addComponents(
                    new ButtonBuilder()
                        .setEmoji("⬅")
                        .setCustomId("list-left")
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setEmoji("➡")
                        .setCustomId("list-right")
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setLabel("Назад")
                        .setCustomId("config-back")
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setLabel("Добавить / Убрать")
                        .setCustomId("whitelist-create")
                        .setStyle(ButtonStyle.Success)
                );

            const whitelistEmbed = new EmbedBuilder()
                .setTitle("Список игнорируемых пользователей")
                .setColor(getThemeColor("default"));

            const handleWhitelistUpdateReply = () => {
                whitelist = [...new Set(whitelist)];
                const count = whitelist.length;
                const pages = Math.ceil(count / limit);

                whitelistNavigationRow.components.forEach((c) =>
                    c.setDisabled(false)
                );
                if (page >= pages - 1) {
                    page = pages - 1;
                    whitelistNavigationRow.components[1].setDisabled(true);
                }
                if (page <= 0) {
                    page = 0;
                    whitelistNavigationRow.components[0].setDisabled(true);
                }
                const startIdx = page * limit;
                const slicedWhitelist = whitelist.slice(
                    startIdx,
                    startIdx + limit
                );

                const selectUserRow = new ActionRowBuilder<ButtonBuilder>();

                whitelistEmbed
                    .setDescription(
                        slicedWhitelist
                            .map((id: string, idx: number) => {
                                selectUserRow.addComponents(
                                    new ButtonBuilder()
                                        .setLabel(`${startIdx + idx + 1}`)
                                        .setCustomId(`whitelist-user-${id}`)
                                        .setStyle(ButtonStyle.Secondary)
                                );
                                return `**${startIdx + idx + 1}.** <@${id}>`;
                            })
                            .join("\n") || "Пусто"
                    )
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
            const safeEditReply = async (content: any) => {
                try {
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply(content);
                    } else {
                        await interaction.editReply(content);
                    }
                } catch (error: any) {
                    if (error.code === 10062) {
                        console.log('Interaction expired, ignoring update');
                    } else {
                        console.error('Error updating interaction:', error);
                    }
                }
            };

            const handleEvent = (event: EventSettingsI) => {
                const embed = new EmbedBuilder()
                    .setTitle(`Настройка события — ${event.name}`)
                    .setColor(getThemeColor("default"));

                if (event.value !== CustomEvents.UseWebhook) {
                    embed.addFields({
                        name: "Состояние",
                        value: event.state,
                        inline: true,
                    });
                }

                embed.addFields(
                    {
                        name: "Лимит действий",
                        value: event.actions_limit.toString(),
                        inline: true,
                    },
                    {
                        name: "Время действия",
                        value: ms(event.time_limit, { long: true }),
                        inline: true,
                    }
                );

                if (event.value !== CustomEvents.UseWebhook) {
                    embed.addFields({
                        name: "Whitelist",
                        value:
                            event.whitelist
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

                const selectRowState =
                    new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
                        new StringSelectMenuBuilder()
                            .setCustomId("config-event-state")
                            .setPlaceholder("Выберите режим события")
                            .addOptions(
                                ...Object.entries(EventStates).map(
                                    ([value, name]) =>
                                        new StringSelectMenuOptionBuilder()
                                            .setLabel(name)
                                            .setValue(value)
                                )
                            )
                    );

                const selectLogsRow =
                    new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
                        new ChannelSelectMenuBuilder()
                            .setCustomId("config-event-logs")
                            .setPlaceholder("Выберите новый канал для логов")
                            .setChannelTypes(ChannelType.GuildText)
                    );

                const configureRow =
                    new ActionRowBuilder<ButtonBuilder>().addComponents(
                        new ButtonBuilder()
                            .setLabel("Лимит действий")
                            .setCustomId("config-event-actions-limit")
                            .setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder()
                            .setLabel("Время действия")
                            .setCustomId("config-event-time-limit")
                            .setStyle(ButtonStyle.Secondary)
                    );

                if (event.value !== CustomEvents.UseWebhook) {
                    configureRow.addComponents(
                        new ButtonBuilder()
                            .setLabel("Whitelist")
                            .setCustomId("config-event-whitelist")
                            .setStyle(ButtonStyle.Secondary)
                    );
                }

                const navRow =
                    new ActionRowBuilder<ButtonBuilder>().addComponents(
                        new ButtonBuilder()
                            .setLabel("Назад")
                            .setCustomId("config-back")
                            .setStyle(ButtonStyle.Primary)
                    );

                const components = [];
                if (event.value !== CustomEvents.UseWebhook)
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

            const handleUserEvents = async (member: GuildMember) => {
                const guildSettings = await jsonDB.getData(`/${guild.id}`);

                const userEmbed = new EmbedBuilder()
                    .setTitle("Настройка исключений")
                    .setDescription(
                        `Выберите пункт, который хотите настроить \n для пользователя ${member}`
                    )
                    .setColor(getThemeColor("default"));

                const userEventsActionRow =
                    new ActionRowBuilder<StringSelectMenuBuilder>();

                let count = 0;

                const stringUserEventSelect = new StringSelectMenuBuilder()
                    .setCustomId(`config-user-event-${member.id}`)
                    .setPlaceholder("Выберите события")
                    .setMinValues(1);

                for (const key of Object.keys(guildSettings)) {
                    if (guildSettings[key].whitelist) {
                        count++;
                        const event = guildSettings[key];
                        stringUserEventSelect.addOptions(
                            new StringSelectMenuOptionBuilder()
                                .setEmoji(
                                    event.whitelist.includes(member.id)
                                        ? "✅"
                                        : "❌"
                                )
                                .setLabel(event.name)
                                .setValue(event.value)
                        );
                    }
                }
                stringUserEventSelect.setMaxValues(count);
                userEventsActionRow.addComponents(stringUserEventSelect);

                const navRow =
                    new ActionRowBuilder<ButtonBuilder>().addComponents(
                        new ButtonBuilder()
                            .setLabel("Назад")
                            .setCustomId("config-back")
                            .setStyle(ButtonStyle.Primary),
                        new ButtonBuilder()
                            .setLabel("Разрешить все")
                            .setCustomId(`user-all-${member.id}`)
                            .setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder()
                            .setLabel("Удалить")
                            .setCustomId(`user-delete-${member.id}`)
                            .setStyle(ButtonStyle.Secondary)
                    );

                return {
                    embeds: [userEmbed],
                    components: [userEventsActionRow, navRow],
                };
            };

            let selectedEvent: EventSettingsI | null;

            interaction
                .reply({
                    embeds: [embed],
                    components: [eventsActionRow, additionalSettingsRow],
                    ephemeral: true,
                })
                .then((m) => {
                    const filter = (i: Interaction) =>
                        i.user.id === interaction.user.id;
                    const collector = m.createMessageComponentCollector({
                        filter,
                        time: 600_000,
                    });

                    collector.on("collect", async (i) => {
                        if (i.isChannelSelectMenu()) {
                            await i.deferUpdate();
                            if (i.customId === "config-event-logs") {
                                const value = i.values[0];
                                if (selectedEvent) {
                                    selectedEvent.logs = value;
                                    await jsonDB.push(
                                        `/${guild.id}/${selectedEvent.value}/logs`,
                                        selectedEvent.logs
                                    );
                                    handleEvent(selectedEvent);
                                }
                            } else if (i.customId === "config-select-protected-channels") {
                                const channelIds = i.values;
                                await jsonDB.push(`/${guild.id}/protectedChannels`, channelIds);
                                
                                i.followUp({
                                    content: `✅ Защищенные каналы обновлены: ${channelIds.length > 0 ? channelIds.map(id => `<#${id}>`).join(', ') : 'Список очищен'}`,
                                    ephemeral: true
                                }).catch(console.error);

                                // Обновляем меню с новыми каналами
                                const protectedEmbed = new EmbedBuilder()
                                    .setTitle("Настройка защищенных каналов")
                                    .setDescription("Выберите каналы, в которых будут удаляться все сообщения и применяться карантин")
                                    .addFields({
                                        name: "Текущие защищенные каналы",
                                        value: channelIds.length > 0 
                                            ? channelIds.map(id => `<#${id}>`).join('\n')
                                            : "Не установлены",
                                        inline: false
                                    })
                                    .setColor(getThemeColor("default"));

                                const protectedChannelsRow = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
                                    new ChannelSelectMenuBuilder()
                                        .setCustomId("config-select-protected-channels")
                                        .setPlaceholder("Выберите защищенные каналы")
                                        .setChannelTypes(ChannelType.GuildText)
                                        .setMinValues(0)
                                        .setMaxValues(25)
                                );

                                const protectedNavRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                                    new ButtonBuilder()
                                        .setLabel("Назад")
                                        .setCustomId("config-back")
                                        .setStyle(ButtonStyle.Primary),
                                    new ButtonBuilder()
                                        .setLabel("Очистить все")
                                        .setCustomId("config-clear-protected-channels")
                                        .setStyle(ButtonStyle.Danger)
                                );

                                interaction.editReply({
                                    embeds: [protectedEmbed],
                                    components: [protectedChannelsRow, protectedNavRow]
                                }).catch(console.error);
                            }
                        } else if (i.isRoleSelectMenu()) {
                            await i.deferUpdate();
                            if (i.customId === "config-select-quarantine-role") {
                                const roleId = i.values[0];
                                await jsonDB.push(`/${guild.id}/quarantineRole`, roleId);
                                
                                const role = guild.roles.cache.get(roleId);
                                i.followUp({
                                    content: `✅ Роль карантина установлена: ${role ? role.name : roleId}`,
                                    ephemeral: true
                                }).catch(console.error);

                                // Обновляем меню с новой ролью
                                const quarantineEmbed = new EmbedBuilder()
                                    .setTitle("Настройка роли карантина")
                                    .setDescription("Выберите роль, которая будет выдаваться нарушителям при снятии ролей")
                                    .addFields({
                                        name: "Текущая роль карантина",
                                        value: `<@&${roleId}>`,
                                        inline: false
                                    })
                                    .setColor(getThemeColor("default"));

                                const quarantineRoleRow = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
                                    new RoleSelectMenuBuilder()
                                        .setCustomId("config-select-quarantine-role")
                                        .setPlaceholder("Выберите роль карантина")
                                );

                                const quarantineNavRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                                    new ButtonBuilder()
                                        .setLabel("Назад")
                                        .setCustomId("config-back")
                                        .setStyle(ButtonStyle.Primary),
                                    new ButtonBuilder()
                                        .setLabel("Убрать роль")
                                        .setCustomId("config-remove-quarantine-role")
                                        .setStyle(ButtonStyle.Danger)
                                );

                                interaction.editReply({
                                    embeds: [quarantineEmbed],
                                    components: [quarantineRoleRow, quarantineNavRow]
                                }).catch(console.error);
                            }
                        } else if (i.isStringSelectMenu()) {
                            await i.deferUpdate();
                            if (i.customId.startsWith("config-user-event")) {
                                const user_id = i.customId.split("-").pop();
                                if (user_id) {
                                    try {
                                        const member =
                                            await guild.members.fetch(user_id);
                                        if (member) {
                                            const guildSettings =
                                                await jsonDB.getData(
                                                    `/${guild.id}`
                                                );
                                            for (const eventKey of i.values) {
                                                if (
                                                    guildSettings[
                                                        eventKey
                                                    ].whitelist.includes(
                                                        member.id
                                                    )
                                                ) {
                                                    guildSettings[
                                                        eventKey
                                                    ].whitelist = guildSettings[
                                                        eventKey
                                                    ].whitelist.filter(
                                                        (id: string) =>
                                                            id !== member.id
                                                    );
                                                } else {
                                                    guildSettings[
                                                        eventKey
                                                    ].whitelist.push(member.id);
                                                }
                                            }
                                            await jsonDB.push(
                                                `/${guild.id}`,
                                                guildSettings
                                            );
                                            i.followUp({
                                                content:
                                                    "Настройки пользователя обновлены",
                                                ephemeral: true,
                                            }).catch(console.error);
                                            interaction
                                                .editReply(
                                                    await handleUserEvents(
                                                        member
                                                    )
                                                )
                                                .catch(console.error);
                                        }
                                    } catch (e) {}
                                }
                            } else if (i.customId === "config-select-event") {
                                const value = i.values[0];
                                if (value === "whitelist") {
                                    safeEditReply(handleWhitelistUpdateReply());
                                } else {
                                    try {
                                        selectedEvent = await jsonDB.getData(
                                            `/${guild.id}/${value}`
                                        );
                                    } catch (e) {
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
                            } else if (i.customId === "config-event-state") {
                                const value = i.values[0];
                                if (selectedEvent) {
                                    // @ts-ignore
                                    selectedEvent.state = EventStates[value];
                                    await jsonDB.push(
                                        `/${guild.id}/${selectedEvent.value}/state`,
                                        selectedEvent.state
                                    );
                                    handleEvent(selectedEvent);
                                }
                            }
                        } else if (i.isButton()) {
                            if (i.customId === "config-back") {
                                await i.deferUpdate();
                                safeEditReply({
                                    embeds: [embed],
                                    components: [eventsActionRow, additionalSettingsRow],
                                });
                            } else if (i.customId === "config-quarantine-role") {
                                await i.deferUpdate();
                                
                                // Получаем текущую роль карантина
                                let currentQuarantineRole: string | null = null;
                                try {
                                    currentQuarantineRole = await jsonDB.getData(`/${guild.id}/quarantineRole`);
                                } catch (e) {
                                    // Роль не установлена
                                }

                                const quarantineEmbed = new EmbedBuilder()
                                    .setTitle("Настройка роли карантина")
                                    .setDescription("Выберите роль, которая будет выдаваться нарушителям при снятии ролей")
                                    .addFields({
                                        name: "Текущая роль карантина",
                                        value: currentQuarantineRole ? `<@&${currentQuarantineRole}>` : "Не установлена",
                                        inline: false
                                    })
                                    .setColor(getThemeColor("default"));

                                const quarantineRoleRow = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
                                    new RoleSelectMenuBuilder()
                                        .setCustomId("config-select-quarantine-role")
                                        .setPlaceholder("Выберите роль карантина")
                                );

                                const quarantineNavRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                                    new ButtonBuilder()
                                        .setLabel("Назад")
                                        .setCustomId("config-back")
                                        .setStyle(ButtonStyle.Primary),
                                    new ButtonBuilder()
                                        .setLabel("Убрать роль")
                                        .setCustomId("config-remove-quarantine-role")
                                        .setStyle(ButtonStyle.Danger)
                                );

                                interaction.editReply({
                                    embeds: [quarantineEmbed],
                                    components: [quarantineRoleRow, quarantineNavRow]
                                }).catch(console.error);
                            } else if (i.customId === "config-protected-channels") {
                                await i.deferUpdate();
                                
                                // Получаем текущие защищенные каналы
                                let currentProtectedChannels: string[] = [];
                                try {
                                    currentProtectedChannels = await jsonDB.getData(`/${guild.id}/protectedChannels`);
                                } catch (e) {
                                    // Каналы не установлены
                                }

                                const protectedEmbed = new EmbedBuilder()
                                    .setTitle("Настройка защищенных каналов")
                                    .setDescription("Выберите каналы, в которых будут удаляться все сообщения и применяться карантин")
                                    .addFields({
                                        name: "Текущие защищенные каналы",
                                        value: currentProtectedChannels.length > 0 
                                            ? currentProtectedChannels.map(id => `<#${id}>`).join('\n')
                                            : "Не установлены",
                                        inline: false
                                    })
                                    .setColor(getThemeColor("default"));

                                const protectedChannelsRow = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
                                    new ChannelSelectMenuBuilder()
                                        .setCustomId("config-select-protected-channels")
                                        .setPlaceholder("Выберите защищенные каналы")
                                        .setChannelTypes(ChannelType.GuildText)
                                        .setMinValues(0)
                                        .setMaxValues(25)
                                );

                                const protectedNavRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                                    new ButtonBuilder()
                                        .setLabel("Назад")
                                        .setCustomId("config-back")
                                        .setStyle(ButtonStyle.Primary),
                                    new ButtonBuilder()
                                        .setLabel("Очистить все")
                                        .setCustomId("config-clear-protected-channels")
                                        .setStyle(ButtonStyle.Danger)
                                );

                                interaction.editReply({
                                    embeds: [protectedEmbed],
                                    components: [protectedChannelsRow, protectedNavRow]
                                }).catch(console.error);
                            } else if (
                                i.customId === "config-event-actions-limit"
                            ) {
                                const rdId = nanoid(8);
                                await i.showModal(actionsLimitModal(rdId));
                                const filter = (i: ModalSubmitInteraction) =>
                                    i.customId.endsWith(rdId);
                                interaction
                                    .awaitModalSubmit({ filter, time: 60_000 })
                                    .then(async (interaction) => {
                                        if (!selectedEvent) return;
                                        const limit =
                                            +interaction.fields.getTextInputValue(
                                                "limit"
                                            ) || 0;
                                        await jsonDB.push(
                                            `/${guild.id}/${selectedEvent.value}/actions_limit`,
                                            limit
                                        );
                                        await interaction.reply({
                                            content: `Установлен лимит действий на **${limit}**`,
                                            ephemeral: true,
                                        });
                                        selectedEvent.actions_limit = limit;
                                        handleEvent(selectedEvent);
                                    })
                                    .catch(handleModalError);
                            } else if (
                                i.customId === "config-event-time-limit"
                            ) {
                                const rdId = nanoid(8);
                                await i.showModal(timeLimitModal(rdId));
                                const filter = (i: ModalSubmitInteraction) =>
                                    i.customId.endsWith(rdId);
                                interaction
                                    .awaitModalSubmit({ filter, time: 60_000 })
                                    .then(async (interaction) => {
                                        if (!selectedEvent) return;
                                        const hardLimit =
                                            interaction.fields.getTextInputValue(
                                                "limit"
                                            );
                                        const limitMs =
                                            parseTimeToMs(hardLimit);
                                        await jsonDB.push(
                                            `/${guild.id}/${selectedEvent.value}/time_limit`,
                                            limitMs
                                        );
                                        await interaction.reply({
                                            content: `Установлено время действия на **${ms(
                                                limitMs,
                                                { long: true }
                                            )}**`,
                                            ephemeral: true,
                                        });
                                        selectedEvent.time_limit = limitMs;
                                        handleEvent(selectedEvent);
                                    })
                                    .catch(handleModalError);
                            } else if (
                                i.customId === "config-event-whitelist"
                            ) {
                                const rdId = nanoid(8);
                                await i.showModal(whiteListModal(rdId));
                                const filter = (i: ModalSubmitInteraction) =>
                                    i.customId.endsWith(rdId);
                                interaction
                                    .awaitModalSubmit({ filter, time: 60_000 })
                                    .then(async (interaction) => {
                                        if (!selectedEvent) return;
                                        const user_id =
                                            interaction.fields.getTextInputValue(
                                                "id"
                                            );
                                        const member =
                                            await guild.members.fetch(user_id);
                                        if (member) {
                                            let desc;
                                            if (
                                                selectedEvent.whitelist.includes(
                                                    member.id
                                                )
                                            ) {
                                                whitelist = whitelist.filter(
                                                    (id) => id !== member.id
                                                );
                                                selectedEvent.whitelist =
                                                    selectedEvent.whitelist.filter(
                                                        (id) => id !== member.id
                                                    );
                                                desc = `Пользователь ${member} удален из whitelist события ${selectedEvent.value}`;
                                            } else {
                                                whitelist.push(member.id);
                                                selectedEvent.whitelist.push(
                                                    member.id
                                                );
                                                desc = `Пользователь ${member} добавлен в whitelist события ${selectedEvent.value}`;
                                            }
                                            whitelist = [...new Set(whitelist)];
                                            await jsonDB.push(
                                                `/${guild.id}/${selectedEvent.value}/whitelist`,
                                                selectedEvent.whitelist
                                            );
                                            await jsonDB.push(
                                                `/${guild.id}/whitelistGlobal`,
                                                whitelist
                                            );
                                            await interaction.reply({
                                                content: desc,
                                                ephemeral: true,
                                            });
                                            handleEvent(selectedEvent);
                                        } else {
                                            await interaction.reply({
                                                content: `Пользователь с id: ${user_id} не найден`,
                                                ephemeral: true,
                                            });
                                        }
                                    })
                                    .catch(handleModalError);
                            } else if (i.customId === "whitelist-create") {
                                const rdId = nanoid(8);
                                await i.showModal(whiteListModal(rdId));
                                const filter = (i: ModalSubmitInteraction) =>
                                    i.customId.endsWith(rdId);
                                interaction
                                    .awaitModalSubmit({ filter, time: 60_000 })
                                    .then(async (i) => {
                                        const user_id =
                                            i.fields.getTextInputValue("id");
                                        const member =
                                            await guild.members.fetch(user_id);
                                        if (member) {
                                            let desc;
                                            if (whitelist.includes(member.id)) {
                                                whitelist = whitelist.filter(
                                                    (id) => id !== member.id
                                                );
                                                desc = `Пользователь ${member} удален из whitelist`;
                                                if (
                                                    selectedEvent &&
                                                    selectedEvent.whitelist.includes(
                                                        member.id
                                                    )
                                                ) {
                                                    selectedEvent.whitelist =
                                                        selectedEvent.whitelist.filter(
                                                            (id) =>
                                                                id !== member.id
                                                        );
                                                }
                                                const guildSettings =
                                                    await jsonDB.getData(
                                                        `/${guild.id}`
                                                    );
                                                for (const key of Object.keys(
                                                    guildSettings
                                                )) {
                                                    if (
                                                        guildSettings[key]
                                                            ?.whitelist
                                                    ) {
                                                        guildSettings[
                                                            key
                                                        ].whitelist =
                                                            guildSettings[
                                                                key
                                                            ].whitelist.filter(
                                                                (id: string) =>
                                                                    id !==
                                                                    member.id
                                                            );
                                                    }
                                                }
                                                await jsonDB.push(
                                                    `/${guild.id}`,
                                                    guildSettings
                                                );
                                            } else {
                                                whitelist.push(member.id);
                                                desc = `Пользователь ${member} добавлен в whitelist`;
                                            }
                                            whitelist = [...new Set(whitelist)];
                                            await jsonDB.push(
                                                `/${guild.id}/whitelistGlobal`,
                                                whitelist
                                            );
                                            await i.reply({
                                                content: desc,
                                                ephemeral: true,
                                            });
                                            interaction
                                                .editReply(
                                                    handleWhitelistUpdateReply()
                                                )
                                                .catch(console.error);
                                        } else {
                                            await i.reply({
                                                content: `Пользователь с id: ${user_id} не найден`,
                                                ephemeral: true,
                                            });
                                        }
                                    })
                                    .catch(handleModalError);
                            } else if (i.customId === "list-left") {
                                page--;
                                i.deferUpdate().catch(console.error);
                                interaction
                                    .editReply(handleWhitelistUpdateReply())
                                    .catch(console.error);
                            } else if (i.customId === "list-right") {
                                page++;
                                i.deferUpdate().catch(console.error);
                                interaction
                                    .editReply(handleWhitelistUpdateReply())
                                    .catch(console.error);
                            } else if (
                                i.customId.startsWith("whitelist-user")
                            ) {
                                await i.deferUpdate();
                                const user_id = i.customId.split("-").pop();
                                if (user_id) {
                                    const member = await guild.members.fetch(
                                        user_id
                                    );
                                    if (member) {
                                        interaction
                                            .editReply(
                                                await handleUserEvents(member)
                                            )
                                            .catch(console.error);
                                    } else {
                                        await i.reply({
                                            content: `Пользователь с id: ${user_id} не найден`,
                                            ephemeral: true,
                                        });
                                    }
                                }
                            } else if (i.customId.startsWith("user-delete")) {
                                const user_id = i.customId.split("-").pop();
                                whitelist = whitelist.filter(
                                    (id) => id !== user_id
                                );
                                whitelist = [...new Set(whitelist)];
                                await jsonDB.push(
                                    `/${guild.id}/whitelistGlobal`,
                                    whitelist
                                );
                                if (
                                    selectedEvent &&
                                    user_id &&
                                    selectedEvent.whitelist.includes(user_id)
                                ) {
                                    selectedEvent.whitelist =
                                        selectedEvent.whitelist.filter(
                                            (id) => id !== user_id
                                        );
                                }
                                const guildSettings = await jsonDB.getData(
                                    `/${guild.id}`
                                );
                                for (const key of Object.keys(guildSettings)) {
                                    if (guildSettings[key]?.whitelist) {
                                        guildSettings[key].whitelist =
                                            guildSettings[key].whitelist.filter(
                                                (id: string) => id !== user_id
                                            );
                                    }
                                }
                                await jsonDB.push(
                                    `/${guild.id}`,
                                    guildSettings
                                );
                                i.reply({
                                    content: `Пользователь <@${user_id}> удален из whitelist`,
                                    ephemeral: true,
                                }).catch(console.error);
                                interaction
                                    .editReply(handleWhitelistUpdateReply())
                                    .catch(console.error);
                            } else if (i.customId === "config-remove-quarantine-role") {
                                await i.deferUpdate();
                                
                                // Удаляем роль карантина
                                await jsonDB.push(`/${guild.id}/quarantineRole`, null);
                                
                                i.followUp({
                                    content: `✅ Роль карантина удалена`,
                                    ephemeral: true
                                }).catch(console.error);

                                // Обновляем меню
                                const quarantineEmbed = new EmbedBuilder()
                                    .setTitle("Настройка роли карантина")
                                    .setDescription("Выберите роль, которая будет выдаваться нарушителям при снятии ролей")
                                    .addFields({
                                        name: "Текущая роль карантина",
                                        value: "Не установлена",
                                        inline: false
                                    })
                                    .setColor(getThemeColor("default"));

                                const quarantineRoleRow = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
                                    new RoleSelectMenuBuilder()
                                        .setCustomId("config-select-quarantine-role")
                                        .setPlaceholder("Выберите роль карантина")
                                );

                                const quarantineNavRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                                    new ButtonBuilder()
                                        .setLabel("Назад")
                                        .setCustomId("config-back")
                                        .setStyle(ButtonStyle.Primary),
                                    new ButtonBuilder()
                                        .setLabel("Убрать роль")
                                        .setCustomId("config-remove-quarantine-role")
                                        .setStyle(ButtonStyle.Danger)
                                        .setDisabled(true)
                                );

                                interaction.editReply({
                                    embeds: [quarantineEmbed],
                                    components: [quarantineRoleRow, quarantineNavRow]
                                }).catch(console.error);
                            } else if (i.customId === "config-clear-protected-channels") {
                                await i.deferUpdate();
                                
                                // Очищаем защищенные каналы
                                await jsonDB.push(`/${guild.id}/protectedChannels`, []);
                                
                                i.followUp({
                                    content: `✅ Все защищенные каналы удалены`,
                                    ephemeral: true
                                }).catch(console.error);

                                // Обновляем меню
                                const protectedEmbed = new EmbedBuilder()
                                    .setTitle("Настройка защищенных каналов")
                                    .setDescription("Выберите каналы, в которых будут удаляться все сообщения и применяться карантин")
                                    .addFields({
                                        name: "Текущие защищенные каналы",
                                        value: "Не установлены",
                                        inline: false
                                    })
                                    .setColor(getThemeColor("default"));

                                const protectedChannelsRow = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
                                    new ChannelSelectMenuBuilder()
                                        .setCustomId("config-select-protected-channels")
                                        .setPlaceholder("Выберите защищенные каналы")
                                        .setChannelTypes(ChannelType.GuildText)
                                        .setMinValues(0)
                                        .setMaxValues(25)
                                );

                                const protectedNavRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                                    new ButtonBuilder()
                                        .setLabel("Назад")
                                        .setCustomId("config-back")
                                        .setStyle(ButtonStyle.Primary),
                                    new ButtonBuilder()
                                        .setLabel("Очистить все")
                                        .setCustomId("config-clear-protected-channels")
                                        .setStyle(ButtonStyle.Danger)
                                        .setDisabled(true)
                                );

                                interaction.editReply({
                                    embeds: [protectedEmbed],
                                    components: [protectedChannelsRow, protectedNavRow]
                                }).catch(console.error);
                            } else if (i.customId.startsWith("user-all")) {
                                const user_id = i.customId.split("-").pop();
                                if (
                                    selectedEvent &&
                                    user_id &&
                                    !selectedEvent.whitelist.includes(user_id)
                                ) {
                                    selectedEvent.whitelist.push(user_id);
                                }
                                const guildSettings = await jsonDB.getData(
                                    `/${guild.id}`
                                );
                                for (const key of Object.keys(guildSettings)) {
                                    if (guildSettings[key]?.whitelist) {
                                        guildSettings[key].whitelist.push(
                                            user_id
                                        );
                                        guildSettings[key].whitelist = [
                                            ...new Set(
                                                guildSettings[key].whitelist
                                            ),
                                        ];
                                    }
                                }
                                await jsonDB.push(
                                    `/${guild.id}`,
                                    guildSettings
                                );
                                i.reply({
                                    content: `Вы разрешили <@${user_id}> все события`,
                                    ephemeral: true,
                                }).catch(console.error);
                                interaction
                                    .editReply(handleWhitelistUpdateReply())
                                    .catch(console.error);
                            }
                        }
                    });

                    collector.on("end", (ct, reason) => {
                        if (reason === "time") {
                            interaction.deleteReply().catch(console.error);
                        }
                    });
                })
                .catch(console.error);
        } catch (error) {
            console.error(error);
        }
    },
};

export default command;
