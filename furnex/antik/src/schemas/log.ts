// Временно отключено из-за проблем с sqlite3
/*
const {Model, DataTypes} = require("sequelize");
const sequelize = require("../db");
*/

export type LogAttributes = {
  id: number,
  userid: string,
  target_id: string,
  event: string,
  type: string,
  message: string,
  guild_id: string,
  createdAt: Date,
  updatedAt: Date,
};

/*
class ViolationLog extends Model<LogAttributes> {
  declare id: number;
  declare userid: string;
  declare target_id: string;
  declare event: string;
  declare type: string;
  declare message: string;
  declare guild_id: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

ViolationLog.init({
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  userid: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  target_id: DataTypes.BIGINT,
  event: DataTypes.STRING,
  type: {
    type: DataTypes.STRING,
    allowNull: false
  },
  message: {
    type: DataTypes.STRING,
    allowNull: false
  },
  guild_id: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
}, {
  sequelize,
  tableName: 'ac_violation_log',
})
*/

// Заглушка для ViolationLog
const ViolationLog = {
  create: async (data: any) => {
    console.log('📝 Log (disabled):', data.type, '| User:', data.userid, '| Guild:', data.guild_id);
    return Promise.resolve();
  },
  count: async () => 0,
  findAll: async () => [],
  sync: async () => Promise.resolve()
};

export default ViolationLog;
