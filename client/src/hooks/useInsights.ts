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
      const parsed = z.array(InsightSchema).parse(data);
      setInsights(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to fetch insights";
      setError(message);
      console.error("Error fetching insights:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  return { insights, loading, error, refetch: fetchInsights };
}
