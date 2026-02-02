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
exports.createLog = void 0;
// Временная заглушка для логирования вместо ViolationLog
const createLog = (data) => __awaiter(void 0, void 0, void 0, function* () {
    // Просто выводим в консоль вместо записи в базу данных
    console.log('📝 Log:', data.type, '| User:', data.userid, '| Guild:', data.guild_id);
    return Promise.resolve();
});
exports.createLog = createLog;
