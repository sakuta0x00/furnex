// Временная заглушка для логирования вместо ViolationLog
export const createLog = async (data: any) => {
  // Просто выводим в консоль вместо записи в базу данных
  console.log('📝 Log:', data.type, '| User:', data.userid, '| Guild:', data.guild_id);
  return Promise.resolve();
};