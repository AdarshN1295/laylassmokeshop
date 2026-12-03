process.env.NODE_ENV = process.env.NODE_ENV || "production";

require("./src/config/loadEnv").loadEnv();
const { registerProcessHandlers, startServer } = require("./src/server");

registerProcessHandlers();
startServer();
