const { SlashCommandBuilder,EmbedBuilder, StringSelectMenuOptionBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType } = require('discord.js');
const DB =  require('db.simple')
const db = new DB.Database()
const { staff } = require('../../config.json')
function hasRole(guild,userID, roleId) {
    const member = guild.members.cache.get(userID);
     const role = member.roles.cache.get(roleId);
    return !!role;
  }
module.exports = {
    data: new SlashCommandBuilder()
        .setName('send')
        .setDescription('Отправить ембед'),
    async execute(interaction) {
    const user = interaction.user.id
    if (!staff.some((role) => hasRole(interaction.guild,user, role))) return interaction.reply({content:'У вас нет прав испопользовать эту команду', ephemeral:true});
        const embed = new EmbedBuilder()
        .setColor('242429')
        .setTitle('— • Управление приватной комнатой')

        const editname = new ButtonBuilder()
        .setCustomId('editname')
        .setLabel('Название')
        .setEmoji('✏️')
        .setStyle(ButtonStyle.Secondary);

        const limit = new ButtonBuilder()
        .setCustomId('limit')
        .setLabel('Лимит')
        .setEmoji('🔢')
        .setStyle(ButtonStyle.Secondary);

        const hide = new ButtonBuilder()
        .setCustomId('hide')
        .setLabel('Видимость')
        .setEmoji('🔒')
        .setStyle(ButtonStyle.Secondary);

        const owner = new ButtonBuilder()
        .setCustomId('newowner')
        .setLabel('Владелец')
        .setEmoji('👑')
        .setStyle(ButtonStyle.Secondary);

        const video = new ButtonBuilder()
        .setCustomId('video')
        .setLabel('Видео')
        .setEmoji('📹')
        .setStyle(ButtonStyle.Secondary);

        const speak = new ButtonBuilder()
        .setCustomId('speak')
        .setLabel('Разговор')
        .setEmoji('🎤')
        .setStyle(ButtonStyle.Secondary);

        const bans = new ButtonBuilder()
        .setCustomId('bans')
        .setLabel('Баны')
        .setEmoji('🔴')
        .setStyle(ButtonStyle.Secondary);

        const tagsSelect = new StringSelectMenuBuilder()
        .setCustomId('tags-direct')
        .setPlaceholder('Выберите тег')
        .addOptions(
            new StringSelectMenuOptionBuilder()
                .setLabel('VANILLA')
                .setValue('vanilla')
                .setEmoji('🌿'),
            new StringSelectMenuOptionBuilder()
                .setLabel('SMP')
                .setValue('smp')
                .setEmoji('⚔️'),
            new StringSelectMenuOptionBuilder()
                .setLabel('MINI-GAMES')
                .setValue('minigames')
                .setEmoji('🎯')
        );

        const row = new ActionRowBuilder()
        .addComponents(editname, limit, hide, owner);

        const row2 = new ActionRowBuilder()
        .addComponents(video, speak, bans);

        const row3 = new ActionRowBuilder()
        .addComponents(tagsSelect);

    await interaction.reply({content:'Вы успешно отправили эмбед', ephemeral:true})
    await interaction.channel.send({embeds:[embed], components:[row, row2, row3]})
    },
};