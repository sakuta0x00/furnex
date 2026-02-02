"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.whiteListModal = exports.timeLimitModal = exports.actionsLimitModal = void 0;
const discord_js_1 = require("discord.js");
const actionsLimitModal = (rdId) => new discord_js_1.ModalBuilder()
    .setCustomId(`event-actions-limit-modal-${rdId}`)
    .setTitle("Введите новый лимит по действиям")
    .addComponents(new discord_js_1.ActionRowBuilder()
    .addComponents(new discord_js_1.TextInputBuilder()
    .setCustomId('limit')
    .setLabel("Новое ограничение")
    .setStyle(discord_js_1.TextInputStyle.Short)));
exports.actionsLimitModal = actionsLimitModal;
const timeLimitModal = (rdId) => new discord_js_1.ModalBuilder()
    .setCustomId(`event-time-limit-modal-${rdId}`)
    .setTitle("Введите время действия")
    .addComponents(new discord_js_1.ActionRowBuilder()
    .addComponents(new discord_js_1.TextInputBuilder()
    .setCustomId('limit')
    .setPlaceholder("12m 32s")
    .setLabel("Новый лимит по времени")
    .setStyle(discord_js_1.TextInputStyle.Short)));
exports.timeLimitModal = timeLimitModal;
const whiteListModal = (rdId) => new discord_js_1.ModalBuilder()
    .setCustomId(`event-whitelist-modal-${rdId}`)
    .setTitle("Изменение whitelist события")
    .addComponents(new discord_js_1.ActionRowBuilder()
    .addComponents(new discord_js_1.TextInputBuilder()
    .setCustomId('id')
    .setLabel("Введите id пользователя")
    .setStyle(discord_js_1.TextInputStyle.Short)));
exports.whiteListModal = whiteListModal;
