// Configuration management - centralized environment variable parsing
import * as path from "@std/path";
import { Port } from "../../lib/utils/index.ts";

export type Config = {
  server: {
    port: number;
  };
  database: {
    path: string;
  };
};

export function loadConfig(): Config {
  return {
    server: {
      port: Port.parse(Deno.env.get("SERVER_PORT") ?? "8080"),
    },
    database: {
      path: path.resolve(
        Deno.env.get("DB_PATH") ?? "tmp/db.sqlite3",
      ),
    },
  };
}
