import type { HasDBClient } from "../shared.ts";
import { withTransaction } from "./_transaction-helper.ts";

type Input = HasDBClient & {
  id: number;
};

export default (input: Input): void => {
  console.log(`Deleting insight with id=${input.id}`);

  // Use a transaction helper to make check-and-delete atomic
  // This prevents race conditions when multiple requests try to delete the same insight
  // @db/sqlite doesn't have built-in transaction helpers, so we use our own utility
  withTransaction(input.db, () => {
    // Check if insight exists within the transaction
    const [existing] = input.db
      .sql`SELECT id FROM insights WHERE id = ${input.id} LIMIT 1`;

    if (!existing) {
      throw new Error(`Insight with id ${input.id} not found`);
    }

    // Delete the insight within the transaction
    input.db.exec(`DELETE FROM insights WHERE id = ${input.id}`);
  });

  console.log(`Insight ${input.id} deleted successfully`);
};

