// Main entry point - thin orchestration layer
import { loadConfig } from "./config/env.ts";
import { initializeDatabase } from "./config/database.ts";
import { createApp } from "./api/app.ts";

console.log("Loading configuration");
const config = loadConfig();

const db = await initializeDatabase(config);

const app = createApp(db, config);

app.listen({ port: config.server.port });
console.log(`Started server on port ${config.server.port}`);
