import type { ArchitectureDocument } from "../types/architecture";
import { apiClient } from "./client";

export type ValidationSeverity = "error" | "warning" | "info";

export interface ValidationFinding {
    rule_id: string;
    severity: ValidationSeverity;
    category: string;
    title: string;
    message: string;
    evidence: string;
    recommendation: string;
    affected_node_ids: string[];
    affected_edge_ids: string[];
}

export interface ValidationSummary {
    total: number;
    errors: number;
    warnings: number;
    info: number;
}

export interface ValidateArchitectureResponse {
    valid: boolean;
    summary: ValidationSummary;
    findings: ValidationFinding[];
}

export async function validateArchitecture(
    architectureJson: ArchitectureDocument
): Promise<ValidateArchitectureResponse> {
    const response = await apiClient.post<ValidateArchitectureResponse>(
        "/api/validate",
        { architecture_json: architectureJson }
    );
    return response.data;
}