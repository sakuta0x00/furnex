const { Events, PermissionsBitField, PermissionFlagsBits, ChannelType } = require('discord.js');
const DB =  require('db.simple')
const db = new DB.Database()
const { voiceID, parentID } = require("../config.json")
module.exports = {
	name: Events.VoiceStateUpdate,
	async execute(client, oldState, newState) {
		const { member, channel, guild } = newState
		if(!member || !guild || !channel) return
		if (channel != voiceID) return;
		permissionsRoomOwner = {
        allow: [
            PermissionFlagsBits.Speak,
            PermissionFlagsBits.Stream,
            PermissionFlagsBits.UseVAD,
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.PrioritySpeaker,
            PermissionFlagsBits.CreateInstantInvite
        ],
        deny: [
            PermissionFlagsBits.MoveMembers,
            PermissionFlagsBits.ManageRoles,
            PermissionFlagsBits.ManageWebhooks,
            PermissionFlagsBits.ManageChannels
        ]
    }
    	await guild.channels.create(
		{
			name: member.user.username,
			type: ChannelType.GuildVoice,
			parent: parentID,
			permissionOverwrites: [{
				id: member.user.id,
				permissionsRoomOwner
			}],
			reason: 'Создание приватной румы'
	}).then(async channel => {
		await member?.voice?.setChannel(channel.id)
		db.set(channel.id, true)
		db.set(channel.id + "-owner", member.id)
});
	},
};
