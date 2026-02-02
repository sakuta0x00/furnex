const { JsonDB } = require('node-json-db');
const { Config } = require('node-json-db/dist/lib/JsonDBConfig.js')

export const jsonDB = new JsonDB(
  new Config(
    "settings",
    true,
    true,
    '/'
  )
);