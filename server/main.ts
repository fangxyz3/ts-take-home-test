// deno-lint-ignore-file no-explicit-any
import { Database } from "@db/sqlite";
import * as oak from "@oak/oak";
import * as path from "@std/path";
import { Port } from "../lib/utils/index.ts";
import listInsights from "./operations/list-insights.ts";
import lookupInsight from "./operations/lookup-insight.ts";
import createInsight from "./operations/create-insight.ts";
import deleteInsight from "./operations/delete-insight.ts";
import * as insightsTable from "./tables/insights.ts";
import {
  parseId,
  validateCreateInsightBody,
} from "./utils/validation.ts";

console.log("Loading configuration");

const env = {
  port: Port.parse(Deno.env.get("SERVER_PORT")),
};

const dbFilePath = path.resolve("tmp", "db.sqlite3");

console.log(`Opening SQLite database at ${dbFilePath}`);

await Deno.mkdir(path.dirname(dbFilePath), { recursive: true });
const db = new Database(dbFilePath);

// Initialize database table (idempotent - safe to run multiple times)
db.exec(insightsTable.createTable);
console.log("Database table initialized");

// Seed with test data (idempotent - only adds if they don't exist)
for (const seedStatement of insightsTable.seedData) {
  db.exec(seedStatement);
}
console.log("Database seeded with test insights");

console.log("Initialising server");

const router = new oak.Router();

router.get("/_health", (ctx) => {
  ctx.response.body = "OK";
  ctx.response.status = 200;
});

router.get("/insights", (ctx) => {
  const result = listInsights({ db });
  // Oak automatically serializes Date objects to ISO strings in JSON
  ctx.response.body = result;
  ctx.response.status = 200;
  ctx.response.type = "application/json";
});

router.get("/insights/:id", (ctx) => {
  try {
    const params = ctx.params as Record<string, any>;
    const id = parseId(params.id);

    const result = lookupInsight({ db, id });

    if (result) {
      ctx.response.body = result;
      ctx.response.status = 200;
    } else {
      ctx.response.status = 404;
      ctx.response.body = { error: "Insight not found" };
    }
  } catch (error) {
    ctx.response.status = 400;
    ctx.response.body = { error: error.message || "Invalid request" };
  }
});

router.post("/insights", async (ctx) => {
  try {
    let body;
    try {
      body = await ctx.request.body.json();
    } catch (parseError) {
      ctx.response.status = 400;
      ctx.response.body = { error: "Invalid JSON in request body" };
      return;
    }

    const validated = validateCreateInsightBody(body);

    const result = createInsight({
      db,
      brand: validated.brand,
      text: validated.text,
    });

    ctx.response.body = result;
    ctx.response.status = 201;
  } catch (error) {
    // Validation errors are 400, database errors are 500
    const message = error instanceof Error ? error.message : "Failed to create insight";
    const status = message.includes("Invalid") ||
        message.includes("Missing") ||
        message.includes("must be") ||
        message.includes("cannot be empty")
      ? 400
      : 500;

    if (status === 500) {
      console.error("Error creating insight:", error);
    }

    ctx.response.status = status;
    ctx.response.body = { error: message };
  }
});

router.delete("/insights/:id", (ctx) => {
  try {
    const params = ctx.params as Record<string, any>;
    const id = parseId(params.id);

    deleteInsight({ db, id });
    ctx.response.status = 204;
  } catch (error) {
    // Validation errors are 400, not found is 404, other errors are 500
    if (error.message.includes("Invalid")) {
      ctx.response.status = 400;
      ctx.response.body = { error: error.message };
    } else if (error.message.includes("not found")) {
      ctx.response.status = 404;
      ctx.response.body = { error: error.message };
    } else {
      console.error("Error deleting insight:", error);
      ctx.response.status = 500;
      ctx.response.body = { error: error.message || "Failed to delete insight" };
    }
  }
});

const app = new oak.Application();

app.use(router.routes());
app.use(router.allowedMethods());

app.listen(env);
console.log(`Started server on port ${env.port}`);
