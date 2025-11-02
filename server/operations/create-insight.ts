import type { Insight } from "$models/insight.ts";
import type { HasDBClient } from "../shared.ts";
import type * as insightsTable from "$tables/insights.ts";
import { withTransaction } from "./_transaction-helper.ts";

type Input = HasDBClient & {
  brand: number;
  text: string;
};

export default (input: Input): Insight => {
  console.log(`Creating insight for brand=${input.brand}`);

  const createdAt = new Date().toISOString();

  // Use transaction for consistency and to ensure atomicity
  // The RETURNING clause is already atomic, but wrapping in transaction
  // provides consistency with other operations and better error handling
  return withTransaction(input.db, () => {
    // Use RETURNING clause to get the inserted row in a single atomic operation
    // This eliminates race conditions - SQLite 3.35.0+ feature (we have 3.46.0)
    const [row] = input.db.sql<insightsTable.Row>`
      INSERT INTO insights (brand, createdAt, text) 
      VALUES (${input.brand}, ${createdAt}, ${input.text})
      RETURNING *
    `;

    if (!row) {
      throw new Error("Failed to create insight");
    }

    const result: Insight = {
      ...row,
      createdAt: new Date(row.createdAt),
    };

    console.log("Insight created successfully:", result);
    return result;
  });
};
