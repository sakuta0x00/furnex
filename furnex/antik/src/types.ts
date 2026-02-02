import {
    SlashCommandBuilder,
    CommandInteraction,
    Collection,
    PermissionResolvable,
    Message,
    AutocompleteInteraction,
} from "discord.js"

export interface EventSettingsI {
    logs: null | string,
    time_limit: number,
    actions_limit: number,
    state: EventStates,
    name: string,
    whitelist: Array<string>,
    value: string,
}

export interface WebhookSettingsI {
    logs: null | string,
    time_limit: number,
    actions_limit: number,
    state: EventStates,
    name: string,
    value: string,
}

export enum EventStates {
    OFFLINE = "Выключено",
    DELETING_ROLES = "Снятие ролей",
    KICK_MEMBER = "Кик нарушителя",
    BAN_MEMBER = "Бан нарушителя",
}

export enum CustomEvents {
    BotAdd = "BotAdd",
    TimeoutAdd = "TimeoutAdd",
    UseWebhook = "UseWebhook",
    GuildUpdate = "GuildUpdate",
    TimeoutRemove = "TimeoutRemove",
    MentionEveryone = "MentionEveryone",
    MemberRolesUpdate = "MemberRolesUpdate",
    MemberAdminRoleAdd = "MemberAdminRoleAdd",
    MemberNicknameUpdate = "MemberNicknameUpdate",
}

export interface SlashCommand {
    command: SlashCommandBuilder | any,
    execute: (interaction : CommandInteraction) => void,
    autocomplete?: (interaction: AutocompleteInteraction) => void,
    cooldown?: number // in seconds
}

export type Violators = {[key: string]: string[]}

export interface Command {
    name: string,
    execute: (message: Message, args: Array<string>) => void,
    permissions: Array<PermissionResolvable>,
    aliases?: Array<string>,
    cooldown?: number,
}

export interface BotEvent {
    name: string,
    once?: boolean | false,
    execute: (...args: any) => void
}

declare global {
    namespace NodeJS {
        interface ProcessEnv {
            TOKEN: string,
            CLIENT_ID: string,
            PREFIX: string,
        }
    }
}

declare module "discord.js" {
    export interface Client {
        slashCommands: Collection<string, SlashCommand>
        commands: Collection<string, Command>,
        cooldowns: Collection<string, number>
    }
}