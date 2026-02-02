import { Sequelize } from 'sequelize';
import { config } from 'dotenv';
config()

module.exports = new Sequelize(
  {
    dialect: 'sqlite',
    storage: './database.sqlite',
    logging: false
  }
)