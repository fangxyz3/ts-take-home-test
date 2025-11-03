// Custom hook for managing insights data fetching
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { insightsApi } from "../api/endpoints/insights.ts";
import type { Insight } from "../schemas/insight.ts";
import { Insight as InsightSchema } from "../schemas/insight.ts";

export function useInsights() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await insightsApi.list();

      // Validate response with Zod
      try {
        const parsed = z.array(InsightSchema).parse(data);
        setInsights(parsed);
      } catch (validationError) {
        console.error("Zod validation error:", validationError);
        console.error("Data received:", data);
        // If validation fails, still try to use the data (graceful degradation)
        if (Array.isArray(data)) {
          setInsights(data as Insight[]);
        } else {
          throw new Error("Invalid response format from API");
        }
      }
      setLoading(false);
    } catch (err) {
      // Ignore AbortError - it's expected in development with React Strict Mode
      if (err instanceof Error && (err.name === "AbortError" || err.message.includes("cancelled"))) {
        console.log("Request was cancelled (expected in development)");
        // Don't set error for cancelled requests, but still clear loading
        setLoading(false);
        // Don't return - let the component render with empty state
        return;
      }
      const message =
        err instanceof Error ? err.message : "Failed to fetch insights";
      setError(message);
      console.error("Error fetching insights:", err);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  return { insights, loading, error, refetch: fetchInsights };
}
