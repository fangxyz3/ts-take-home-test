// Helper utility for transaction management
// @db/sqlite doesn't have built-in transaction helpers, so we create our own

import type { Database } from "@db/sqlite";

export const withTransaction = <T>(
  db: Database,
  fn: () => T,
): T => {
  try {
    db.exec("BEGIN IMMEDIATE TRANSACTION");
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    // Attempt to rollback on any error
    try {
      db.exec("ROLLBACK");
    } catch (rollbackError) {
      // Log rollback errors - this is unusual and indicates a serious problem
      // Could happen if the connection was lost or database is corrupted
      console.error(
        "Failed to rollback transaction:",
        rollbackError instanceof Error ? rollbackError.message : rollbackError,
      );
      // Don't throw here - we want to throw the original error, not the rollback error
    }
    throw error;
  }
};

