"use strict";
// Временно отключено из-за проблем с sqlite3
/*
const {Model, DataTypes} = require("sequelize");
const sequelize = require("../db");
*/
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
    create: (data) => __awaiter(void 0, void 0, void 0, function* () {
        console.log('📝 Log (disabled):', data.type, '| User:', data.userid, '| Guild:', data.guild_id);
        return Promise.resolve();
    }),
    count: () => __awaiter(void 0, void 0, void 0, function* () { return 0; }),
    findAll: () => __awaiter(void 0, void 0, void 0, function* () { return []; }),
    sync: () => __awaiter(void 0, void 0, void 0, function* () { return Promise.resolve(); })
};
exports.default = ViolationLog;
