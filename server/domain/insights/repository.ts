// Repository layer - data access abstraction
import type { Database } from "@db/sqlite";
import type { Insight } from "../../models/insight.ts";
import listInsights from "../../operations/list-insights.ts";
import lookupInsight from "../../operations/lookup-insight.ts";
import createInsight from "../../operations/create-insight.ts";
import deleteInsight from "../../operations/delete-insight.ts";

export type CreateInsightInput = {
  brand: number;
  text: string;
};

export class InsightsRepository {
  constructor(private db: Database) {}

  findAll(): Insight[] {
    return listInsights({ db: this.db });
  }

  findById(id: number): Insight | null {
    return lookupInsight({ db: this.db, id }) ?? null;
  }

  create(input: CreateInsightInput): Insight {
    return createInsight({
      db: this.db,
      brand: input.brand,
      text: input.text,
    });
  }

  delete(id: number): void {
    deleteInsight({ db: this.db, id });
  }
}
