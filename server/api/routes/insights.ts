// Route definitions for insights endpoints
import { Router } from "@oak/oak";
import { InsightsController } from "../controllers/insights.controller.ts";

export function createInsightsRoutes(
  controller: InsightsController,
): Router {
  const router = new Router();

  router.get("/insights", async (ctx) => {
    await controller.list(ctx);
  });

  router.get("/insights/:id", async (ctx) => {
    // Extract params from route - Oak makes them available as ctx.params
    const params = ctx.params as Record<string, string>;
    await controller.getById(ctx, params.id);
  });

  router.post("/insights", async (ctx) => {
    await controller.create(ctx);
  });

  router.delete("/insights/:id", async (ctx) => {
    // Extract params from route - Oak makes them available as ctx.params
    const params = ctx.params as Record<string, string>;
    await controller.delete(ctx, params.id);
  });

  return router;
}
