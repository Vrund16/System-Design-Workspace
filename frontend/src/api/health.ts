import { apiClient } from "./client";

export interface HealthStatus {
  status: "ok";
  service: string;
  version: string;
  environment: string;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const response = await apiClient.get<HealthStatus>("/api/health");
  return response.data;
}
