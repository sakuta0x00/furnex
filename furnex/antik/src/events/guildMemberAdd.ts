import { Events, AuditLogEvent, EmbedBuilder, PermissionFlagsBits, GuildMember, ChannelType } from "discord.js";
import { BotEvent, CustomEvents, EventStates } from "../types";
import { jsonDB } from "../jsondb";
import { getThemeColor } from "../functions";
import { clearRolesWithQuarantine } from "../utils/clearRolesWithQuarantine";
import ViolationLog from "../schemas/log";
import ms from "ms";

const violators: { [key: string]: Array<string> } = {};

const event: BotEvent = {
  name: Events.GuildMemberAdd,
  execute: async (member: GuildMember) => {
    try {
      if (!member.user.bot) return;

      const guild = member.guild;

      const fetchedLogs = await guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.BotAdd,
      });

      const botAddLog = fetchedLogs.entries.first();
      if (!botAddLog || botAddLog.targetId !== member.id) return;

      const { executorId, targetId } = botAddLog;

      if (executorId === guild.ownerId || !executorId || executorId === process.env.CLIENT_ID) return;

      const clientMember = await guild.members.fetch(member.client.user.id);
      const executorMember = await guild.members.fetch(executorId);

      const clientHighest = clientMember.roles.highest;
      const executorHighest = executorMember.roles.highest;

      if (clientHighest.rawPosition <= executorHighest.rawPosition) return;

      const eventSettings = await jsonDB.getData(`/${guild.id}/${CustomEvents.BotAdd}`);
      if (eventSettings.whitelist.includes(executorId)) return;

      const search = targetId;

      // Добавление нарушителя
      if (violators[executorId]) {
        violators[executorId].push(search);
      } else {
        violators[executorId] = [search];
      }

      await ViolationLog.create({
        userid: executorId,
        type: "Добавление бота",
        target_id: targetId,
        event: CustomEvents.BotAdd,
        message: `Добавлен бот <@${targetId}>`,
        guild_id: guild.id,
      });

      // Проверка на превышение лимита
      if (violators[executorId].length > eventSettings.actions_limit) {
        for (const botId of violators[executorId]) {
          const botMember = await guild.members.fetch(botId);
          botMember.kick(EventStates.KICK_MEMBER).catch(console.error);
        }

        const embed = new EmbedBuilder()
          .setTitle("АнтиКраш Система — Добавление бота")
          .addFields(
            { name: "Пользователь", value: `<@${executorId}>`, inline: true },
            {
              name: `Нарушений (${violators[executorId].length}):`,
              value: violators[executorId].length ? violators[executorId].map(id => `<@${id}>`).join("\n") : "Пусто",
              inline: true,
            },
            { name: '\u200b', value: '\u200b', inline: true }
          )
          .setFooter({ text: "Добавленные боты выгнаны" })
          .setColor(getThemeColor("default"));

        switch (eventSettings.state) {
          case EventStates.OFFLINE:
            embed.addFields({ name: "Наказание для пользователя", value: "Не выбрано" });
            break;
          case EventStates.DELETING_ROLES:
            const punishmentText = await clearRolesWithQuarantine(executorMember, [PermissionFlagsBits.KickMembers], guild.id);
            embed.addFields({ name: "Наказание", value: punishmentText });
            break;
          case EventStates.KICK_MEMBER:
            await executorMember.kick(EventStates.KICK_MEMBER).catch(console.error);
            embed.addFields({ name: "Наказание", value: "Кик" });
            break;
          case EventStates.BAN_MEMBER:
            await executorMember.ban({ reason: EventStates.BAN_MEMBER }).catch(console.error);
            embed.addFields({ name: "Наказание", value: "Бан" });
            break;
        }

        await ViolationLog.create({
          userid: executorId,
          type: "Добавление бота",
          event: CustomEvents.BotAdd,
          message: `Превышен лимит **${eventSettings.actions_limit}** за **${ms(eventSettings.time_limit, { long: true })}**`,
          guild_id: guild.id,
        });
        
        // Отправка лога в канал
        if (eventSettings.logs) {
          const logChannel = await guild.channels.fetch(eventSettings.logs);
          if (logChannel && logChannel.type === ChannelType.GuildText) {
            logChannel.send({ embeds: [embed] }).catch(console.error);
          }
        }
      }
    } catch (error) {
      console.error("Ошибка в обработчике события GuildMemberAdd:", error);
    }
  },
};

export default event;