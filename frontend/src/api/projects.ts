import type { ArchitectureDocument } from "../types/architecture";
import { apiClient } from "./client";

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  node_count: number;
  edge_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string;
  architecture_json: ArchitectureDocument;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  architecture_json?: ArchitectureDocument;
}

interface ProjectListResponse {
  projects: ProjectSummary[];
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const response = await apiClient.get<ProjectListResponse>("/api/projects");
  return response.data.projects;
}

export async function createProject(
  payload: ProjectCreatePayload
): Promise<ProjectDetail> {
  const response = await apiClient.post<ProjectDetail>("/api/projects", payload);
  return response.data;
}

export async function getProject(projectId: string): Promise<ProjectDetail> {
  const response = await apiClient.get<ProjectDetail>(
    `/api/projects/${encodeURIComponent(projectId)}`
  );
  return response.data;
}

export async function updateProject(
  projectId: string,
  payload: ProjectUpdatePayload
): Promise<ProjectDetail> {
  const response = await apiClient.put<ProjectDetail>(
    `/api/projects/${encodeURIComponent(projectId)}`,
    payload
  );
  return response.data;
}

export async function deleteProject(projectId: string): Promise<void> {
  await apiClient.delete(`/api/projects/${encodeURIComponent(projectId)}`);
}
