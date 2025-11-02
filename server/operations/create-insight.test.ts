import { expect } from "jsr:@std/expect";
import { beforeAll, describe, it } from "jsr:@std/testing/bdd";
import type { Insight } from "$models/insight.ts";
import { withDB } from "../testing.ts";
import createInsight from "./create-insight.ts";

describe("creating insights in the database", () => {
  describe("creating a single insight", () => {
    withDB((fixture) => {
      let result: Insight;
      const beforeCount = 0;

      beforeAll(() => {
        result = createInsight({
          ...fixture,
          brand: 1,
          text: "Test insight text",
        });
      });

      it("returns an insight with an ID", () => {
        expect(result.id).toBeGreaterThan(0);
      });

      it("returns an insight with the correct brand", () => {
        expect(result.brand).toBe(1);
      });

      it("returns an insight with the correct text", () => {
        expect(result.text).toBe("Test insight text");
      });

      it("returns an insight with a createdAt date", () => {
        expect(result.createdAt).toBeInstanceOf(Date);
      });

      it("creates the insight in the database", () => {
        const allInsights = fixture.insights.selectAll();
        expect(allInsights.length).toBe(1);
        expect(allInsights[0].brand).toBe(1);
        expect(allInsights[0].text).toBe("Test insight text");
      });
    });
  });

  describe("creating multiple insights", () => {
    withDB((fixture) => {
      let result1: Insight;
      let result2: Insight;

      beforeAll(() => {
        result1 = createInsight({
          ...fixture,
          brand: 2,
          text: "First insight",
        });
        result2 = createInsight({
          ...fixture,
          brand: 3,
          text: "Second insight",
        });
      });

      it("creates both insights with different IDs", () => {
        expect(result1.id).not.toBe(result2.id);
      });

      it("creates both insights in the database", () => {
        const allInsights = fixture.insights.selectAll();
        expect(allInsights.length).toBe(2);
      });

      it("assigns sequential IDs", () => {
        expect(Math.abs(result2.id - result1.id)).toBe(1);
      });
    });
  });
});

