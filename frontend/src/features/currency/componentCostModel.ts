import type { ArchitectureNode } from "../../types/architecture";

export interface ComponentCostBreakdown {
    purchasingCostUsd: number;
    operatingCostUsd: number;
    maintenanceCostUsd: number;
    totalMonthlyCostUsd: number;
    isPurchasingAuto: boolean;
    isOperatingAuto: boolean;
    isMaintenanceAuto: boolean;
}

const DEFAULT_BASE_OPERATING_USD: Record<string, number> = {
    actor: 0,
    gateway: 45,
    network: 40,
    service: 65,
    compute: 65,
    worker: 55,
    serverless: 30,
    cache: 85,
    database: 140,
    storage: 45,
    queue: 75,
    streaming: 120,
    security: 50,
    observability: 60,
    external: 35,
};

function getTemplateBaseOperatingUsd(node: ArchitectureNode): number {
    const tpl =
        typeof node.properties?.template_id === "string"
            ? node.properties.template_id.toLowerCase()
            : "";
    const typeKey = (node.type || "").toLowerCase();
    const catKey = (node.category || "").toLowerCase();

    if (tpl.includes("user") || typeKey === "actor") return 0;
    if (tpl.includes("kubernetes") || tpl.includes("eks")) return 220;
    if (tpl.includes("kafka") || tpl.includes("streaming")) return 180;
    if (tpl.includes("elasticsearch") || tpl.includes("search")) return 165;
    if (tpl.includes("warehouse") || tpl.includes("analytics")) return 260;
    if (
        tpl.includes("postgres") ||
        tpl.includes("mysql") ||
        typeKey === "database"
    ) {
        return 145;
    }
    if (tpl.includes("redis") || typeKey === "cache") return 85;
    if (tpl.includes("cdn") || tpl.includes("waf")) return 55;
    if (tpl.includes("gateway") || tpl.includes("load-balancer")) return 48;

    return (
        DEFAULT_BASE_OPERATING_USD[typeKey] ??
        DEFAULT_BASE_OPERATING_USD[catKey] ??
        65
    );
}

/**
 * Computes Purchasing (amortized CapEx/setup), Operating (compute & traffic OpEx),
 * and Maintenance (upkeep/patching/support) monthly USD costs up to 3 decimal places.
 */
export function resolveComponentCostBreakdown(
    node: ArchitectureNode,
    incomingRps = 0
): ComponentCostBreakdown {
    const props = node.properties ?? {};
    const replicas = Math.max(1, Number(props.replicas ?? 1) || 1);
    const maxCapacityRps = Math.max(
        100,
        Number(props.max_capacity_rps ?? 1000) || 1000
    );

    const isPurchasingAuto = props.cost_purchasing_auto !== false;
    const isOperatingAuto = props.cost_operating_auto !== false;
    const isMaintenanceAuto = props.cost_maintenance_auto !== false;

    const baseOperating = getTemplateBaseOperatingUsd(node);
    const capacityFactor = Math.max(0.75, maxCapacityRps / 1000);
    const effectiveTrafficRps = Math.min(
        Math.max(0, incomingRps),
        maxCapacityRps * replicas
    );
    const trafficSurcharge = effectiveTrafficRps * 0.015;

    const autoOperatingUsd =
        baseOperating === 0
            ? 0
            : Number(
                (baseOperating * replicas * capacityFactor + trafficSurcharge).toFixed(
                    3
                )
            );

    const operatingCostUsd = isOperatingAuto
        ? autoOperatingUsd
        : Number(
            Math.max(
                0,
                Number(props.cost_operating_usd ?? autoOperatingUsd) || 0
            ).toFixed(3)
        );

    const autoPurchasingUsd =
        baseOperating === 0
            ? 0
            : Number((baseOperating * 0.25 * replicas).toFixed(3));

    const purchasingCostUsd = isPurchasingAuto
        ? autoPurchasingUsd
        : Number(
            Math.max(
                0,
                Number(props.cost_purchasing_usd ?? autoPurchasingUsd) || 0
            ).toFixed(3)
        );

    const autoMaintenanceUsd =
        operatingCostUsd === 0 ? 0 : Number((operatingCostUsd * 0.18).toFixed(3));

    const maintenanceCostUsd = isMaintenanceAuto
        ? autoMaintenanceUsd
        : Number(
            Math.max(
                0,
                Number(props.cost_maintenance_usd ?? autoMaintenanceUsd) || 0
            ).toFixed(3)
        );

    const totalMonthlyCostUsd = Number(
        (purchasingCostUsd + operatingCostUsd + maintenanceCostUsd).toFixed(3)
    );

    return {
        purchasingCostUsd,
        operatingCostUsd,
        maintenanceCostUsd,
        totalMonthlyCostUsd,
        isPurchasingAuto,
        isOperatingAuto,
        isMaintenanceAuto,
    };
}