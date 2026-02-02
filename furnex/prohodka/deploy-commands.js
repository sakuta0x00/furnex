const { REST, Routes } = require('discord.js');
require('dotenv').config();

const commands = [
    {
        name: 'setup',
        description: 'Отправить embed с заявками на сервер',
    },
];

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('Начинаю регистрацию команд...');

        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands },
        );

        console.log('✅ Команды успешно зарегистрированы!');
    } catch (error) {
        console.error('Ошибка при регистрации команд:', error);
    }
})();