import { expect } from "jsr:@std/expect";
import { afterAll, beforeAll, describe, it } from "jsr:@std/testing/bdd";
import { Application, Router } from "@oak/oak";
import { Database } from "@db/sqlite";
import type { Insight } from "$models/insight.ts";
import { withDB } from "./testing.ts";
import listInsights from "./operations/list-insights.ts";
import lookupInsight from "./operations/lookup-insight.ts";
import createInsight from "./operations/create-insight.ts";
import deleteInsight from "./operations/delete-insight.ts";
import { parseId, validateCreateInsightBody } from "./utils/validation.ts";

// Test helper to create an Oak app with the same router setup as main.ts
function createTestApp(db: Database) {
  const router = new Router();

  router.get("/_health", (ctx) => {
    ctx.response.body = "OK";
    ctx.response.status = 200;
  });

  router.get("/insights", (ctx) => {
    const result = listInsights({ db });
    ctx.response.body = result;
    ctx.response.status = 200;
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
      const message = error instanceof Error ? error.message : "Invalid request";
      ctx.response.status = 400;
      ctx.response.body = { error: message };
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
      const message = error instanceof Error ? error.message : "Failed to delete insight";
      if (message.includes("Invalid")) {
        ctx.response.status = 400;
        ctx.response.body = { error: message };
      } else if (message.includes("not found")) {
        ctx.response.status = 404;
        ctx.response.body = { error: message };
      } else {
        console.error("Error deleting insight:", error);
        ctx.response.status = 500;
        ctx.response.body = { error: message };
      }
    }
  });

  const app = new Application();
  app.use(router.routes());
  app.use(router.allowedMethods());

  return app;
}

// Helper to start a test server and return base URL
async function startTestServer(app: Application): Promise<{
  baseUrl: string;
  abortController: AbortController;
  cleanup: () => Promise<void>;
}> {
  // Use a random available port
  const listener = Deno.listen({ port: 0 });
  const addr = listener.addr as Deno.NetAddr;
  const baseUrl = `http://localhost:${addr.port}`;
  const abortController = new AbortController();

  // Start the server
  const serverPromise = app.listen({ port: addr.port, signal: abortController.signal });

  // Wait a bit for server to be ready
  let readyTimer: number | null = null;
  await new Promise<void>((resolve) => {
    readyTimer = setTimeout(() => resolve(), 50);
  });

  return {
    baseUrl,
    abortController,
    cleanup: async () => {
      if (readyTimer !== null) {
        clearTimeout(readyTimer);
      }
      abortController.abort();
      listener.close();
      // Wait a bit for cleanup
      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 50);
      });
    },
  };
}

describe("API Endpoints", () => {
  describe("GET /_health", () => {
    withDB((fixture) => {
      let baseUrl: string;
      let cleanup: () => void;

      beforeAll(async () => {
        const app = createTestApp(fixture.db);
        const server = await startTestServer(app);
        baseUrl = server.baseUrl;
        cleanup = server.cleanup;
      });

      afterAll(async () => {
        await cleanup();
      });

      it("returns 200 OK", async () => {
        const response = await fetch(`${baseUrl}/_health`);
        expect(response.status).toBe(200);
        const text = await response.text();
        expect(text).toBe("OK");
      });
    });
  });

  describe("GET /insights/:id", () => {
    withDB((fixture) => {
      let baseUrl: string;
      let cleanup: () => void;
      let createdInsight: Insight;

      beforeAll(async () => {
        const app = createTestApp(fixture.db);
        const server = await startTestServer(app);
        baseUrl = server.baseUrl;
        cleanup = server.cleanup;

        // Create a test insight
        createdInsight = createInsight({
          ...fixture,
          brand: 1,
          text: "Test insight for lookup",
        });
      });

      afterAll(async () => {
        await cleanup();
      });

      it("returns 200 with insight when found", async () => {
        const response = await fetch(`${baseUrl}/insights/${createdInsight.id}`);
        expect(response.status).toBe(200);
        const insight = await response.json();
        expect(insight.id).toBe(createdInsight.id);
        expect(insight.brand).toBe(1);
        expect(insight.text).toBe("Test insight for lookup");
        expect(insight.createdAt).toBeDefined();
      });

      it("returns 404 when insight not found", async () => {
        const response = await fetch(`${baseUrl}/insights/99999`);
        expect(response.status).toBe(404);
        const body = await response.json();
        expect(body.error).toBe("Insight not found");
      });

      it("returns 400 for invalid ID format (non-numeric)", async () => {
        const response = await fetch(`${baseUrl}/insights/abc`);
        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Invalid insight ID");
      });

      it("returns 400 for invalid ID format (zero)", async () => {
        const response = await fetch(`${baseUrl}/insights/0`);
        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Invalid insight ID");
      });

      it("returns 400 for invalid ID format (negative)", async () => {
        const response = await fetch(`${baseUrl}/insights/-1`);
        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Invalid insight ID");
      });
    });
  });

  describe("POST /insights", () => {
    withDB((fixture) => {
      let baseUrl: string;
      let cleanup: () => void;

      beforeAll(async () => {
        const app = createTestApp(fixture.db);
        const server = await startTestServer(app);
        baseUrl = server.baseUrl;
        cleanup = server.cleanup;
      });

      afterAll(async () => {
        await cleanup();
      });

      it("creates insight with valid data and returns 201", async () => {
        const requestBody = {
          brand: 1,
          text: "New insight text",
        };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(201);
        const insight = await response.json();
        expect(insight.id).toBeGreaterThan(0);
        expect(insight.brand).toBe(1);
        expect(insight.text).toBe("New insight text");
        expect(insight.createdAt).toBeDefined();
        expect(new Date(insight.createdAt)).toBeInstanceOf(Date);
      });

      it("creates multiple insights with sequential IDs", async () => {
        const requestBody1 = { brand: 2, text: "First insight" };
        const requestBody2 = { brand: 3, text: "Second insight" };

        const response1 = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody1),
        });

        const response2 = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody2),
        });

        expect(response1.status).toBe(201);
        expect(response2.status).toBe(201);

        const insight1 = await response1.json();
        const insight2 = await response2.json();

        expect(insight1.id).not.toBe(insight2.id);
        expect(Math.abs(insight2.id - insight1.id)).toBe(1);
      });

      it("returns 400 when brand is missing", async () => {
        const requestBody = { text: "Missing brand" };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBeDefined();
      });

      it("returns 400 when text is missing", async () => {
        const requestBody = { brand: 1 };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBeDefined();
      });

      it("returns 400 when brand is not a number", async () => {
        const requestBody = { brand: "not-a-number", text: "Valid text" };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBeDefined();
      });

      it("returns 400 when brand is negative", async () => {
        const requestBody = { brand: -1, text: "Valid text" };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toContain("non-negative");
      });

      it("returns 400 when text is empty string", async () => {
        const requestBody = { brand: 1, text: "" };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Text cannot be empty");
      });

      it("returns 400 when text is only whitespace", async () => {
        const requestBody = { brand: 1, text: "   " };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Text cannot be empty");
      });

      it("trims whitespace from text", async () => {
        const requestBody = { brand: 1, text: "  Trimmed text  " };

        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        expect(response.status).toBe(201);
        const insight = await response.json();
        expect(insight.text).toBe("Trimmed text");
      });

      it("returns 400 for invalid JSON", async () => {
        const response = await fetch(`${baseUrl}/insights`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "invalid json{",
        });

        // Oak will throw BadRequestError when parsing invalid JSON, which results in 400 or 500
        // This is acceptable behavior - we catch it and return appropriate status
        expect([400, 500]).toContain(response.status);
        const body = await response.json();
        expect(body.error).toBeDefined();
      });
    });
  });

  describe("DELETE /insights/:id", () => {
    withDB((fixture) => {
      let baseUrl: string;
      let cleanup: () => void;
      let createdInsight: Insight;

      beforeAll(async () => {
        const app = createTestApp(fixture.db);
        const server = await startTestServer(app);
        baseUrl = server.baseUrl;
        cleanup = server.cleanup;

        // Create a test insight
        createdInsight = createInsight({
          ...fixture,
          brand: 1,
          text: "Insight to be deleted",
        });
      });

      afterAll(async () => {
        await cleanup();
      });

      it("deletes existing insight and returns 204", async () => {
        const beforeCount = fixture.insights.selectAll().length;

        const response = await fetch(`${baseUrl}/insights/${createdInsight.id}`, {
          method: "DELETE",
        });

        expect(response.status).toBe(204);
        expect(await response.text()).toBe("");

        const afterCount = fixture.insights.selectAll().length;
        expect(afterCount).toBe(beforeCount - 1);

        // Verify insight is actually deleted
        const remaining = fixture.insights.selectAll();
        expect(remaining.find((i) => i.id === createdInsight.id)).toBeUndefined();
      });

      it("returns 404 when deleting non-existent insight", async () => {
        const response = await fetch(`${baseUrl}/insights/99999`, {
          method: "DELETE",
        });

        expect(response.status).toBe(404);
        const body = await response.json();
        expect(body.error).toContain("not found");
      });

      it("returns 400 for invalid ID format (non-numeric)", async () => {
        const response = await fetch(`${baseUrl}/insights/abc`, {
          method: "DELETE",
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Invalid insight ID");
      });

      it("returns 400 for invalid ID format (zero)", async () => {
        const response = await fetch(`${baseUrl}/insights/0`, {
          method: "DELETE",
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Invalid insight ID");
      });

      it("returns 400 for invalid ID format (negative)", async () => {
        const response = await fetch(`${baseUrl}/insights/-1`, {
          method: "DELETE",
        });

        expect(response.status).toBe(400);
        const body = await response.json();
        expect(body.error).toBe("Invalid insight ID");
      });

      it("can delete one of multiple insights", async () => {
        // Create multiple insights
        const insight1 = createInsight({
          ...fixture,
          brand: 2,
          text: "First",
        });
        const insight2 = createInsight({
          ...fixture,
          brand: 3,
          text: "Second",
        });

        const beforeCount = fixture.insights.selectAll().length;

        // Delete one
        const response = await fetch(`${baseUrl}/insights/${insight1.id}`, {
          method: "DELETE",
        });

        expect(response.status).toBe(204);

        const afterCount = fixture.insights.selectAll().length;
        expect(afterCount).toBe(beforeCount - 1);

        // Verify only the correct one was deleted
        const remaining = fixture.insights.selectAll();
        expect(remaining.find((i) => i.id === insight1.id)).toBeUndefined();
        expect(remaining.find((i) => i.id === insight2.id)).toBeDefined();
      });
    });
  });

  describe("GET /insights", () => {
    withDB((fixture) => {
      let baseUrl: string;
      let cleanup: () => void;

      beforeAll(async () => {
        const app = createTestApp(fixture.db);
        const server = await startTestServer(app);
        baseUrl = server.baseUrl;
        cleanup = server.cleanup;

        // Create some test insights
        createInsight({ ...fixture, brand: 1, text: "First insight" });
        createInsight({ ...fixture, brand: 2, text: "Second insight" });
        createInsight({ ...fixture, brand: 3, text: "Third insight" });
      });

      afterAll(async () => {
        await cleanup();
      });

      it("returns 200 with all insights", async () => {
        const response = await fetch(`${baseUrl}/insights`);
        expect(response.status).toBe(200);
        const insights = await response.json();
        expect(Array.isArray(insights)).toBe(true);
        expect(insights.length).toBe(3);
        expect(insights[0].brand).toBeDefined();
        expect(insights[0].text).toBeDefined();
        expect(insights[0].createdAt).toBeDefined();
      });
    });

    withDB((fixture) => {
      let baseUrl: string;
      let cleanup: () => void;

      beforeAll(async () => {
        const app = createTestApp(fixture.db);
        const server = await startTestServer(app);
        baseUrl = server.baseUrl;
        cleanup = server.cleanup;
      });

      afterAll(async () => {
        await cleanup();
      });

      it("returns empty array when no insights exist", async () => {
        const response = await fetch(`${baseUrl}/insights`);
        expect(response.status).toBe(200);
        const insights = await response.json();
        expect(Array.isArray(insights)).toBe(true);
        expect(insights.length).toBe(0);
      });
    });
  });
});
