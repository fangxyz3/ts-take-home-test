// Centralized error handling middleware
import type { Context, Middleware } from "@oak/oak";

export function errorHandler(): Middleware {
  return async (ctx: Context, next: () => Promise<unknown>) => {
    try {
      await next();
    } catch (error) {
      const status = determineStatus(error);
      const message = sanitizeErrorMessage(error);

      ctx.response.status = status;
      ctx.response.body = { error: message };

      if (status >= 500) {
        console.error("Server error:", error);
      }
    }
  };
}

function determineStatus(error: unknown): number {
  if (!(error instanceof Error)) {
    return 500;
  }

  const message = error.message;

  // Validation errors
  if (
    message.includes("Invalid") ||
    message.includes("Missing") ||
    message.includes("must be") ||
    message.includes("cannot be empty") ||
    message.includes("Request body must be")
  ) {
    return 400;
  }

  // Not found errors
  if (message.includes("not found")) {
    return 404;
  }

  // Default to 500 for unknown errors
  return 500;
}

function sanitizeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected error occurred";
}
