const { Events } = require('discord.js');
const DB =  require('db.simple')
const db = new DB.Database()
const { male, female, dont } = require('../config.json')
module.exports = {
	name: Events.InteractionCreate,
	async execute(interaction) {
		if (interaction.isChatInputCommand()) {
			const command = interaction.client.commands.get(interaction.commandName);

			if (!command) {
				console.error(`No command matching ${interaction.commandName} was found.`);
				return;
			}

			try {
				await command.execute(interaction);
			} catch (error) {
				console.error(`Error executing ${interaction.commandName}`);
				console.error(error);
			}
		} else if (interaction.isButton()) {
            if (interaction.member?.voice.channel === null ) return interaction.reply({content:'Создайте приватную комнату.', ephemeral:true})
            const { permissionOverwrite, SlashCommandBuilder,EmbedBuilder,UserSelectMenuBuilder,StringSelectMenuOptionBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
            if (interaction.customId === 'hide') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете изменить видимость комнаты.', ephemeral:true})
                
                // Создаем меню выбора видимости
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, выберите настройку **видимости** для вашей приватной комнаты.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                
                const visibilitySelect = new StringSelectMenuBuilder()
                .setCustomId('visibility-' + interaction.user.id)
                .setPlaceholder('Выберите видимость')
                .addOptions(
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Скрыть комнату')
                        .setDescription('Комната будет скрыта от всех')
                        .setValue('hide')
                        .setEmoji('👁‍🗨'),
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Показать комнату')
                        .setDescription('Комната будет видна всем')
                        .setValue('show')
                        .setEmoji('👁')
                );
                
                const row = new ActionRowBuilder()
                .addComponents(visibilitySelect)
                await interaction.reply({embeds:[embed], components:[row], ephemeral:true})
            }
            if (interaction.customId === 'video') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете управлять видео.', ephemeral:true})
                
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, выберите настройку **видео** для вашей приватной комнаты.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                
                const videoSelect = new StringSelectMenuBuilder()
                .setCustomId('video-' + interaction.user.id)
                .setPlaceholder('Выберите настройку видео')
                .addOptions(
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Включить видео')
                        .setDescription('Разрешить использование камеры')
                        .setValue('enable')
                        .setEmoji('📹'),
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Отключить видео')
                        .setDescription('Запретить использование камеры')
                        .setValue('disable')
                        .setEmoji('📵')
                );
                
                const row = new ActionRowBuilder()
                .addComponents(videoSelect)
                await interaction.reply({embeds:[embed], components:[row], ephemeral:true})
            }
            if (interaction.customId === 'speak') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете управлять разговором.', ephemeral:true})
                
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, выберите действие с **разговором** в вашей приватной комнате.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                
                const speakSelect = new StringSelectMenuBuilder()
                .setCustomId('speak-' + interaction.user.id)
                .setPlaceholder('Выберите действие')
                .addOptions(
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Замутить пользователя')
                        .setDescription('Забрать право говорить')
                        .setValue('mute')
                        .setEmoji('🔇'),
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Размутить пользователя')
                        .setDescription('Выдать право говорить')
                        .setValue('unmute')
                        .setEmoji('🔊')
                );
                
                const row = new ActionRowBuilder()
                .addComponents(speakSelect)
                await interaction.reply({embeds:[embed], components:[row], ephemeral:true})
            }
            if (interaction.customId === 'bans') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете управлять банами.', ephemeral:true})
                
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, выберите действие с **банами** в вашей приватной комнате.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                
                const banSelect = new StringSelectMenuBuilder()
                .setCustomId('bans-' + interaction.user.id)
                .setPlaceholder('Выберите действие')
                .addOptions(
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Заблокировать пользователя')
                        .setDescription('Ограничить доступ к комнате')
                        .setValue('block')
                        .setEmoji('🔒'),
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Разблокировать пользователя')
                        .setDescription('Выдать доступ к комнате')
                        .setValue('unblock')
                        .setEmoji('🔓'),
                    new StringSelectMenuOptionBuilder()
                        .setLabel('Выгнать пользователя')
                        .setDescription('Кикнуть из комнаты')
                        .setValue('kick')
                        .setEmoji('🚫')
                );
                
                const row = new ActionRowBuilder()
                .addComponents(banSelect)
                await interaction.reply({embeds:[embed], components:[row], ephemeral:true})
            }
            if (interaction.customId === 'limit') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете изменить лимит.', ephemeral:true})
                const modal = new ModalBuilder()
                .setCustomId('limit')
                .setTitle('Изменить лимит комнаты');
                const limit = new TextInputBuilder()
                .setCustomId('limit')
                .setLabel('Лимит юзеров')
                .setStyle(TextInputStyle.Short)
                .setMaxLength(2)
                .setMinLength(1)
                .setRequired(true);
                const input1 = new ActionRowBuilder().addComponents(limit);
                modal.addComponents(input1);
                await interaction.showModal(modal);
            }
            if (interaction.customId === 'lock') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете ограничить доступ к команте.', ephemeral:true})
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, вы успешно **ограничили** доступ к вашей приватной **комнате**.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                await interaction.reply({embeds:[embed], components:[], ephemeral:true})
                var voice = interaction.member?.voice.channel
                await voice.permissionOverwrites.edit(interaction.guild.id, {Connect: false})
            }
            if (interaction.customId === 'unlock') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете выдать доступ к команте.', ephemeral:true})
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, вы успешно **выдали** доступ к вашей приватной **комнате**.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                await interaction.reply({embeds:[embed], components:[], ephemeral:true})
                var voice = interaction.member?.voice.channel
                await voice.permissionOverwrites.edit(interaction.guild.id, {Connect: true})
            }
            if (interaction.customId === 'editname') {
                    if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете изменить имя этой команты.', ephemeral:true})
                    const modal = new ModalBuilder()
                    .setCustomId('editname')
                    .setTitle('Изменить имя комнаты');
                    const input = new TextInputBuilder()
                    .setCustomId('name')
                    .setLabel("Новое название")
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(25)
                    .setMinLength(1);
                    const inputs = new ActionRowBuilder().addComponents(input);
                    modal.addComponents(inputs);
                    await interaction.showModal(modal);
            }
        if (interaction.customId === 'newowner') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете передать права комнаты.', ephemeral:true})
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, **выберите пользователя**, которого вы хотите **назначить** новым владельцем вашей приватной **комнаты**.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                const userSelect = new UserSelectMenuBuilder()
                .setCustomId('newowner-' + interaction.user.id)
                .setPlaceholder('Выберите юзера')
                .setMinValues(1)
                .setMaxValues(1);
                const row = new ActionRowBuilder()
                .addComponents(userSelect)
                await interaction.reply({embeds:[embed], components:[row], ephemeral:true})
        }
        if (interaction.customId === 'kick') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете выгнать пользователя с комнаты.', ephemeral:true})
                const embed = new EmbedBuilder()
                .setDescription(`${interaction.user}, **выберите пользователя**, которого вы хотите **выгнать** с вашей приватной **комнаты**.`).setColor("2B2D31").setFooter({text:`#${interaction.member?.voice.channel.name}`})
                const userSelect = new UserSelectMenuBuilder()
                .setCustomId('kick-' + interaction.user.id)
                .setPlaceholder('Выберите юзера')
                .setMinValues(1)
                .setMaxValues(1);
                const row = new ActionRowBuilder()
                .addComponents(userSelect)
                await interaction.reply({embeds:[embed], components:[row], ephemeral:true})
        }
		} else if (interaction.isStringSelectMenu()) {
            const { SlashCommandBuilder,EmbedBuilder,UserSelectMenuBuilder,StringSelectMenuOptionBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
            
            // Обработчик прямого выбора тегов
            if (interaction.customId === 'tags-direct') {
                if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'Вы не можете изменить тег комнаты.', ephemeral:true})
                
                const value = interaction.values[0];
                const tagNames = {
                    'vanilla': '🌿 VANILLA',
                    'smp': '⚔️ SMP', 
                    'minigames': '🎯 MINI-GAMES'
                };
                
                var embed = new EmbedBuilder()
                .setColor('2B2D31')
                .setDescription(`${interaction.user}, вы успешно установили тег **${tagNames[value]}** для вашей комнаты.`)
                .setFooter({text:`#${interaction.member?.voice.channel.name}`});
                
                // Устанавливаем статус канала
                var voice = interaction.member?.voice.channel;
                try {
                    console.log('Тип канала:', voice.type);
                    console.log('ID канала:', voice.id);
                    console.log('ID сервера:', voice.guild.id);
                    
                    const statusText = value.toUpperCase();
                    
                    // Попробуем правильный endpoint для статуса голосового канала
                    try {
                        const response = await fetch(`https://discord.com/api/v10/channels/${voice.id}/voice-status`, {
                            method: 'PUT',
                            headers: {
                                'Authorization': `Bot ${interaction.client.token}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                status: statusText
                            })
                        });
                        
                        if (response.ok) {
                            console.log(`Статус установлен через voice-status endpoint: ${statusText}`);
                        } else {
                            console.log('voice-status endpoint не сработал:', response.status, await response.text());
                            
                            // Попробуем другой endpoint
                            const response2 = await fetch(`https://discord.com/api/v10/channels/${voice.id}`, {
                                method: 'PATCH',
                                headers: {
                                    'Authorization': `Bot ${interaction.client.token}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({
                                    voice_status: statusText
                                })
                            });
                            
                            if (response2.ok) {
                                console.log(`Статус установлен через voice_status: ${statusText}`);
                            } else {
                                console.log('voice_status тоже не сработал:', response2.status, await response2.text());
                                
                                // Последняя попытка - через REST API Discord.js
                                try {
                                    const { REST, Routes } = require('discord.js');
                                    const rest = new REST().setToken(interaction.client.token);
                                    
                                    await rest.put(Routes.channelVoiceStatus(voice.id), {
                                        body: { status: statusText }
                                    });
                                    console.log(`Статус установлен через Discord.js REST: ${statusText}`);
                                } catch (restError) {
                                    console.log('Discord.js REST не сработал:', restError.message);
                                }
                            }
                        }
                    } catch (fetchError) {
                        console.log('Ошибка fetch:', fetchError.message);
                    }
                } catch (error) {
                    console.log('Общая ошибка:', error.message);
                }
                
                // Сохраняем тег в базе данных
                db.set(interaction.member?.voice.channel + '-tag', value);
                
                await interaction.reply({embeds:[embed], ephemeral:true});
            }
            
            if (interaction.customId === 'visibility-' + interaction.user.id) {
                const value = interaction.values[0];
                var voice = interaction.member?.voice.channel;
                var embed = new EmbedBuilder().setColor('2B2D31').setFooter({text:`#${interaction.member?.voice.channel.name}`});
                
                if (value === 'hide') {
                    await voice.permissionOverwrites.edit(interaction.guild.id, {ViewChannel: false});
                    embed.setDescription(`${interaction.user}, вы успешно **скрыли комнату** от всех.`);
                } else if (value === 'show') {
                    await voice.permissionOverwrites.edit(interaction.guild.id, {ViewChannel: true});
                    embed.setDescription(`${interaction.user}, вы успешно **отобразили комнату** для всех.`);
                }
                
                await interaction.update({embeds:[embed], components:[]});
            }
            
            if (interaction.customId === 'video-' + interaction.user.id) {
                const value = interaction.values[0];
                var voice = interaction.member?.voice.channel;
                var embed = new EmbedBuilder().setColor('2B2D31').setFooter({text:`#${interaction.member?.voice.channel.name}`});
                
                if (value === 'enable') {
                    await voice.permissionOverwrites.edit(interaction.guild.id, {Stream: true});
                    embed.setDescription(`${interaction.user}, вы успешно **включили видео** в комнате.`);
                } else if (value === 'disable') {
                    await voice.permissionOverwrites.edit(interaction.guild.id, {Stream: false});
                    embed.setDescription(`${interaction.user}, вы успешно **отключили видео** в комнате.`);
                }
                
                await interaction.update({embeds:[embed], components:[]});
            }
            
            if (interaction.customId === 'speak-' + interaction.user.id) {
                const value = interaction.values[0];
                var embed = new EmbedBuilder().setColor('2B2D31').setFooter({text:`#${interaction.member?.voice.channel.name}`});
                
                if (value === 'mute') {
                    embed.setDescription(`${interaction.user}, **выберите пользователя**, у которого вы хотите **забрать** право говорить.`);
                    const userSelect = new UserSelectMenuBuilder()
                    .setCustomId('mute-' + interaction.user.id)
                    .setPlaceholder('Выберите юзера')
                    .setMinValues(1)
                    .setMaxValues(1);
                    const row = new ActionRowBuilder().addComponents(userSelect);
                    await interaction.update({embeds:[embed], components:[row]});
                } else if (value === 'unmute') {
                    embed.setDescription(`${interaction.user}, **выберите пользователя**, которому хотите **выдать** право говорить.`);
                    const userSelect = new UserSelectMenuBuilder()
                    .setCustomId('unmute-' + interaction.user.id)
                    .setPlaceholder('Выберите юзера')
                    .setMinValues(1)
                    .setMaxValues(1);
                    const row = new ActionRowBuilder().addComponents(userSelect);
                    await interaction.update({embeds:[embed], components:[row]});
                }
            }
            
            if (interaction.customId === 'bans-' + interaction.user.id) {
                const value = interaction.values[0];
                var embed = new EmbedBuilder().setColor('2B2D31').setFooter({text:`#${interaction.member?.voice.channel.name}`});
                
                if (value === 'block') {
                    embed.setDescription(`${interaction.user}, **выберите пользователя**, которому вы хотите **ограничить** доступ к приватной комнате.`);
                    const userSelect = new UserSelectMenuBuilder()
                    .setCustomId('block-' + interaction.user.id)
                    .setPlaceholder('Выберите юзера')
                    .setMinValues(1)
                    .setMaxValues(1);
                    const row = new ActionRowBuilder().addComponents(userSelect);
                    await interaction.update({embeds:[embed], components:[row]});
                } else if (value === 'unblock') {
                    embed.setDescription(`${interaction.user}, **выберите пользователя**, которому вы хотите **выдать** доступ к приватной комнате.`);
                    const userSelect = new UserSelectMenuBuilder()
                    .setCustomId('unblock-' + interaction.user.id)
                    .setPlaceholder('Выберите юзера')
                    .setMinValues(1)
                    .setMaxValues(1);
                    const row = new ActionRowBuilder().addComponents(userSelect);
                    await interaction.update({embeds:[embed], components:[row]});
                } else if (value === 'kick') {
                    embed.setDescription(`${interaction.user}, **выберите пользователя**, которого вы хотите **выгнать** с вашей приватной комнаты.`);
                    const userSelect = new UserSelectMenuBuilder()
                    .setCustomId('kick-' + interaction.user.id)
                    .setPlaceholder('Выберите юзера')
                    .setMinValues(1)
                    .setMaxValues(1);
                    const row = new ActionRowBuilder().addComponents(userSelect);
                    await interaction.update({embeds:[embed], components:[row]});
                }
            }
            
            if (interaction.customId === 'tags-' + interaction.user.id) {
                const value = interaction.values[0];
                const tagNames = {
                    'vanilla': '🌿 VANILLA',
                    'smp': '⚔️ SMP', 
                    'minigames': '🎯 MINI-GAMES'
                };
                
                var embed = new EmbedBuilder()
                .setColor('2B2D31')
                .setDescription(`${interaction.user}, вы успешно установили тег **${tagNames[value]}** для вашей комнаты.`)
                .setFooter({text:`#${interaction.member?.voice.channel.name}`});
                
                // Устанавливаем статус канала
                var voice = interaction.member?.voice.channel;
                try {
                    console.log('Тип канала:', voice.type);
                    console.log('ID канала:', voice.id);
                    console.log('ID сервера:', voice.guild.id);
                    
                    const statusText = value.toUpperCase();
                    
                    // Попробуем правильный endpoint для статуса голосового канала
                    try {
                        const response = await fetch(`https://discord.com/api/v10/channels/${voice.id}/voice-status`, {
                            method: 'PUT',
                            headers: {
                                'Authorization': `Bot ${interaction.client.token}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                status: statusText
                            })
                        });
                        
                        if (response.ok) {
                            console.log(`Статус установлен через voice-status endpoint: ${statusText}`);
                        } else {
                            console.log('voice-status endpoint не сработал:', response.status, await response.text());
                            
                            // Попробуем другой endpoint
                            const response2 = await fetch(`https://discord.com/api/v10/channels/${voice.id}`, {
                                method: 'PATCH',
                                headers: {
                                    'Authorization': `Bot ${interaction.client.token}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({
                                    voice_status: statusText
                                })
                            });
                            
                            if (response2.ok) {
                                console.log(`Статус установлен через voice_status: ${statusText}`);
                            } else {
                                console.log('voice_status тоже не сработал:', response2.status, await response2.text());
                                
                                // Последняя попытка - через REST API Discord.js
                                try {
                                    const { REST, Routes } = require('discord.js');
                                    const rest = new REST().setToken(interaction.client.token);
                                    
                                    await rest.put(Routes.channelVoiceStatus(voice.id), {
                                        body: { status: statusText }
                                    });
                                    console.log(`Статус установлен через Discord.js REST: ${statusText}`);
                                } catch (restError) {
                                    console.log('Discord.js REST не сработал:', restError.message);
                                    
                                    // Информация для диагностики
                                    console.log('Возможные причины:');
                                    console.log('1. Сервер не поддерживает статусы голосовых каналов');
                                    console.log('2. У бота нет прав на изменение канала');
                                    console.log('3. Функция доступна только для определенных типов серверов');
                                    console.log('4. Нужно обновить разрешения бота');
                                }
                            }
                        }
                    } catch (fetchError) {
                        console.log('Ошибка fetch:', fetchError.message);
                    }
                } catch (error) {
                    console.log('Общая ошибка:', error.message);
                }
                
                // Сохраняем тег в базе данных
                db.set(interaction.member?.voice.channel + '-tag', value);
                
                await interaction.update({embeds:[embed], components:[]});
            }
		} else if (interaction.isUserSelectMenu()) {
            const { SlashCommandBuilder,EmbedBuilder,UserSelectMenuBuilder,StringSelectMenuOptionBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
            const user = interaction.user.id
            if (db.get(interaction.member?.voice.channel + '-owner') != interaction.user.id) return interaction.reply({content:'У вас нет прав.', ephemeral:true})
            var member = interaction.values[0];
            var membervoice = await interaction.guild.members.fetch(member)
            if (member == user) return interaction.reply({content:'Вы не можете применить это действие к самому себе', ephemeral:true})
            var embed = new EmbedBuilder()
            .setColor('2B2D31')
            .setTitle('Управление приватной комнатой')
            if (interaction.customId === 'newowner-' + interaction.user.id) {
            if (membervoice.voice?.channel != interaction.member?.voice?.channel) return interaction.reply({content:'Пользователь должен находиться в комнате', ephemeral:true})
            db.set(membervoice.voice?.channel + '-owner', member)
            embed.setDescription(`${interaction.user}, вы успешно передали **права** на приватную комнату <@${member}>.`)
            await interaction.update({embeds:[embed], components:[] ,ephemeral:true})
            }
            if (interaction.customId === 'block-' + interaction.user.id) {
                if (membervoice.voice?.channel != interaction.member?.voice?.channel) return interaction.reply({content:'Пользователь должен находиться в комнате', ephemeral:true})
                var voice = interaction.member?.voice?.channel
                await voice.permissionOverwrites.edit(member, {Connect: false})
                embed.setDescription(`${interaction.user}, вы успешно **ограничили доступ** к приватной комнате <@${member}>.`)
                await interaction.update({embeds:[embed], components:[] ,ephemeral:true})
            }
            if (interaction.customId === 'unblock-' + interaction.user.id) {
                var voice = interaction.member?.voice?.channel
                await voice.permissionOverwrites.edit(member, {Connect: true})
                embed.setDescription(`${interaction.user}, вы успешно **выдали доступ** к приватной комнате <@${member}>.`)
                await interaction.update({embeds:[embed], components:[] ,ephemeral:true})
            }
            if (interaction.customId === 'kick-' + interaction.user.id) {
                if (membervoice.voice?.channel != interaction.member?.voice?.channel) return interaction.reply({content:'Пользователь должен находиться в комнате', ephemeral:true})
                await membervoice.voice.disconnect()
                embed.setDescription(`${interaction.user}, вы успешно **выгнали** с вашей приватной комнаты <@${member}>.`)
                await interaction.update({embeds:[embed], components:[] ,ephemeral:true})
            }
            if (interaction.customId === 'mute-' + interaction.user.id) {
                if (membervoice.voice?.channel != interaction.member?.voice?.channel) return interaction.reply({content:'Пользователь должен находиться в комнате', ephemeral:true})
                var voice = interaction.member?.voice?.channel
                embed.setDescription(`${interaction.user}, вы успешно **забрали** право говорить у <@${member}>.`)
                await interaction.update({embeds:[embed], components:[] ,ephemeral:true})
                await voice.permissionOverwrites.edit(member, {Speak: false})
                await membervoice.voice.setMute(true)
            }
            if (interaction.customId === 'unmute-' + interaction.user.id) {
                if (membervoice.voice?.channel != interaction.member?.voice?.channel) return interaction.reply({content:'Пользователь должен находиться в комнате', ephemeral:true})
                var voice = interaction.member?.voice?.channel
                embed.setDescription(`${interaction.user}, вы успешно **выдали** право говорить <@${member}>.`)
                await interaction.update({embeds:[embed], components:[] ,ephemeral:true})
                await voice.permissionOverwrites.edit(member, {Speak: true})
                await membervoice.voice.setMute(false)
            }

        }
	},
};