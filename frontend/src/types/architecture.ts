export type ArchitectureNodeType =
  | "client"
  | "load-balancer"
  | "api-gateway"
  | "service"
  | "worker"
  | "database"
  | "cache"
  | "queue"
  | "storage"
  | "cdn"
  | "external-api"
  // IoT Studio node types
  | "sensor"
  | "actuator"
  | "iot-gateway"
  | "edge-compute"
  | "mqtt-broker"
  | "digital-twin"
  | "timeseries-db"
  | "stream-engine"
  | "ota-service";

export type ArchitectureEdgeType = "sync" | "async" | "stream";

export interface Position {
  x: number;
  y: number;
}

export interface ArchitectureNode {
  id: string;
  type: ArchitectureNodeType | (string & {});
  category: string;
  name: string;
  technology: string;
  description: string;
  position: Position;
  properties: Record<string, unknown>;
}

export interface ArchitectureEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  type: ArchitectureEdgeType | (string & {});
  properties: Record<string, unknown>;
}

export interface CanvasSettings {
  project_domain?: "software" | "iot";
  viewport?: {
    x: number;
    y: number;
    zoom: number;
  };
  snap_to_grid?: boolean;
  grid_size?: number;
  [key: string]: unknown;
}

export interface ArchitectureDocument {
  schema_version: 1;
  name?: string;
  description?: string;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  canvas_settings: CanvasSettings;
  createdAt?: string;
  updatedAt?: string;
}
