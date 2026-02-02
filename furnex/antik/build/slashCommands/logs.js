"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const config_1 = require("./config");
// import ViolationLog, {LogAttributes} from "../schemas/log";
const functions_1 = require("../functions");
const command = {
    command: new discord_js_1.SlashCommandBuilder()
        .setName("logs")
        .setDescription("АнтиКраш логи")
        .addUserOption((option) => option.setName('user').setDescription('Логи пользователя'))
        .addStringOption((option) => option.setName('target').setDescription('Локи по метке'))
        .addStringOption((option) => option.setName('event').setDescription('событие').addChoices(...config_1.eventsList)),
    cooldown: 3,
    execute: (interaction) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            if (!interaction.guild)
                return;
            // Временно отключено из-за проблем с базой данных
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle(`АнтиКраш Логи`)
                .setDescription("⚠️ Функция логов временно отключена из-за проблем с базой данных.\nИспользуется только JSON база данных для настроек.")
                .setColor((0, functions_1.getThemeColor)("default"));
            interaction.reply({
                embeds: [embed],
                ephemeral: true,
            }).catch(console.error);
            // Весь остальной код закомментирован
            /*
            const user = interaction.options.getUser('user')
            const target = interaction.options.get('target')?.value
            const event = interaction.options.get('event')?.value
      
            const whereParams: {[key: string]: any} = {
              guild_id: interaction.guild.id
            }
      
            if (user) whereParams.userid = user.id.toString()
            if (event) whereParams.event = event
            if (target) whereParams.target_id = target
      
            const queryOptions = {
              where: whereParams, raw: true,
              order: [["id", 'DESC']]
            }
      
            let count = await ViolationLog.count(queryOptions)
            let page = 0
            let limit = 10
            let pages = Math.ceil(count / limit)
      
            let query = await ViolationLog.findAll({
              ...queryOptions,
              limit, offset: page * limit
            })
      
            const embed = new EmbedBuilder()
              .setTitle(`АнтиКраш Логи`)
              .setColor(getThemeColor("default"))
              .setFooter({text: `Параметры запроса — ${user ? user.username : "All users"} | ${event ? event : "All events"} | ${target ? `Target: ${target}` : "Target All"}`})
      
            const rowNav = new ActionRowBuilder<ButtonBuilder>()
              .addComponents(
                new ButtonBuilder()
                  .setEmoji("⬅")
                  .setCustomId(`list-left`)
                  .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                  .setEmoji("➡")
                  .setCustomId(`list-right`)
                  .setStyle(ButtonStyle.Secondary)
              )
      
            const genReply = async () => {
              count = await ViolationLog.count(queryOptions)
              pages = Math.ceil(count / limit)
      
              query = await ViolationLog.findAll({
                ...queryOptions,
                limit, offset: page * limit
              })
      
              embed.setFields({
                name: "Информация по запросу",
                value: `> Найдено записей: ${count} \n > Страница: ${page + 1}/${pages}`
              })
      
              if (query.length) {
                embed.setDescription(query.map((q: LogAttributes) => `
                ${time(new Date(q.createdAt))} — ${q.type}
                ${q.message.replace(/\n/g,"\n > ")}
                ${user ? "" : `Выполнил(а): ${q.userid}`}
                ${event || !q.event ? "" : `Событие: ${q.event}`}
                ${target || !q.target_id ? "" : `ID метки: ${q.target_id}`}
              `.trim()).join("\n\n").slice(0, 4096))
              }
      
              rowNav.components.forEach(c => c.setDisabled(false))
              if (page >= pages - 1) {
                page = pages - 1
                rowNav.components[rowNav.components.length - 1].setDisabled(true)
              }
              if (page <= 0) {
                page = 0
                rowNav.components[0].setDisabled(true)
              }
      
              return {
                embeds: [embed],
                components: [rowNav],
                ephemeral: true,
              }
            }
      
            interaction.reply(await genReply()).then(m => {
              const collector = m.createMessageComponentCollector({time: 600000})
      
              collector.on('collect', async i => {
                await i.deferUpdate()
                if (i.customId === 'list-right') page++
                else if (i.customId === 'list-left') page--
      
                interaction.editReply(await genReply()).catch(console.error)
              })
      
              collector.on('end', async (i, reason) => {
                if (reason === 'time') interaction.deleteReply().catch(console.error)
              })
            }).catch(console.error)
            */
        }
        catch (error) {
            console.error(error);
        }
    }),
};
exports.default = command;
