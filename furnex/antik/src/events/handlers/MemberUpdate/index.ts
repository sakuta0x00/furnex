import {Guild, GuildAuditLogsEntry} from "discord.js";
import {HandleTimeout} from "./handleTimeout";
import {handleMemberNicknameUpdate} from "./handleNicknameUpdate";

export const HandleMemberUpdate = async (memberUpdateLog: GuildAuditLogsEntry, guild: Guild) => {
  HandleTimeout(memberUpdateLog, guild).catch(console.error)
  handleMemberNicknameUpdate(memberUpdateLog, guild).catch(console.error)
}