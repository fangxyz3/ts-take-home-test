// Database initialization and setup
import { Database } from "@db/sqlite";
import * as path from "@std/path";
import type { Config } from "./env.ts";
import * as insightsTable from "../tables/insights.ts";

export async function initializeDatabase(config: Config): Promise<Database> {
  console.log(`Opening SQLite database at ${config.database.path}`);

  // Ensure directory exists
  await Deno.mkdir(path.dirname(config.database.path), { recursive: true });
  const db = new Database(config.database.path);

  // Initialize database table (idempotent - safe to run multiple times)
  db.exec(insightsTable.createTable);
  console.log("Database table initialized");

  // Seed with test data (idempotent - only adds if they don't exist)
  for (const seedStatement of insightsTable.seedData) {
    db.exec(seedStatement);
  }
  console.log("Database seeded with test insights");

  return db;
}
