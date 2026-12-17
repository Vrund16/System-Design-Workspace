import axios from "axios";

const baseURL = (import.meta.env.VITE_API_BASE_URL ?? "").trim();
const WORKSPACE_TOKEN_KEY = "aew:workspace-token:v1";

function fallbackUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getOrCreateWorkspaceToken(): string {
  try {
    const existing = window.localStorage.getItem(WORKSPACE_TOKEN_KEY);
    if (existing && existing.trim().length >= 16) {
      return existing.trim();
    }
    const token =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : fallbackUuid();
    window.localStorage.setItem(WORKSPACE_TOKEN_KEY, token);
    return token;
  } catch {
    return "ephemeral-workspace-session";
  }
}

export const apiClient = axios.create({
  baseURL,
  timeout: 10_000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  config.headers = config.headers ?? {};
  config.headers["X-Workspace-Token"] = getOrCreateWorkspaceToken();
  return config;
});

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
  detail?: string;
}

/**
 * Extract a clear, user-facing message from an Axios or unexpected error
 * without exposing raw stack traces.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const payload = error.response?.data;
    if (payload?.error?.message) {
      return payload.error.message;
    }
    if (typeof payload?.detail === "string" && payload.detail.trim()) {
      return payload.detail;
    }
    if (error.code === "ECONNABORTED") {
      return "Request timed out while contacting the backend service.";
    }
    if (!error.response) {
      return "Unable to reach the backend API. Confirm the server is running.";
    }
    return `${fallback} (HTTP ${error.response.status}).`;
  }
  return fallback;
}