// Centralized API client - handles all HTTP communication
export class ApiError extends Error {
  constructor(
    public status: number,
    public data?: unknown,
  ) {
    super(`API request failed with status ${status}`);
    this.name = "ApiError";
  }
}

class ApiClient {
  private baseUrl = "/api";

  async get<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        error: `Request failed: ${response.statusText}`,
      }));
      throw new ApiError(response.status, errorData);
    }
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return response.json();
    }
    // Handle non-JSON responses
    const text = await response.text();
    throw new ApiError(response.status, { error: `Expected JSON but got: ${text}` });
  }

  async post<T>(path: string, data: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        error: `Request failed: ${response.statusText}`,
      }));
      throw new ApiError(response.status, errorData);
    }
    return response.json();
  }

  async delete(path: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        error: `Request failed: ${response.statusText}`,
      }));
      throw new ApiError(response.status, errorData);
    }
  }
}

export const api = new ApiClient();
