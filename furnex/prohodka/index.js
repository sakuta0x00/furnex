const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// Хранилище заявок
const applications = new Map();

// Хранилище интервью каналов
const interviewChannels = new Map();

// Статусы заявок
const APPLICATION_STATUS = {
    PENDING: 'pending',
    REVIEWING: 'reviewing', 
    APPROVED: 'approved',
    REJECTED: 'rejected'
};

client.once('clientReady', () => {
    console.log(`Бот ${client.user.tag} запущен!`);
    
    // Отправляем основной embed с кнопками только если нужно
    // Раскомментируй следующую строку если нужно отправить embed
    // sendMainEmbed();
});

async function sendMainEmbed() {
    const channel = client.channels.cache.get(process.env.APPLICATION_CHANNEL_ID);
    if (!channel) {
        console.error('Канал для заявок не найден!');
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle('Приветствую! 👋')
        .setDescription(`## Что такое Furnex? 
— Идея проста: зачем выбирать что-то одно, если можно иметь лучшее отовсюду? Этот нестандартный проект и наша попытка объединить идеальные игровые механики в едином мире.
## Что важно знать

• Анкета будет рассматриваться в течении 24 часов;
• Вы обязаны быть активным, адекватным и грамотным;
• В заполнении анкеты стоит быть честным и подробным, это увеличит шансы одобрения;
• Вам сообщат если ваша анкета будет одобрена.`)
        .setColor('#242429')
        .setImage('https://i.imgur.com/your-server-image.png') // Замени на свою картинку

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('fill_application')
                .setLabel('Заполнить анкету')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📝'),
            new ButtonBuilder()
                .setLabel('Купить проходку')
                .setStyle(ButtonStyle.Link)
                .setURL(process.env.WEBSITE_URL || 'https://windmc.su/pass')
                .setEmoji('🔗')
        );

    await channel.send({ embeds: [embed], components: [row] });
}

// Функция создания интервью канала
async function createInterviewChannel(guild, applicantUser, reviewerUser, applicationId) {
    try {
        const channelName = `обзвон-${applicantUser.username}-${applicationId.slice(-6)}`;
        
        const interviewChannel = await guild.channels.create({
            name: channelName,
            type: 0, // Text channel
            parent: process.env.INTERVIEW_CATEGORY_ID || null,
            permissionOverwrites: [
                {
                    id: guild.roles.everyone.id,
                    deny: ['ViewChannel']
                },
                {
                    id: applicantUser.id,
                    allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory']
                },
                {
                    id: reviewerUser.id,
                    allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageMessages']
                }
            ]
        });

        // Сохраняем информацию о канале
        interviewChannels.set(applicationId, {
            channelId: interviewChannel.id,
            applicantId: applicantUser.id,
            reviewerId: reviewerUser.id
        });

        // Отправляем приветственное сообщение
        const welcomeEmbed = new EmbedBuilder()
            .setTitle('🎤 обзвон по заявке')
            .setDescription(`**Добро пожаловать в обзвон!**

**Заявитель:** ${applicantUser}
**Проверяющий:** ${reviewerUser}

Проверяющий может задать дополнительные вопросы для лучшего понимания заявки.
После завершения обзвон используйте кнопки ниже для принятия решения.`)
            .setColor('#FFA500')
            .setTimestamp();

        const interviewButtons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`interview_approve_${applicationId}`)
                    .setLabel('Принять заявку')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('✅'),
                new ButtonBuilder()
                    .setCustomId(`interview_reject_${applicationId}`)
                    .setLabel('Отклонить заявку')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('❌')
            );

        await interviewChannel.send({ 
            content: `${applicantUser} ${reviewerUser}`,
            embeds: [welcomeEmbed], 
            components: [interviewButtons] 
        });

        return interviewChannel;
    } catch (error) {
        console.error('Ошибка при создании обзвон канала:', error);
        return null;
    }
}

// Обработка нажатий на кнопки
client.on('interactionCreate', async interaction => {
    if (!interaction.isButton() && !interaction.isModalSubmit() && !interaction.isChatInputCommand()) return;

    try {
        console.log(`Получено взаимодействие: ${interaction.type}, customId: ${interaction.customId || 'N/A'}, commandName: ${interaction.commandName || 'N/A'}`);
        
        // Команда для отправки основного embed'а
        if (interaction.isChatInputCommand() && interaction.commandName === 'setup') {
            // Откладываем ответ чтобы избежать таймаута
            await interaction.deferReply({ flags: 64 });
            
            await sendMainEmbed();
            await interaction.editReply({ 
                content: '✅ Embed с заявками отправлен!' 
            });
            return;
        }
        if (interaction.customId && interaction.customId === 'fill_application') {
            // Создаем модальное окно для заявки
            const modal = new ModalBuilder()
                .setCustomId('application_modal')
                .setTitle('Заявка на сервер');

            const nicknameInput = new TextInputBuilder()
                .setCustomId('nickname')
                .setLabel('Ваш никнейм*')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(16);

            const ageInput = new TextInputBuilder()
                .setCustomId('age')
                .setLabel('Сколько вам лет?*')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(2);

            const sourceInput = new TextInputBuilder()
                .setCustomId('source')
                .setLabel('Откуда вы узнали о проекте?*')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMaxLength(100);

            const plansInput = new TextInputBuilder()
                .setCustomId('plans')
                .setLabel('Чем планируете заниматься на сервере?*')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
                .setMaxLength(500);

            const aboutInput = new TextInputBuilder()
                .setCustomId('about')
                .setLabel('Расскажите о себе*')
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
                .setMaxLength(1000);

            const firstActionRow = new ActionRowBuilder().addComponents(nicknameInput);
            const secondActionRow = new ActionRowBuilder().addComponents(ageInput);
            const thirdActionRow = new ActionRowBuilder().addComponents(sourceInput);
            const fourthActionRow = new ActionRowBuilder().addComponents(plansInput);
            const fifthActionRow = new ActionRowBuilder().addComponents(aboutInput);

            modal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow, fifthActionRow);

            await interaction.showModal(modal);
        }

        if (interaction.customId && interaction.customId === 'application_modal') {
            // Сначала откладываем ответ, чтобы избежать таймаута
            await interaction.deferReply({ flags: 64 });
            
            // Обработка отправленной заявки
            const nickname = interaction.fields.getTextInputValue('nickname');
            const age = interaction.fields.getTextInputValue('age');
            const source = interaction.fields.getTextInputValue('source');
            const plans = interaction.fields.getTextInputValue('plans');
            const about = interaction.fields.getTextInputValue('about');

            // Сохраняем заявку с простым ID
            const timestamp = Date.now();
            const applicationId = `${timestamp}`;
            applications.set(applicationId, {
                userId: interaction.user.id,
                nickname,
                age,
                source,
                plans,
                about,
                timestamp: new Date(),
                status: APPLICATION_STATUS.PENDING
            });

            // Отправляем заявку на рассмотрение
            await sendApplicationForReview(applicationId, interaction.user);

            await interaction.editReply({
                content: '✅ **Заявка отправлена!**\n\nВаша заявка была успешно отправлена на рассмотрение. Ожидайте ответа от администрации.'
            });
        }

        // Обработка кнопок интервью
        if (interaction.customId && (interaction.customId.startsWith('interview_approve_') || 
            interaction.customId.startsWith('interview_reject_'))) {
            
            // Откладываем ответ чтобы избежать таймаута
            await interaction.deferReply({ flags: 64 });
            
            const [, action, applicationId] = interaction.customId.split('_', 3);
            const application = applications.get(applicationId);
            const interviewData = interviewChannels.get(applicationId);
            
            if (!application || !interviewData) {
                await interaction.editReply({ content: 'Заявка или интервью не найдены!' });
                return;
            }

            // Проверяем права доступа
            const reviewerRoleId = process.env.REVIEWER_ROLE_ID;
            let hasPermission = false;

            // Проверяем роль проверяющего
            if (reviewerRoleId) {
                const member = await interaction.guild.members.fetch(interaction.user.id);
                hasPermission = member.roles.cache.has(reviewerRoleId);
            }

            // Или проверяем, что это тот же проверяющий, который создал интервью
            if (!hasPermission && interaction.user.id !== interviewData.reviewerId) {
                await interaction.editReply({ content: 'У вас нет прав для принятия решений по этой заявке!' });
                return;
            }

            const user = await client.users.fetch(application.userId);
            const interviewChannel = interaction.guild.channels.cache.get(interviewData.channelId);

            if (action === 'approve') {
                // Выдаем роль
                const guild = interaction.guild;
                const member = await guild.members.fetch(application.userId);
                const role = guild.roles.cache.get(process.env.APPROVED_ROLE_ID);
                
                if (role) {
                    await member.roles.add(role);
                }

                application.status = APPLICATION_STATUS.APPROVED;

                try {
                    await interaction.editReply({ 
                        content: '✅ **Заявка одобрена!** Роль выдана, канал будет удален через 10 секунд.'
                    });
                } catch (editError) {
                    if (editError.code !== 10008 && editError.code !== 10062) {
                        console.error('Ошибка при редактировании ответа:', editError);
                    }
                }

                // Уведомляем пользователя
                try {
                    await user.send('🎉 **Поздравляем!** Ваша заявка была одобрена после интервью! Добро пожаловать на сервер!');
                } catch (error) {
                    console.log('Не удалось отправить ЛС пользователю');
                }

                // Удаляем канал через 10 секунд
                setTimeout(async () => {
                    try {
                        if (interviewChannel) {
                            await interviewChannel.delete();
                        }
                        interviewChannels.delete(applicationId);
                        applications.delete(applicationId);
                    } catch (error) {
                        console.error('Ошибка при удалении канала:', error);
                    }
                }, 10000);

            } else if (action === 'reject') {
                application.status = APPLICATION_STATUS.REJECTED;

                try {
                    await interaction.editReply({ 
                        content: '❌ **Заявка отклонена!** Канал будет удален через 10 секунд.'
                    });
                } catch (editError) {
                    if (editError.code !== 10008 && editError.code !== 10062) {
                        console.error('Ошибка при редактировании ответа:', editError);
                    }
                }

                // Уведомляем пользователя
                try {
                    await user.send('😔 К сожалению, ваша заявка была отклонена после обзвон. Вы можете подать новую заявку позже.');
                } catch (error) {
                    console.log('Не удалось отправить ЛС пользователю');
                }

                // Удаляем канал через 10 секунд
                setTimeout(async () => {
                    try {
                        if (interviewChannel) {
                            await interviewChannel.delete();
                        }
                        interviewChannels.delete(applicationId);
                        applications.delete(applicationId);
                    } catch (error) {
                        console.error('Ошибка при удалении канала:', error);
                    }
                }, 10000);
            }
        }

        // Обработка кнопок рассмотрения заявки
        if (interaction.customId && (interaction.customId.startsWith('approve_') || 
            interaction.customId.startsWith('reject_') || 
            interaction.customId.startsWith('review_'))) {
            
            const [action, applicationId] = interaction.customId.split('_', 2);
            const application = applications.get(applicationId);
            
            if (!application) {
                await interaction.reply({ content: 'Заявка не найдена!', flags: 64 });
                return;
            }

            const user = await client.users.fetch(application.userId);
            
            if (action === 'review') {
                // Проверяем, есть ли у пользователя роль проверяющего
                const reviewerRoleId = process.env.REVIEWER_ROLE_ID;
                if (reviewerRoleId) {
                    const member = await interaction.guild.members.fetch(interaction.user.id);
                    if (!member.roles.cache.has(reviewerRoleId)) {
                        await interaction.reply({ 
                            content: '❌ У вас нет прав для рассмотрения заявок!', 
                            flags: 64 
                        });
                        return;
                    }
                }

                // Откладываем обновление чтобы избежать таймаута
                await interaction.deferUpdate();
                
                // Берем заявку на рассмотрение
                application.status = APPLICATION_STATUS.REVIEWING;
                
                // Создаем интервью канал
                const interviewChannel = await createInterviewChannel(
                    interaction.guild, 
                    user, 
                    interaction.user, 
                    applicationId
                );

                if (interviewChannel) {
                    // Обновляем embed и убираем кнопки
                    const reviewEmbed = EmbedBuilder.from(interaction.message.embeds[0])
                        .setColor('#FFFF00')
                        .setFooter({ text: `🔍 Обзвон в ${interviewChannel.name} | ${interaction.user.tag}` });

                    await interaction.editReply({ embeds: [reviewEmbed], components: [] });

                    // Уведомляем пользователя
                    try {
                        await user.send(`🔍 **Ваша заявка взята на рассмотрение!**\n\nВас пригласили на обзвон в канал ${interviewChannel}. Пожалуйста, зайдите туда для дополнительных вопросов.`);
                    } catch (error) {
                        console.log('Не удалось отправить ЛС пользователю');
                    }
                } else {
                    await interaction.followUp({ 
                        content: 'Ошибка при создании обзвон канала!', 
                        flags: 64 
                    });
                }
            }
        }
    } catch (error) {
        console.error('Ошибка при обработке взаимодействия:', error);
        
        // Проверяем, не истекло ли взаимодействие
        if (error.code === 10062) {
            console.log('Взаимодействие истекло');
            return;
        }
        
        // Проверяем, не удалено ли сообщение
        if (error.code === 10008) {
            console.log('Сообщение было удалено');
            return;
        }
        
        // Пытаемся ответить на взаимодействие, если оно еще не обработано
        if (!interaction.replied && !interaction.deferred) {
            try {
                await interaction.reply({ 
                    content: 'Произошла ошибка при обработке запроса. Попробуйте еще раз.', 
                    flags: 64 
                });
            } catch (replyError) {
                if (replyError.code !== 10062 && replyError.code !== 10008) {
                    console.error('Не удалось ответить на взаимодействие:', replyError);
                }
            }
        } else if (interaction.deferred) {
            try {
                await interaction.editReply({ 
                    content: 'Произошла ошибка при обработке запроса. Попробуйте еще раз.' 
                });
            } catch (editError) {
                if (editError.code !== 10062 && editError.code !== 10008) {
                    console.error('Не удалось отредактировать ответ:', editError);
                }
            }
        }
    }
});

async function sendApplicationForReview(applicationId, user) {
    const reviewChannel = client.channels.cache.get(process.env.REVIEW_CHANNEL_ID);
    if (!reviewChannel) {
        console.error('Канал для рассмотрения заявок не найден!');
        return;
    }

    const application = applications.get(applicationId);

    const embed = new EmbedBuilder()
        .setTitle('📋 Новая заявка на рассмотрение')
        .setColor('#FFA500')
        .setThumbnail(user.displayAvatarURL())
        .addFields(
            { name: '👤 Пользователь', value: `${user.tag} (${user.id})`, inline: true },
            { name: '🎮 Никнейм', value: application.nickname, inline: true },
            { name: '� Возрасмт', value: application.age, inline: true },
            { name: '📢 Откуда узнал', value: application.source, inline: false },
            { name: '🎯 Планы на сервере', value: application.plans, inline: false },
            { name: '📝 О себе', value: application.about, inline: false }
        )
        .setTimestamp()
        .setFooter({ text: `ID: ${applicationId}` });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId(`review_${applicationId}`)
                .setLabel('На рассмотрение')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🔍'),
            new ButtonBuilder()
                .setCustomId(`approve_${applicationId}`)
                .setLabel('Принять')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅')
                .setDisabled(true),
            new ButtonBuilder()
                .setCustomId(`reject_${applicationId}`)
                .setLabel('Отказать')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('❌')
                .setDisabled(true)
        );

    const reviewerRoleId = process.env.REVIEWER_ROLE_ID;
    const reviewerMention = reviewerRoleId ? `<@&${reviewerRoleId}>` : '';

    await reviewChannel.send({ 
        content: reviewerMention ? `${reviewerMention} Новая заявка на рассмотрение!` : undefined,
        embeds: [embed], 
        components: [row] 
    });
}

client.login(process.env.DISCORD_TOKEN);