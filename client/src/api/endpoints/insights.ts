// API endpoints for insights - centralized API calls
import { api } from "../client.ts";
import type { Insight } from "../../schemas/insight.ts";

export type CreateInsightInput = {
  brand: number;
  text: string;
};

export const insightsApi = {
  list: (): Promise<Insight[]> => api.get<Insight[]>("/insights"),

  getById: (id: number): Promise<Insight> =>
    api.get<Insight>(`/insights/${id}`),

  create: (data: CreateInsightInput): Promise<Insight> =>
    api.post<Insight>("/insights", data),

  delete: (id: number): Promise<void> => api.delete(`/insights/${id}`),
};
