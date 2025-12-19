const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: any) {
    super(message);
    this.name = "ApiError";
  }
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data.error || "Request failed",
      data.details
    );
  }

  return data;
}

export const api = {
  get: <T>(endpoint: string, headers?: HeadersInit) =>
    fetchApi<T>(endpoint, { method: "GET", headers }),
  post: <T>(endpoint: string, body?: any, headers?: HeadersInit) =>
    fetchApi<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
      headers,
    }),
  put: <T>(endpoint: string, body?: any, headers?: HeadersInit) =>
    fetchApi<T>(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
      headers,
    }),
  delete: <T>(endpoint: string, headers?: HeadersInit) =>
    fetchApi<T>(endpoint, { method: "DELETE", headers }),
};
