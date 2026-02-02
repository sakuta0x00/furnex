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
exports.HandleMemberUpdate = void 0;
const handleTimeout_1 = require("./handleTimeout");
const handleNicknameUpdate_1 = require("./handleNicknameUpdate");
const HandleMemberUpdate = (memberUpdateLog, guild) => __awaiter(void 0, void 0, void 0, function* () {
    (0, handleTimeout_1.HandleTimeout)(memberUpdateLog, guild).catch(console.error);
    (0, handleNicknameUpdate_1.handleMemberNicknameUpdate)(memberUpdateLog, guild).catch(console.error);
});
exports.HandleMemberUpdate = HandleMemberUpdate;
