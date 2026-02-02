import {GuildMember, PermissionFlagsBits, PermissionResolvable} from "discord.js";

export const clearRoles = async (
  member: GuildMember,
  permissions: Array<PermissionResolvable> = [PermissionFlagsBits.Administrator],
  quarantineRoleId?: string
) => {
  try {
    console.log(`🔧 Clearing roles for ${member.user.tag} (${member.id})`);
    console.log(`🔒 Quarantine role ID: ${quarantineRoleId || 'Not set'}`);
    
    // Сохраняем все текущие роли (кроме @everyone)
    const currentRoles = member.roles.cache.filter(role => role.id !== member.guild.id);
    console.log(`📋 Current roles: ${currentRoles.map(r => r.name).join(', ')}`);
    
    // Снимаем все роли
    await member.roles.set([], 'AntiCrash: Role clearing');
    console.log(`✅ All roles removed from ${member.user.tag}`);
    
    // Если указана роль карантина, выдаем её
    if (quarantineRoleId) {
      try {
        console.log(`🔍 Looking for quarantine role with ID: ${quarantineRoleId}`);
        const quarantineRole = member.guild.roles.cache.get(quarantineRoleId);
        if (quarantineRole) {
          console.log(`🔍 Found quarantine role: ${quarantineRole.name}`);
          await member.roles.add(quarantineRole, 'AntiCrash: Quarantine role');
          console.log(`🔒 Quarantine role "${quarantineRole.name}" added to ${member.user.tag}`);
        } else {
          console.log(`❌ Quarantine role with ID ${quarantineRoleId} not found in guild cache`);
          // Попробуем получить роль через fetch
          try {
            const fetchedRole = await member.guild.roles.fetch(quarantineRoleId);
            if (fetchedRole) {
              await member.roles.add(fetchedRole, 'AntiCrash: Quarantine role');
              console.log(`🔒 Quarantine role "${fetchedRole.name}" (fetched) added to ${member.user.tag}`);
            } else {
              console.log(`❌ Quarantine role with ID ${quarantineRoleId} not found even after fetch`);
            }
          } catch (fetchError) {
            console.log(`❌ Error fetching quarantine role:`, fetchError);
          }
        }
      } catch (error) {
        console.error(`❌ Failed to add quarantine role:`, error);
      }
    } else {
      console.log(`ℹ️ No quarantine role specified`);
    }
    
  } catch (e) {
    console.error(`❌ Error clearing roles for ${member.user.tag}:`, e);
  }
}