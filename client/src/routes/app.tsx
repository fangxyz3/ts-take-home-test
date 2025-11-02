import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { Header } from "../components/header/header.tsx";
import { Insights } from "../components/insights/insights.tsx";
import styles from "./app.module.css";
import type { Insight } from "../schemas/insight.ts";
import { Insight as InsightSchema } from "../schemas/insight.ts";

export const App = () => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/insights`);

      if (!response.ok) {
        throw new Error(`Failed to fetch insights: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // Validate response with Zod
      const parsed = z.array(InsightSchema).parse(data);
      setInsights(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch insights";
      setError(message);
      console.error("Error fetching insights:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  return (
    <main className={styles.main}>
      <Header onInsightAdded={fetchInsights} />
      {loading ? (
        <p>Loading insights...</p>
      ) : error ? (
        <p>Error: {error}</p>
      ) : (
        <Insights className={styles.insights} insights={insights} onDelete={fetchInsights} />
      )}
    </main>
  );
};
