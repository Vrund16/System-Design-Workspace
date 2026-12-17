import { apiClient } from "./client";

export interface CatalogTemplate {
    id: string;
    type: string;
    category: string;
    name: string;
    technology: string;
    description: string;
    icon: string;
}

export interface CatalogListResponse {
    templates: CatalogTemplate[];
    total: number;
}

export async function listCatalogTemplates(params?: {
    category?: string;
    q?: string;
}): Promise<CatalogTemplate[]> {
    const response = await apiClient.get<CatalogListResponse>(
        "/api/catalog/templates",
        { params }
    );
    return response.data.templates;
}