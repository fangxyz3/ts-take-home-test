// Service layer - business logic orchestration
import type { Insight } from "../../models/insight.ts";
import type {
  CreateInsightInput,
  InsightsRepository,
} from "./repository.ts";

export class InsightsService {
  constructor(private repository: InsightsRepository) {}

  listInsights(): Insight[] {
    return this.repository.findAll();
  }

  getInsightById(id: number): Insight | null {
    return this.repository.findById(id);
  }

  createInsight(input: CreateInsightInput): Insight {
    // Business logic layer - could add validation, transformations, etc.
    return this.repository.create(input);
  }

  deleteInsight(id: number): void {
    // Business logic layer - could add permission checks, cascading deletes, etc.
    this.repository.delete(id);
  }
}
