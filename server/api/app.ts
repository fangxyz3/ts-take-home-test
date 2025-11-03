// Application setup - creates and configures the Oak application
import { Application } from "@oak/oak";
import type { Database } from "@db/sqlite";
import type { Config } from "../config/env.ts";
import { InsightsRepository } from "../domain/insights/repository.ts";
import { InsightsService } from "../domain/insights/service.ts";
import { InsightsController } from "./controllers/insights.controller.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { createInsightsRoutes } from "./routes/insights.ts";

export function createApp(db: Database, config: Config): Application {
  console.log("Initialising server");

  // Dependency injection - wire up the layers
  const repository = new InsightsRepository(db);
  const service = new InsightsService(repository);
  const controller = new InsightsController(service);

  // Create application
  const app = new Application();

  // Add error handling middleware first (must be before routes)
  app.use(errorHandler());

  // Health check route (simple, no need for controller)
  app.use(async (ctx, next) => {
    if (ctx.request.url.pathname === "/_health") {
      ctx.response.body = "OK";
      ctx.response.status = 200;
      return;
    }
    await next();
  });

  // Register routes
  const insightsRouter = createInsightsRoutes(controller);
  app.use(insightsRouter.routes());
  app.use(insightsRouter.allowedMethods());

  return app;
}
