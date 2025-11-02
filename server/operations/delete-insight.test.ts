import { beforeAll, describe, it } from "jsr:@std/testing/bdd";
import { expect } from "jsr:@std/expect";
import { withDB } from "../testing.ts";
import type { Insight } from "$models/insight.ts";
import createInsight from "./create-insight.ts";
import deleteInsight from "./delete-insight.ts";

describe("deleting insights from the database", () => {
  describe("deleting a non-existent insight", () => {
    withDB((fixture) => {
      beforeAll(() => {
        // Try to delete an insight that doesn't exist
        try {
          deleteInsight({ ...fixture, id: 999 });
        } catch (error) {
          // Expected to throw
        }
      });

      it("throws an error when insight not found", () => {
        expect(() => {
          deleteInsight({ ...fixture, id: 999 });
        }).toThrow("Insight with id 999 not found");
      });
    });
  });

  describe("deleting an existing insight", () => {
    withDB((fixture) => {
      let createdInsight: Insight;
      let beforeCount: number;
      let afterCount: number;

      beforeAll(() => {
        // Create an insight first
        createdInsight = createInsight({
          ...fixture,
          brand: 1,
          text: "To be deleted",
        });

        beforeCount = fixture.insights.selectAll().length;

        // Delete the insight
        deleteInsight({ ...fixture, id: createdInsight.id });

        afterCount = fixture.insights.selectAll().length;
      });

      it("removes the insight from the database", () => {
        expect(afterCount).toBe(beforeCount - 1);
      });

      it("does not throw an error", () => {
        expect(afterCount).toBe(0);
      });

      it("deletes the correct insight", () => {
        const remaining = fixture.insights.selectAll();
        expect(remaining.find((i) => i.id === createdInsight.id)).toBeUndefined();
      });
    });
  });

  describe("deleting one of multiple insights", () => {
    withDB((fixture) => {
      let insight1: Insight;
      let insight2: Insight;
      let insight3: Insight;

      beforeAll(() => {
        // Create multiple insights
        insight1 = createInsight({
          ...fixture,
          brand: 1,
          text: "First",
        });
        insight2 = createInsight({
          ...fixture,
          brand: 2,
          text: "Second",
        });
        insight3 = createInsight({
          ...fixture,
          brand: 3,
          text: "Third",
        });

        // Delete the middle one
        deleteInsight({ ...fixture, id: insight2.id });
      });

      it("deletes only the specified insight", () => {
        const remaining = fixture.insights.selectAll();
        expect(remaining.length).toBe(2);
      });

      it("keeps the other insights intact", () => {
        const remaining = fixture.insights.selectAll();
        const ids = remaining.map((i) => i.id);
        expect(ids).toContain(insight1.id);
        expect(ids).toContain(insight3.id);
        expect(ids).not.toContain(insight2.id);
      });
    });
  });
});

