// Input validation utilities for API endpoints

export const parseId = (id: unknown): number => {
  if (typeof id === "string") {
    const parsed = Number.parseInt(id, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  } else if (typeof id === "number" && !Number.isNaN(id) && id > 0) {
    return id;
  }
  throw new Error("Invalid insight ID");
};

export const parseBrand = (brand: unknown): number => {
  if (typeof brand === "string") {
    const parsed = Number.parseInt(brand, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      return parsed;
    }
  } else if (typeof brand === "number" && !Number.isNaN(brand) && brand >= 0) {
    return brand;
  }
  throw new Error("Invalid brand ID: must be a non-negative integer");
};

export const parseText = (text: unknown): string => {
  if (typeof text !== "string") {
    throw new Error("Text must be a string");
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw new Error("Text cannot be empty");
  }
  return trimmed;
};

export type CreateInsightBody = {
  brand: number;
  text: string;
};

export const validateCreateInsightBody = (body: unknown): CreateInsightBody => {
  if (!body || typeof body !== "object") {
    throw new Error("Request body must be an object");
  }

  const obj = body as Record<string, unknown>;

  if (!("brand" in obj)) {
    throw new Error("Missing required field: brand");
  }

  if (!("text" in obj)) {
    throw new Error("Missing required field: text");
  }

  return {
    brand: parseBrand(obj.brand),
    text: parseText(obj.text),
  };
};

