"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const events_1 = require("events");
const request_1 = __importDefault(require("request"));
class VanityClient extends events_1.EventEmitter {
    constructor(token, guildID, log = true) {
        super();
        if (!token)
            throw new SyntaxError("Please Specify a Self Token!");
        this.token = token;
        this.guildID = guildID;
        this.log = log;
        if (typeof log !== "boolean")
            throw new SyntaxError("Log Must Be True or False!");
        if (log) {
            console.log("\x1b[31m", "NPM => https://www.npmjs.com/package/discord-url", "\x1b[0m", "\x1b[36m", "Support => https://discord.gg/luppux", "\x1b[0m");
        }
    }
    setVanityURL(url) {
        const headers = {
            "authorization": this.token,
            "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/96.0.4664.110 Safari/537.36"
        };
        const payload = { "code": url };
        request_1.default.patch({
            url: `https://discord.com/api/v10/guilds/${this.guildID}/vanity-url`,
            headers: headers,
            json: payload
        }, (error, response, body) => {
            if (response.statusCode === 200) {
                let obj = {
                    vanityURL: url,
                    guildID: this.guildID
                };
                this.emit('VanitySuccess', obj);
            }
            else {
                let obj = {
                    error: response.body.message
                };
                this.emit('VanityError', obj);
            }
        });
    }
}
exports.default = VanityClient;
