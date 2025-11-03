// Controller layer - HTTP request/response handling
import type { Context } from "@oak/oak";
import type { InsightsService } from "../../domain/insights/service.ts";
import {
  parseId,
  validateCreateInsightBody,
} from "../../utils/validation.ts";

export class InsightsController {
  constructor(private service: InsightsService) {}

  async list(ctx: Context): Promise<void> {
    const insights = this.service.listInsights();
    // Oak automatically serializes Date objects to ISO strings in JSON
    ctx.response.body = insights;
    ctx.response.status = 200;
    ctx.response.type = "application/json";
  }

  async getById(ctx: Context, idParam: string): Promise<void> {
    const id = parseId(idParam);

    const insight = this.service.getInsightById(id);

    if (insight) {
      ctx.response.body = insight;
      ctx.response.status = 200;
    } else {
      ctx.response.status = 404;
      ctx.response.body = { error: "Insight not found" };
    }
  }

  async create(ctx: Context): Promise<void> {
    let body: unknown;
    try {
      body = await ctx.request.body.json();
    } catch {
      throw new Error("Invalid JSON in request body");
    }

    const validated = validateCreateInsightBody(body);
    const insight = this.service.createInsight(validated);

    ctx.response.body = insight;
    ctx.response.status = 201;
  }

  async delete(ctx: Context, idParam: string): Promise<void> {
    const id = parseId(idParam);

    // Check if exists first (service will throw if not found, but we want to check explicitly)
    const insight = this.service.getInsightById(id);
    if (!insight) {
      throw new Error(`Insight with id ${id} not found`);
    }

    this.service.deleteInsight(id);
    ctx.response.status = 204;
    // For 204 No Content, don't set body - Oak handles this correctly
  }
}
