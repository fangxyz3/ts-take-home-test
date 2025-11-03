import { Header } from "../components/header/header.tsx";
import { Insights } from "../components/insights/insights.tsx";
import { useInsights } from "../hooks/useInsights.ts";
import styles from "./app.module.css";

export const App = () => {
  const { insights, loading, error, refetch } = useInsights();

  // Debug logging
  console.log("App rendering - loading:", loading, "error:", error, "insights count:", insights.length);

  return (
    <main className={styles.main}>
      <Header onInsightAdded={refetch} />
      {loading ? (
        <p>Loading insights...</p>
      ) : error ? (
        <p>Error: {error}</p>
      ) : (
        <Insights className={styles.insights} insights={insights} onDelete={refetch} />
      )}
    </main>
  );
};
