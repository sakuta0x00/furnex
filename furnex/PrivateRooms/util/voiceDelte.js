const { Events, PermissionsBitField, PermissionFlagsBits, ChannelType } = require('discord.js');
const DB =  require('db.simple')
const db = new DB.Database()
const { voiceID, parentID } = require("../config.json")
module.exports = {
	name: Events.VoiceStateUpdate,
	async execute(client, oldState, newState) {
		const { member, channel, guild } = oldState
		if(!member || !guild || !channel) return
		if (!db.get(channel.id)) return;
		if (member.id === db.get(channel.id + '-owner') && member.voice.channel === null || member.id === db.get(channel.id + '-owner') && channel?.id != member.voice.channel?.id) {
			db.delete(channel.id)
			db.delete(channel.id + '-owner')
			await channel.delete()}

	},
};
