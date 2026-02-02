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
exports.clearRoles = void 0;
const discord_js_1 = require("discord.js");
const clearRoles = (member, permissions = [discord_js_1.PermissionFlagsBits.Administrator], quarantineRoleId) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log(`🔧 Clearing roles for ${member.user.tag} (${member.id})`);
        console.log(`🔒 Quarantine role ID: ${quarantineRoleId || 'Not set'}`);
        // Сохраняем все текущие роли (кроме @everyone)
        const currentRoles = member.roles.cache.filter(role => role.id !== member.guild.id);
        console.log(`📋 Current roles: ${currentRoles.map(r => r.name).join(', ')}`);
        // Снимаем все роли
        yield member.roles.set([], 'AntiCrash: Role clearing');
        console.log(`✅ All roles removed from ${member.user.tag}`);
        // Если указана роль карантина, выдаем её
        if (quarantineRoleId) {
            try {
                console.log(`🔍 Looking for quarantine role with ID: ${quarantineRoleId}`);
                const quarantineRole = member.guild.roles.cache.get(quarantineRoleId);
                if (quarantineRole) {
                    console.log(`🔍 Found quarantine role: ${quarantineRole.name}`);
                    yield member.roles.add(quarantineRole, 'AntiCrash: Quarantine role');
                    console.log(`🔒 Quarantine role "${quarantineRole.name}" added to ${member.user.tag}`);
                }
                else {
                    console.log(`❌ Quarantine role with ID ${quarantineRoleId} not found in guild cache`);
                    // Попробуем получить роль через fetch
                    try {
                        const fetchedRole = yield member.guild.roles.fetch(quarantineRoleId);
                        if (fetchedRole) {
                            yield member.roles.add(fetchedRole, 'AntiCrash: Quarantine role');
                            console.log(`🔒 Quarantine role "${fetchedRole.name}" (fetched) added to ${member.user.tag}`);
                        }
                        else {
                            console.log(`❌ Quarantine role with ID ${quarantineRoleId} not found even after fetch`);
                        }
                    }
                    catch (fetchError) {
                        console.log(`❌ Error fetching quarantine role:`, fetchError);
                    }
                }
            }
            catch (error) {
                console.error(`❌ Failed to add quarantine role:`, error);
            }
        }
        else {
            console.log(`ℹ️ No quarantine role specified`);
        }
    }
    catch (e) {
        console.error(`❌ Error clearing roles for ${member.user.tag}:`, e);
    }
});
exports.clearRoles = clearRoles;
