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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleWebhook = void 0;
const discord_js_1 = require("discord.js");
const jsondb_1 = require("../../jsondb");
const functions_1 = require("../../functions");
const types_1 = require("../../types");
const log_1 = __importDefault(require("../../schemas/log"));
const ms_1 = __importDefault(require("ms"));
const violators = {};
const handleWebhook = (message) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        if (!message.webhookId || !message.guild)
            return;
        const guild = message.guild;
        try {
            yield (guild === null || guild === void 0 ? void 0 : guild.members.fetch(message.author.id));
            return;
        }
        catch (e) { }
        const eventSettings = yield jsondb_1.jsonDB.getData(`/${guild.id}/${types_1.CustomEvents.UseWebhook}`);
        const search = message.id;
        const wbhId = message.webhookId;
        if (violators.hasOwnProperty(wbhId)) {
            violators[wbhId].push(search);
        }
        else {
            violators[wbhId] = [search];
        }
        yield log_1.default.create({
            userid: message.author.id,
            type: `Использование вебхука`,
            target_id: wbhId,
            event: types_1.CustomEvents.UseWebhook,
            message: `Webhook ID: ${wbhId}`,
            guild_id: guild.id,
        });
        if (violators[wbhId].length > eventSettings.actions_limit) {
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle("АнтиКраш Система — Использование вебхука")
                .addFields({
                name: "Вебхук",
                value: `${wbhId}`,
                inline: true,
            }, {
                name: `Нарушений (${violators[wbhId].length}):`,
                value: violators[wbhId].join("\n") || "Пусто",
                inline: true,
            }, { name: '\u200b', value: '\u200b', inline: true })
                .setColor((0, functions_1.getThemeColor)("default"));
            for (const id of violators[wbhId]) {
                try {
                    const messageOld = yield message.channel.messages.fetch(id);
                    if (messageOld) {
                        messageOld.delete().catch(console.error);
                    }
                }
                catch (e) {
                }
            }
            yield log_1.default.create({
                userid: message.author.id,
                type: "Использование вебхука",
                event: types_1.CustomEvents.UseWebhook,
                message: `Превышен лимит **${eventSettings.actions_limit}** за **${(0, ms_1.default)(eventSettings.time_limit, { long: true })}**`,
                guild_id: guild.id,
            });
            try {
                const channel = message.channel;
                if (channel && channel.type == discord_js_1.ChannelType.GuildText) {
                    const webhooks = yield channel.fetchWebhooks();
                    if (webhooks) {
                        const webhook = webhooks.find(wh => wh.id === wbhId);
                        if (webhook)
                            webhook.delete().catch(console.error);
                    }
                }
            }
            catch (e) {
                console.error(e);
            }
            if (eventSettings.logs) {
                const channel = yield guild.channels.fetch(eventSettings.logs);
                if (channel && channel.type === discord_js_1.ChannelType.GuildText) {
                    channel.send({ embeds: [embed] }).catch(console.error);
                }
            }
        }
        setTimeout(() => {
            try {
                violators[wbhId] = violators[wbhId].filter(v => v !== search);
                if (!violators[wbhId].length)
                    delete violators[wbhId];
            }
            catch (e) {
            }
        }, eventSettings.time_limit);
    }
    catch (e) {
    }
});
exports.handleWebhook = handleWebhook;
