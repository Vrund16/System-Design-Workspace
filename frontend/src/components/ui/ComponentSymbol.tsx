import {
    Activity,
    AppWindow,
    BellRing,
    Bluetooth,
    Box,
    Boxes,
    Camera,
    Cloud,
    Cpu,
    Database,
    Droplets,
    Fingerprint,
    Flame,
    Gauge,
    Globe,
    HardDrive,
    KeyRound,
    Layers,
    Mic,
    Navigation,
    Network,
    Nfc,
    Radar,
    Radio,
    RefreshCw,
    Router,
    Scale,
    ScanLine,
    Server,
    ShieldCheck,
    Sun,
    Thermometer,
    ToggleRight,
    Waypoints,
    Wind,
    Workflow,
    Zap,
    type LucideIcon,
} from "lucide-react";

export interface SymbolSpec {
    icon: LucideIcon;
    bgClass: string;
    textClass: string;
    borderClass: string;
    accentHex: string;
    label: string;
}

const DEFAULT_SPEC: SymbolSpec = {
    icon: Box,
    bgClass: "bg-slate-100",
    textClass: "text-slate-700",
    borderClass: "border-slate-200",
    accentHex: "#475569",
    label: "Component",
};

export function resolveComponentSymbol(
    categoryOrKind?: string,
    name?: string,
    tech?: string
): SymbolSpec {
    const key = `${categoryOrKind ?? ""} ${name ?? ""} ${tech ?? ""}`
        .toLowerCase()
        .trim();

    // 1. IR, PIR, Proximity & Time-of-Flight Sensors
    if (
        /\bir\b/.test(key) ||
        key.includes("infrared") ||
        key.includes("pir") ||
        key.includes("proximity") ||
        key.includes("tof") ||
        key.includes("time-of-flight") ||
        key.includes("ultrasonic") ||
        key.includes("break-beam")
    ) {
        return {
            icon: ScanLine,
            bgClass: "bg-pink-50",
            textClass: "text-pink-600",
            borderClass: "border-pink-200",
            accentHex: "#db2777",
            label: "IR / Proximity Sensor",
        };
    }

    // 2. Camera, Vision & Optical Modules
    if (
        key.includes("camera") ||
        key.includes("cam") ||
        key.includes("vision") ||
        key.includes("optical") ||
        key.includes("ov2640") ||
        key.includes("ov5640") ||
        key.includes("imx") ||
        key.includes("rtsp")
    ) {
        return {
            icon: Camera,
            bgClass: "bg-indigo-50",
            textClass: "text-indigo-600",
            borderClass: "border-indigo-200",
            accentHex: "#4f46e5",
            label: "Camera / Vision Module",
        };
    }

    // 3. LiDAR, Radar & mmWave Sensors
    if (
        key.includes("lidar") ||
        key.includes("radar") ||
        key.includes("mmwave") ||
        key.includes("occupancy")
    ) {
        return {
            icon: Radar,
            bgClass: "bg-violet-50",
            textClass: "text-violet-700",
            borderClass: "border-violet-200",
            accentHex: "#6d28d9",
            label: "LiDAR / mmWave Radar",
        };
    }

    // 4. RFID, NFC & Asset Tag Readers
    if (
        key.includes("rfid") ||
        key.includes("nfc") ||
        key.includes("uhf") ||
        key.includes("mifare") ||
        key.includes("tag reader")
    ) {
        return {
            icon: Nfc,
            bgClass: "bg-cyan-50",
            textClass: "text-cyan-700",
            borderClass: "border-cyan-200",
            accentHex: "#0e7490",
            label: "RFID / NFC Reader",
        };
    }

    // 5. Biometric & Access Control
    if (
        key.includes("biometric") ||
        key.includes("fingerprint") ||
        key.includes("access control") ||
        key.includes("smart lock") ||
        key.includes("turnstile")
    ) {
        return {
            icon: Fingerprint,
            bgClass: "bg-rose-50",
            textClass: "text-rose-700",
            borderClass: "border-rose-200",
            accentHex: "#be123c",
            label: "Biometric / Access",
        };
    }

    // 6. Audio, Acoustic & Ultrasonic Leak Detectors
    if (
        key.includes("acoustic") ||
        key.includes("microphone") ||
        key.includes("audio") ||
        key.includes("sound") ||
        key.includes("decibel")
    ) {
        return {
            icon: Mic,
            bgClass: "bg-fuchsia-50",
            textClass: "text-fuchsia-700",
            borderClass: "border-fuchsia-200",
            accentHex: "#a21caf",
            label: "Acoustic / Audio Sensor",
        };
    }

    // 7. Light, Lux, Solar & UV Sensors
    if (
        key.includes("lux") ||
        key.includes("ambient light") ||
        key.includes("solar") ||
        key.includes("irradiance") ||
        key.includes("uv") ||
        key.includes("photodiode")
    ) {
        return {
            icon: Sun,
            bgClass: "bg-yellow-50",
            textClass: "text-yellow-700",
            borderClass: "border-yellow-200",
            accentHex: "#a16207",
            label: "Light / Solar Sensor",
        };
    }

    // 8. Wind, Airflow, HVAC & Differential Pressure
    if (
        key.includes("wind") ||
        key.includes("anemometer") ||
        key.includes("airflow") ||
        key.includes("hvac") ||
        key.includes("damper") ||
        key.includes("barometric")
    ) {
        return {
            icon: Wind,
            bgClass: "bg-sky-50",
            textClass: "text-sky-700",
            borderClass: "border-sky-200",
            accentHex: "#0369a1",
            label: "Airflow / Weather",
        };
    }

    // 9. Temperature, Humidity & Cold-Chain
    if (
        key.includes("temp") ||
        key.includes("humidity") ||
        key.includes("thermal") ||
        key.includes("cold-chain") ||
        key.includes("thermocouple") ||
        key.includes("rtd")
    ) {
        return {
            icon: Thermometer,
            bgClass: "bg-amber-50",
            textClass: "text-amber-600",
            borderClass: "border-amber-200",
            accentHex: "#d97706",
            label: "Thermal / Humidity Sensor",
        };
    }

    // 10. Vibration, IMU, Strain & Structural Health
    if (
        key.includes("vibration") ||
        key.includes("seismic") ||
        key.includes("accelerometer") ||
        key.includes("imu") ||
        key.includes("gyro") ||
        key.includes("strain")
    ) {
        return {
            icon: Activity,
            bgClass: "bg-rose-50",
            textClass: "text-rose-600",
            borderClass: "border-rose-200",
            accentHex: "#e11d48",
            label: "Vibration / IMU Sensor",
        };
    }

    // 11. Water, Flow, Soil Moisture & Level
    if (
        key.includes("water") ||
        key.includes("flow") ||
        key.includes("liquid") ||
        key.includes("moisture") ||
        key.includes("soil") ||
        key.includes("level") ||
        key.includes("ph") ||
        key.includes("turbidity")
    ) {
        return {
            icon: Droplets,
            bgClass: "bg-blue-50",
            textClass: "text-blue-600",
            borderClass: "border-blue-200",
            accentHex: "#2563eb",
            label: "Fluid / Water Sensor",
        };
    }

    // 12. Energy, Smart Meters, EV Chargers & Power
    if (
        key.includes("energy") ||
        key.includes("power") ||
        key.includes("voltage") ||
        key.includes("current") ||
        key.includes("smart meter") ||
        key.includes("charger") ||
        key.includes("evse") ||
        key.includes("breaker") ||
        key.includes("grid")
    ) {
        return {
            icon: Zap,
            bgClass: "bg-amber-50",
            textClass: "text-amber-700",
            borderClass: "border-amber-300",
            accentHex: "#b45309",
            label: "Power / Energy Meter",
        };
    }

    // 13. Gas, Smoke, CO2, VOC & Fire
    if (
        key.includes("gas") ||
        key.includes("smoke") ||
        key.includes("co2") ||
        key.includes("voc") ||
        key.includes("air quality") ||
        key.includes("fire") ||
        key.includes("methane")
    ) {
        return {
            icon: Flame,
            bgClass: "bg-orange-50",
            textClass: "text-orange-600",
            borderClass: "border-orange-200",
            accentHex: "#ea580c",
            label: "Gas / Air Quality",
        };
    }

    // 14. GPS, GNSS & Fleet Asset Trackers
    if (
        key.includes("gps") ||
        key.includes("gnss") ||
        key.includes("tracker") ||
        key.includes("fleet") ||
        key.includes("geofence")
    ) {
        return {
            icon: Navigation,
            bgClass: "bg-emerald-50",
            textClass: "text-emerald-700",
            borderClass: "border-emerald-200",
            accentHex: "#047857",
            label: "GNSS / GPS Tracker",
        };
    }

    // 15. BLE / Zigbee / Thread Mesh Beacons
    if (
        key.includes("ble") ||
        key.includes("bluetooth") ||
        key.includes("ibeacon") ||
        key.includes("zigbee") ||
        key.includes("thread") ||
        key.includes("matter")
    ) {
        return {
            icon: Bluetooth,
            bgClass: "bg-indigo-50",
            textClass: "text-indigo-700",
            borderClass: "border-indigo-200",
            accentHex: "#4338ca",
            label: "BLE / Mesh Node",
        };
    }

    // 16. LoRaWAN / Cellular LPWAN Radios
    if (
        key.includes("lorawan") ||
        key.includes("lora") ||
        key.includes("nb-iot") ||
        key.includes("lte-m") ||
        key.includes("5g")
    ) {
        return {
            icon: Radio,
            bgClass: "bg-teal-50",
            textClass: "text-teal-600",
            borderClass: "border-teal-200",
            accentHex: "#0d9488",
            label: "LPWAN / Cellular Radio",
        };
    }

    // 17. Actuators, Valves, Relays, Motors & VFD
    if (
        key.includes("actuator") ||
        key.includes("relay") ||
        key.includes("valve") ||
        key.includes("motor") ||
        key.includes("vfd") ||
        key.includes("servo") ||
        key.includes("solenoid")
    ) {
        return {
            icon: ToggleRight,
            bgClass: "bg-orange-50",
            textClass: "text-orange-700",
            borderClass: "border-orange-200",
            accentHex: "#c2410c",
            label: "Actuator / Valve / Relay",
        };
    }

    // 18. Generic IoT Sensor Fallback
    if (key.includes("sensor")) {
        return {
            icon: Gauge,
            bgClass: "bg-emerald-50",
            textClass: "text-emerald-600",
            borderClass: "border-emerald-200",
            accentHex: "#059669",
            label: "IoT Sensor",
        };
    }

    // 19. IoT Gateways, Concentrators & Industrial Protocol Bridges
    if (
        key.includes("gateway") ||
        key.includes("router") ||
        key.includes("modbus") ||
        key.includes("opc-ua") ||
        key.includes("concentrator") ||
        key.includes("bacnet") ||
        key.includes("profinet")
    ) {
        return {
            icon: Router,
            bgClass: "bg-cyan-50",
            textClass: "text-cyan-700",
            borderClass: "border-cyan-200",
            accentHex: "#0e7490",
            label: "IoT Field Gateway",
        };
    }

    // 20. Edge Compute, AI Accelerators, Jetson, Coral TPU & PLCs
    if (
        key.includes("edge") ||
        key.includes("jetson") ||
        key.includes("greengrass") ||
        key.includes("inference") ||
        key.includes("tpu") ||
        key.includes("plc") ||
        key.includes("fog")
    ) {
        return {
            icon: Cpu,
            bgClass: "bg-violet-50",
            textClass: "text-violet-600",
            borderClass: "border-violet-200",
            accentHex: "#7c3aed",
            label: "Edge Compute / AI",
        };
    }

    // 21. MQTT Brokers & Event Buses
    if (
        key.includes("mqtt") ||
        key.includes("broker") ||
        key.includes("emqx") ||
        key.includes("mosquitto") ||
        key.includes("hivemq") ||
        key.includes("vernemq") ||
        key.includes("kafka") ||
        key.includes("queue") ||
        key.includes("pubsub") ||
        key.includes("nats")
    ) {
        return {
            icon: Waypoints,
            bgClass: "bg-fuchsia-50",
            textClass: "text-fuchsia-600",
            borderClass: "border-fuchsia-200",
            accentHex: "#c026d3",
            label: "MQTT Broker / Event Bus",
        };
    }

    // 22. Digital Twins & Device Shadows
    if (key.includes("twin") || key.includes("shadow") || key.includes("ditto")) {
        return {
            icon: Boxes,
            bgClass: "bg-indigo-50",
            textClass: "text-indigo-600",
            borderClass: "border-indigo-200",
            accentHex: "#4f46e5",
            label: "Digital Twin",
        };
    }

    // 23. Stream Engines & Complex Event Processing
    if (
        key.includes("stream") ||
        key.includes("flink") ||
        key.includes("spark") ||
        key.includes("alert") ||
        key.includes("analytics") ||
        key.includes("cep") ||
        key.includes("node-red")
    ) {
        return {
            icon: Workflow,
            bgClass: "bg-purple-50",
            textClass: "text-purple-600",
            borderClass: "border-purple-200",
            accentHex: "#9333ea",
            label: "Stream Engine",
        };
    }

    // 24. OTA Firmware, Fleet Provisioning & Device Registry
    if (
        key.includes("ota") ||
        key.includes("firmware") ||
        key.includes("lifecycle") ||
        key.includes("provisioning") ||
        key.includes("registry") ||
        key.includes("hawkbit") ||
        key.includes("mender")
    ) {
        return {
            icon: RefreshCw,
            bgClass: "bg-lime-50",
            textClass: "text-lime-700",
            borderClass: "border-lime-200",
            accentHex: "#4d7c0f",
            label: "OTA & Lifecycle",
        };
    }

    // --- Software Architecture & Cloud Categories ---
    if (
        key.includes("api-gateway") ||
        key.includes("api gateway") ||
        key.includes("ingress") ||
        key.includes("proxy") ||
        key.includes("envoy") ||
        key.includes("kong")
    ) {
        return {
            icon: Network,
            bgClass: "bg-blue-50",
            textClass: "text-blue-600",
            borderClass: "border-blue-200",
            accentHex: "#2563eb",
            label: "API Gateway",
        };
    }
    if (
        key.includes("load-balancer") ||
        key.includes("load balancer") ||
        key.includes("alb") ||
        key.includes("nlb") ||
        key.includes("nginx")
    ) {
        return {
            icon: Scale,
            bgClass: "bg-sky-50",
            textClass: "text-sky-600",
            borderClass: "border-sky-200",
            accentHex: "#0284c7",
            label: "Load Balancer",
        };
    }
    if (
        key.includes("auth") ||
        key.includes("iam") ||
        key.includes("oauth") ||
        key.includes("keycloak") ||
        key.includes("cognito") ||
        key.includes("jwt")
    ) {
        return {
            icon: KeyRound,
            bgClass: "bg-amber-50",
            textClass: "text-amber-700",
            borderClass: "border-amber-200",
            accentHex: "#b45309",
            label: "Identity / Auth",
        };
    }
    if (
        key.includes("waf") ||
        key.includes("firewall") ||
        key.includes("security") ||
        key.includes("vault") ||
        key.includes("kms") ||
        key.includes("tpm") ||
        key.includes("hsm")
    ) {
        return {
            icon: ShieldCheck,
            bgClass: "bg-red-50",
            textClass: "text-red-600",
            borderClass: "border-red-200",
            accentHex: "#dc2626",
            label: "Security / Vault",
        };
    }
    if (
        key.includes("cache") ||
        key.includes("redis") ||
        key.includes("memcached") ||
        key.includes("valkey")
    ) {
        return {
            icon: Zap,
            bgClass: "bg-rose-50",
            textClass: "text-rose-600",
            borderClass: "border-rose-200",
            accentHex: "#e11d48",
            label: "In-Memory Cache",
        };
    }
    if (
        key.includes("timescale") ||
        key.includes("influx") ||
        key.includes("questdb") ||
        key.includes("time-series") ||
        key.includes("timeseries") ||
        key.includes("db") ||
        key.includes("database") ||
        key.includes("postgres") ||
        key.includes("mysql") ||
        key.includes("mongo") ||
        key.includes("dynamo") ||
        key.includes("clickhouse")
    ) {
        return {
            icon: Database,
            bgClass: "bg-emerald-50",
            textClass: "text-emerald-700",
            borderClass: "border-emerald-200",
            accentHex: "#047857",
            label: "Database",
        };
    }
    if (
        key.includes("storage") ||
        key.includes("s3") ||
        key.includes("blob") ||
        key.includes("bucket") ||
        key.includes("object")
    ) {
        return {
            icon: HardDrive,
            bgClass: "bg-slate-100",
            textClass: "text-slate-700",
            borderClass: "border-slate-300",
            accentHex: "#334155",
            label: "Object Storage",
        };
    }
    if (
        key.includes("cdn") ||
        key.includes("cloudfront") ||
        key.includes("cloudflare") ||
        key.includes("dns")
    ) {
        return {
            icon: Globe,
            bgClass: "bg-cyan-50",
            textClass: "text-cyan-600",
            borderClass: "border-cyan-200",
            accentHex: "#0891b2",
            label: "CDN / Edge Network",
        };
    }
    if (
        key.includes("client") ||
        key.includes("frontend") ||
        key.includes("web") ||
        key.includes("mobile") ||
        key.includes("ui") ||
        key.includes("dashboard")
    ) {
        return {
            icon: AppWindow,
            bgClass: "bg-indigo-50",
            textClass: "text-indigo-600",
            borderClass: "border-indigo-200",
            accentHex: "#4f46e5",
            label: "Client App",
        };
    }
    if (
        key.includes("notification") ||
        key.includes("webhook") ||
        key.includes("email") ||
        key.includes("sms")
    ) {
        return {
            icon: BellRing,
            bgClass: "bg-pink-50",
            textClass: "text-pink-600",
            borderClass: "border-pink-200",
            accentHex: "#db2777",
            label: "Notifications",
        };
    }
    if (
        key.includes("service") ||
        key.includes("worker") ||
        key.includes("lambda") ||
        key.includes("function") ||
        key.includes("backend")
    ) {
        return {
            icon: Server,
            bgClass: "bg-blue-50",
            textClass: "text-blue-700",
            borderClass: "border-blue-200",
            accentHex: "#1d4ed8",
            label: "Compute Service",
        };
    }
    if (key.includes("cloud")) {
        return {
            icon: Cloud,
            bgClass: "bg-sky-50",
            textClass: "text-sky-600",
            borderClass: "border-sky-200",
            accentHex: "#0284c7",
            label: "Cloud Service",
        };
    }
    if (key.includes("layer") || key.includes("architecture")) {
        return {
            icon: Layers,
            bgClass: "bg-slate-100",
            textClass: "text-slate-700",
            borderClass: "border-slate-200",
            accentHex: "#334155",
            label: "Architecture Layer",
        };
    }

    return DEFAULT_SPEC;
}

export interface ComponentSymbolBadgeProps {
    categoryOrKind?: string;
    name?: string;
    tech?: string;
    size?: "sm" | "md" | "lg";
    className?: string;
}

export function ComponentSymbolBadge({
    categoryOrKind,
    name,
    tech,
    size = "md",
    className = "",
}: ComponentSymbolBadgeProps) {
    const spec = resolveComponentSymbol(categoryOrKind, name, tech);
    const Icon = spec.icon;

    const boxSize =
        size === "sm"
            ? "h-7 w-7 rounded-lg"
            : size === "lg"
                ? "h-10 w-10 rounded-xl"
                : "h-8 w-8 rounded-lg";

    const iconSize =
        size === "sm" ? "h-3.5 w-3.5" : size === "lg" ? "h-5 w-5" : "h-4 w-4";

    return (
        <span
            title={spec.label}
            className={`inline-flex shrink-0 items-center justify-center border ${spec.bgClass} ${spec.textClass} ${spec.borderClass} ${boxSize} ${className}`}
        >
            <Icon className={iconSize} aria-hidden="true" />
        </span>
    );
}