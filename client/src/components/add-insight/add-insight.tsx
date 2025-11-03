import { FormEvent, useState } from "react";
import { BRANDS } from "../../lib/consts.ts";
import { insightsApi } from "../../api/endpoints/insights.ts";
import { ApiError } from "../../api/client.ts";
import { Button } from "../button/button.tsx";
import { Modal, type ModalProps } from "../modal/modal.tsx";
import styles from "./add-insight.module.css";

type AddInsightProps = ModalProps & {
  onSuccess?: () => void;
};

export const AddInsight = ({ onSuccess, ...modalProps }: AddInsightProps) => {
  const [brand, setBrand] = useState<number>(BRANDS[0]?.id ?? 1);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!text.trim()) {
      setError("Insight text cannot be empty");
      return;
    }

    setLoading(true);
    try {
      await insightsApi.create({
        brand,
        text: text.trim(),
      });

      // Reset form and close modal
      setText("");
      setBrand(BRANDS[0]?.id ?? 1);
      onSuccess?.();
    } catch (err) {
      let message = "Failed to create insight";
      if (err instanceof ApiError && err.data && typeof err.data === "object" && "error" in err.data) {
        message = String(err.data.error);
      } else if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
      console.error("Error creating insight:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal {...modalProps}>
      <h1 className={styles.heading}>Add a new insight</h1>
      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.field}>
          Brand
          <select
            className={styles["field-input"]}
            value={brand}
            onChange={(e) => setBrand(Number.parseInt(e.target.value, 10))}
            disabled={loading}
          >
            {BRANDS.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          Insight
          <textarea
            className={styles["field-input"]}
            rows={5}
            placeholder="Something insightful..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            required
          />
        </label>
        {error && <p style={{ color: "red", margin: "0.5rem 0" }}>{error}</p>}
        <Button
          className={styles.submit}
          type="submit"
          label={loading ? "Adding..." : "Add insight"}
          disabled={loading}
        />
      </form>
    </Modal>
  );
};
