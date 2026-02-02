"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomEvents = exports.EventStates = void 0;
var EventStates;
(function (EventStates) {
    EventStates["OFFLINE"] = "\u0412\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043E";
    EventStates["DELETING_ROLES"] = "\u0421\u043D\u044F\u0442\u0438\u0435 \u0440\u043E\u043B\u0435\u0439";
    EventStates["KICK_MEMBER"] = "\u041A\u0438\u043A \u043D\u0430\u0440\u0443\u0448\u0438\u0442\u0435\u043B\u044F";
    EventStates["BAN_MEMBER"] = "\u0411\u0430\u043D \u043D\u0430\u0440\u0443\u0448\u0438\u0442\u0435\u043B\u044F";
})(EventStates = exports.EventStates || (exports.EventStates = {}));
var CustomEvents;
(function (CustomEvents) {
    CustomEvents["BotAdd"] = "BotAdd";
    CustomEvents["TimeoutAdd"] = "TimeoutAdd";
    CustomEvents["UseWebhook"] = "UseWebhook";
    CustomEvents["GuildUpdate"] = "GuildUpdate";
    CustomEvents["TimeoutRemove"] = "TimeoutRemove";
    CustomEvents["MentionEveryone"] = "MentionEveryone";
    CustomEvents["MemberRolesUpdate"] = "MemberRolesUpdate";
    CustomEvents["MemberAdminRoleAdd"] = "MemberAdminRoleAdd";
    CustomEvents["MemberNicknameUpdate"] = "MemberNicknameUpdate";
})(CustomEvents = exports.CustomEvents || (exports.CustomEvents = {}));
