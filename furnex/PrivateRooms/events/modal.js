const { Events,EmbedBuilder } = require('discord.js');
const DB =  require('db.simple');
const db = new DB.Database();
const ms = require('ms');
const { dont, chann } = require('../config.json')
function wait(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
  }
  function hasRole(guild,userID, roleId) {
    const member = guild.members.cache.get(userID);
     const role = member.roles.cache.get(roleId);
    return !!role;
  }
function giveRole(guild, userId, roleId) {
    const member = guild.members.cache.get(userId);
    const role = guild.roles.cache.get(roleId);

    member.roles.add(role)
}
function takeRole(guild, userId, roleId) {
    const member = guild.members.cache.get(userId);
    const role = guild.roles.cache.get(roleId);

    member.roles.remove(role)
}
module.exports = {
	name: Events.InteractionCreate,
	async execute(interaction, client) {
        if (!interaction.isModalSubmit()) return;
        var embed = new EmbedBuilder()
        .setColor('2B2D31')
        .setTitle('Управление приватной комнатой')
        if (interaction.customId === 'editname') {
            var name = interaction.fields.getTextInputValue('name')
            var voice = interaction.member?.voice.channel
            await voice.setName(name)
            embed.setDescription('Вы **установили** новое имя для своей **приватной комнаты** ' + voice.toString())
            await interaction.reply({embeds:[embed], ephemeral:true})
        }
        if (interaction.customId === 'limit') {
            var limit = interaction.fields.getTextInputValue('limit')
            if (isNaN(limit)) return interaction.reply({content:'Введите число', ephemeral:true })
            if (limit < 0) return interaction.reply({content:'Введите положительное число', ephemeral:true })
            var voice = interaction.member?.voice.channel
            await interaction.member?.voice?.channel?.setUserLimit(limit)
            embed.setDescription('Вы **установили** новый лимит участников для своей **приватной комнаты** ' + voice.toString())
            await interaction.reply({embeds:[embed], ephemeral:true})
        }
        
	},
};