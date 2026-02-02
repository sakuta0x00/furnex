"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.jsonDB = void 0;
const { JsonDB } = require('node-json-db');
const { Config } = require('node-json-db/dist/lib/JsonDBConfig.js');
exports.jsonDB = new JsonDB(new Config("settings", true, true, '/'));
