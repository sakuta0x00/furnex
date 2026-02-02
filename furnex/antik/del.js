const sqlite3 = require('sqlite3').verbose();

// Подключение к локальной базе данных SQLite
let db = new sqlite3.Database('./database.sqlite', (err) => {
  if (err) {
    console.error('Ошибка подключения к базе данных:', err.message);
    return;
  }
  console.log('Подключено к базе данных SQLite.');
});

// Удаление всех записей из таблицы ac_violation_log
db.run('DELETE FROM ac_violation_log', function(err) {
  if (err) {
    console.error('Ошибка при удалении записей из ac_violation_log:', err.message);
    return;
  }
  console.log(`Все записи из ac_violation_log удалены. Количество удаленных строк: ${this.changes}`);

  // Удаление всех записей из таблицы ac_violation_log_backup
  db.run('DELETE FROM ac_violation_log_backup', function(err) {
    if (err) {
      console.error('Ошибка при удалении записей из ac_violation_log_backup:', err.message);
      return;
    }
    console.log(`Все записи из ac_violation_log_backup удалены. Количество удаленных строк: ${this.changes}`);

    // Закрытие соединения с базой данных
    db.close((err) => {
      if (err) {
        console.error('Ошибка при закрытии соединения с базой данных:', err.message);
        return;
      }
      console.log('Соединение с базой данных закрыто.');
    });
  });
});
