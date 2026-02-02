"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("../functions");
// const sequelize = require("../db");
// import ViolationLog from "../schemas/log";
module.exports = () => {
    // Временно отключаем базу данных Sequelize
    console.log((0, functions_1.color)("text", `🍃 Database connection ${(0, functions_1.color)("variable", "disabled")} (using JSON DB only)`));
    // sequelize.authenticate()
    //   .then(async () => {
    //     console.log(color("text",`🍃 Database connection has been ${color("variable", "established")}, models are customized`))
    //     await ViolationLog.sync({alter: true})
    //     console.log(color("text",`🌐 Model ${color("variable", ViolationLog.name)} connected`))
    //   })
    //   .catch((e: Error) => {
    //     console.log(e)
    //     console.log(color("text",`🍃 Database connection has been ${color("error", "failed.")}`))
    //   })
};
