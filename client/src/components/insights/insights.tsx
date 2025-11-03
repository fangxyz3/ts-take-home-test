import { useState } from "react";
import { Trash2Icon } from "lucide-react";
import { insightsApi } from "../../api/endpoints/insights.ts";
import { ApiError } from "../../api/client.ts";
import { cx } from "../../lib/cx.ts";
import styles from "./insights.module.css";
import type { Insight } from "../../schemas/insight.ts";

type InsightsProps = {
  insights: Insight[];
  className?: string;
  onDelete?: () => void;
};

export const Insights = ({ insights, className, onDelete }: InsightsProps) => {
  const [deletingIds, setDeletingIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const deleteInsight = async (id: number) => {
    if (deletingIds.has(id)) return;

    setError(null);
    setDeletingIds((prev) => new Set([...prev, id]));

    try {
      await insightsApi.delete(id);
      onDelete?.();
    } catch (err) {
      let message = "Failed to delete insight";
      if (err instanceof ApiError && err.data && typeof err.data === "object" && "error" in err.data) {
        message = String(err.data.error);
      } else if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
      console.error("Error deleting insight:", err);
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  return (
    <div className={cx(className)}>
      <h1 className={styles.heading}>Insights</h1>
      {error && <p style={{ color: "red", margin: "0.5rem 0" }}>{error}</p>}
      <div className={styles.list}>
        {insights?.length
          ? (
            insights.map(({ id, text, createdAt, brand }) => (
              <div className={styles.insight} key={id}>
                <div className={styles["insight-meta"]}>
                  <span>Brand {brand}</span>
                  <div className={styles["insight-meta-details"]}>
                    <span>{new Date(createdAt).toLocaleString()}</span>
                    <Trash2Icon
                      className={cx(styles["insight-delete"], deletingIds.has(id) && styles.deleting)}
                      onClick={() => deleteInsight(id)}
                      style={{ cursor: deletingIds.has(id) ? "not-allowed" : "pointer", opacity: deletingIds.has(id) ? 0.5 : 1 }}
                      aria-label="Delete insight"
                    />
                  </div>
                </div>
                <p className={styles["insight-content"]}>{text}</p>
              </div>
            ))
          )
          : <p>We have no insight!</p>}
      </div>
    </div>
  );
};
