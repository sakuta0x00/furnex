import {ChannelType, Events, Message} from "discord.js";
import { checkPermissions, sendTimedMessage } from "../functions";
import { BotEvent } from "../types";
import {handleWebhook} from "../utils/messageEvents/handleWebhook";
import {handleEveryone} from "../utils/messageEvents/handleEveryone";
import {handleProtectedChannels} from "../utils/messageEvents/handleProtectedChannels";

const event: BotEvent = {
    name: Events.MessageCreate,
    execute: async (message: Message) => {
        try {
            if (!message.guild || message.system) return;

            handleWebhook(message).catch(console.error)
            handleEveryone(message).catch(console.error)
            handleProtectedChannels(message).catch(console.error)

            if (!message.member || message.member.user.bot) return;

            const prefix = process.env.PREFIX

            if (!message.content.startsWith(prefix)) return;
            if (message.channel.type !== ChannelType.GuildText) return;

            const args = message.content.substring(prefix.length).split(" ")
            let command = message.client.commands.get(args[0])

            if (!command) {
                let commandFromAlias = message.client.commands.find((command) => {
                    if (command.aliases) return command.aliases.includes(args[0])
                })
                if (commandFromAlias) command = commandFromAlias
                else return;
            }

            const cooldown = message.client.cooldowns.get(`${command.name}-${message.member.user.username}`)
            const neededPermissions = checkPermissions(message.member, command.permissions)
            if (neededPermissions !== null)
                return sendTimedMessage(
                  `
            У вас недостаточно разрешений, чтобы использовать эту команду. 
            \n Необходимые разрешения: ${neededPermissions.join(", ")}
            `,
                  message.channel,
                  5000
                )


            if (command.cooldown && cooldown) {
                if (Date.now() < cooldown) {
                    sendTimedMessage(
                      `Вам нужно подождать **${Math.floor(Math.abs(Date.now() - cooldown) / 1000)} second(s)**, чтобы использовать эту команду снова.`,
                      message.channel,
                      5000
                    )
                    return
                }
                message.client.cooldowns.set(`${command.name}-${message.member.user.username}`, Date.now() + command.cooldown * 1000)
                setTimeout(() => {
                    message.client.cooldowns.delete(`${command?.name}-${message.member?.user.username}`)
                }, command.cooldown * 1000)
            } else if (command.cooldown && !cooldown) {
                message.client.cooldowns.set(`${command.name}-${message.member.user.username}`, Date.now() + command.cooldown * 1000)
            }

            command.execute(message, args)
        } catch (e) {
            console.error(e)
        }
    }
}

export default event