import {ActionRowBuilder, ModalBuilder, TextInputStyle, TextInputBuilder} from "discord.js";

export const actionsLimitModal = (rdId: string) =>
  new ModalBuilder()
    .setCustomId(`event-actions-limit-modal-${rdId}`)
    .setTitle("Введите новый лимит по действиям")
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>()
      .addComponents(
        new TextInputBuilder()
          .setCustomId('limit')
          .setLabel("Новое ограничение")
          .setStyle(TextInputStyle.Short)
      )
    )

export const timeLimitModal = (rdId: string) =>
  new ModalBuilder()
    .setCustomId(`event-time-limit-modal-${rdId}`)
    .setTitle("Введите время действия")
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>()
        .addComponents(
          new TextInputBuilder()
            .setCustomId('limit')
            .setPlaceholder("12m 32s")
            .setLabel("Новый лимит по времени")
            .setStyle(TextInputStyle.Short)
        )
    )

export const whiteListModal = (rdId: string) =>
  new ModalBuilder()
    .setCustomId(`event-whitelist-modal-${rdId}`)
    .setTitle("Изменение whitelist события")
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>()
        .addComponents(
          new TextInputBuilder()
            .setCustomId('id')
            .setLabel("Введите id пользователя")
            .setStyle(TextInputStyle.Short)
        )
    )