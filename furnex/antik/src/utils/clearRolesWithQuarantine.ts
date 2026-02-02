import { GuildMember, PermissionResolvable } from "discord.js";
import { clearRoles } from "./clearRoles";
import { jsonDB } from "../jsondb";

export const clearRolesWithQuarantine = async (
  member: GuildMember,
  permissions: Array<PermissionResolvable>,
  guildId: string
) => {
  console.log(`🔧 clearRolesWithQuarantine called for ${member.user.tag} in guild ${guildId}`);
  
  // Получаем ID роли карантина из настроек
  let quarantineRoleId: string | null = null;
  try {
    quarantineRoleId = await jsonDB.getData(`/${guildId}/quarantineRole`);
    console.log(`🔍 Retrieved quarantine role ID from DB: ${quarantineRoleId}`);
  } catch (e) {
    console.log(`⚠️ No quarantine role set for guild ${guildId}:`, e);
  }
  
  await clearRoles(member, permissions, quarantineRoleId || undefined);
  
  const result = quarantineRoleId ? "Снятие ролей + карантин" : "Снятие ролей";
  console.log(`✅ clearRolesWithQuarantine result: ${result}`);
  return result;
};