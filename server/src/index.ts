import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { loadEnvFile } from "./env.js";

loadEnvFile();

const config = loadConfig();
const app = createApp();

const server = app.listen(config.port, () => {
  const addr = server.address();
  const actualPort = typeof addr === "object" && addr ? addr.port : config.port;
  console.log(`CompileBRO backend listening on http://localhost:${actualPort}`);
});
