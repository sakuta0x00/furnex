import { Message, ChannelType, EmbedBuilder } from "discord.js";
import { jsonDB } from "../../jsondb";
import { clearRolesWithQuarantine } from "../clearRolesWithQuarantine";
import { getThemeColor } from "../../functions";
import ViolationLog from "../../schemas/log";

const violators: {[key: string]: {messageIds: string[], timestamp: number}} = {};

export const handleProtectedChannels = async (message: Message) => {
  try {
    if (!message.guild || message.author.bot || message.system) return;
    if (message.channel.type !== ChannelType.GuildText) return;

    // Проверяем является ли канал защищенным
    let protectedChannels: string[] = [];
    try {
      protectedChannels = await jsonDB.getData(`/${message.guild.id}/protectedChannels`);
    } catch (e) {
      // Нет защищенных каналов
      return;
    }

    if (!protectedChannels.includes(message.channel.id)) return;

    console.log(`🛡️ Message in protected channel detected: ${message.channel.name} by ${message.author.tag}`);

    // Проверяем whitelist
    let whitelist: string[] = [];
    try {
      whitelist = await jsonDB.getData(`/${message.guild.id}/whitelistGlobal`);
    } catch (e) {
      whitelist = [];
    }

    if (whitelist.includes(message.author.id)) {
      console.log(`✅ User ${message.author.tag} is in whitelist, allowing message`);
      return;
    }

    // Проверяем является ли пользователь владельцем сервера
    if (message.author.id === message.guild.ownerId) {
      console.log(`✅ User ${message.author.tag} is guild owner, allowing message`);
      return;
    }

    // Удаляем сообщение
    await message.delete().catch(console.error);
    console.log(`🗑️ Deleted message from ${message.author.tag} in protected channel`);

    const userId = message.author.id;
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000); // 1 час назад

    // Инициализируем или обновляем данные нарушителя
    if (!violators[userId]) {
      violators[userId] = { messageIds: [], timestamp: now };
    }

    violators[userId].messageIds.push(message.id);

    // СНАЧАЛА ВЫДАЕМ КАРАНТИН
    let punishmentText = "";
    try {
      const member = await message.guild.members.fetch(userId);
      if (member) {
        console.log(`🚨 Applying quarantine to ${message.author.tag} for writing in protected channel`);
        
        punishmentText = await clearRolesWithQuarantine(member, [], message.guild.id);
        
        console.log(`✅ Successfully applied quarantine to ${message.author.tag}: ${punishmentText}`);
      }
    } catch (e) {
      console.error(`❌ Error applying quarantine:`, e);
      punishmentText = "Ошибка применения карантина";
    }

    // ЗАТЕМ УДАЛЯЕМ ВСЕ СООБЩЕНИЯ ПОЛЬЗОВАТЕЛЯ НА ВСЕМ СЕРВЕРЕ ЗА ПОСЛЕДНИЙ ЧАС
    console.log(`🔍 Searching for messages from ${message.author.tag} on entire server in the last hour...`);
    
    let totalDeletedCount = 0;
    
    try {
      // Получаем все текстовые каналы сервера
      const textChannels = message.guild.channels.cache.filter(channel => 
        channel.type === ChannelType.GuildText && 
        channel.permissionsFor(message.guild!.members.me!)?.has('ViewChannel') &&
        channel.permissionsFor(message.guild!.members.me!)?.has('ReadMessageHistory') &&
        channel.permissionsFor(message.guild!.members.me!)?.has('ManageMessages')
      );

      console.log(`🔍 Found ${textChannels.size} accessible text channels to search`);

      // Проходим по всем доступным каналам
      for (const [, channel] of textChannels) {
        try {
          console.log(`🔍 Searching in channel: ${channel.name}`);
          
          // Проверяем что канал действительно текстовый
          if (channel.type !== ChannelType.GuildText) continue;
          
          // Получаем сообщения из канала (максимум 100 за раз)
          const messages = await channel.messages.fetch({ limit: 100 });
          const userMessages = messages.filter((msg: any) => 
            msg.author.id === userId && 
            msg.createdTimestamp > oneHourAgo &&
            msg.id !== message.id // Исключаем уже удаленное сообщение
          );

          let channelDeletedCount = 0;
          for (const [, msg] of userMessages) {
            try {
              await msg.delete();
              channelDeletedCount++;
              totalDeletedCount++;
              console.log(`🗑️ Deleted message from ${message.author.tag} in ${channel.name}`);
              
              // Небольшая задержка чтобы не превысить rate limit
              await new Promise(resolve => setTimeout(resolve, 100));
            } catch (e: any) {
              // Сообщение уже удалено или нет прав
              console.log(`⚠️ Could not delete message in ${channel.name}: ${e.message}`);
            }
          }

          if (channelDeletedCount > 0) {
            console.log(`🧹 Deleted ${channelDeletedCount} messages from ${message.author.tag} in ${channel.name}`);
          }
        } catch (e: any) {
          console.error(`❌ Error searching in channel ${channel.name}:`, e.message);
        }
      }

      if (totalDeletedCount > 0) {
        console.log(`🧹 Total deleted ${totalDeletedCount} messages from ${message.author.tag} across the server`);
      } else {
        console.log(`ℹ️ No messages found to delete from ${message.author.tag} in the last hour`);
      }
    } catch (e) {
      console.error(`❌ Error during server-wide message cleanup:`, e);
    }

    // ЛОГИРУЕМ НАРУШЕНИЕ И ОТПРАВЛЯЕМ В КАНАЛ ЛОГОВ
    try {
      // Логируем нарушение
      await ViolationLog.create({
        userid: userId,
        guild_id: message.guild.id,
        target_id: message.channel.id,
        type: "Сообщение в защищенном канале",
        event: "ProtectedChannel",
        message: `Канал: <#${message.channel.id}>\nСодержание: ${message.content.slice(0, 100)}${message.content.length > 100 ? '...' : ''}\nУдалено сообщений на сервере: ${totalDeletedCount}`,
      });

      // Отправляем уведомление в канал логов (если настроен)
      try {
        // Ищем канал логов из любого события (используем первый найденный)
        const guildSettings = await jsonDB.getData(`/${message.guild.id}`);
        let logsChannelId = null;
        
        for (const eventKey of Object.keys(guildSettings)) {
          if (guildSettings[eventKey]?.logs) {
            logsChannelId = guildSettings[eventKey].logs;
            break;
          }
        }

        if (logsChannelId) {
          const logsChannel = await message.guild.channels.fetch(logsChannelId);
          if (logsChannel && logsChannel.type === ChannelType.GuildText) {
            const embed = new EmbedBuilder()
              .setTitle("🛡️ АнтиКраш Система — Защищенный канал")
              .addFields(
                {
                  name: "Пользователь",
                  value: `<@${userId}>`,
                  inline: true,
                },
                {
                  name: "Канал",
                  value: `<#${message.channel.id}>`,
                  inline: true,
                },
                {
                  name: "Наказание",
                  value: punishmentText,
                  inline: true,
                },
                {
                  name: "Удалено сообщений",
                  value: `${totalDeletedCount} сообщений за последний час`,
                  inline: true,
                },
                {
                  name: "Сообщение",
                  value: message.content.slice(0, 1000) || "Пустое сообщение",
                  inline: false,
                }
              )
              .setColor(getThemeColor("default"))
              .setTimestamp();

            await logsChannel.send({ embeds: [embed] });
          }
        }
      } catch (e) {
        console.error(`❌ Error sending log message:`, e);
      }
    } catch (e) {
      console.error(`❌ Error logging violation:`, e);
    }

    // Очищаем старые записи нарушителей (старше 1 часа)
    for (const [violatorId, data] of Object.entries(violators)) {
      if (data.timestamp < oneHourAgo) {
        delete violators[violatorId];
      }
    }

  } catch (error) {
    console.error(`❌ Error in handleProtectedChannels:`, error);
  }
};