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
exports.clearRolesWithQuarantine = void 0;
const clearRoles_1 = require("./clearRoles");
const jsondb_1 = require("../jsondb");
const clearRolesWithQuarantine = (member, permissions, guildId) => __awaiter(void 0, void 0, void 0, function* () {
    console.log(`🔧 clearRolesWithQuarantine called for ${member.user.tag} in guild ${guildId}`);
    // Получаем ID роли карантина из настроек
    let quarantineRoleId = null;
    try {
        quarantineRoleId = yield jsondb_1.jsonDB.getData(`/${guildId}/quarantineRole`);
        console.log(`🔍 Retrieved quarantine role ID from DB: ${quarantineRoleId}`);
    }
    catch (e) {
        console.log(`⚠️ No quarantine role set for guild ${guildId}:`, e);
    }
    yield (0, clearRoles_1.clearRoles)(member, permissions, quarantineRoleId || undefined);
    const result = quarantineRoleId ? "Снятие ролей + карантин" : "Снятие ролей";
    console.log(`✅ clearRolesWithQuarantine result: ${result}`);
    return result;
});
exports.clearRolesWithQuarantine = clearRolesWithQuarantine;
