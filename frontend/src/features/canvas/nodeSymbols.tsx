import type { ReactNode } from "react";

export interface SymbolTheme {
    templateKey: string;
    badgeBg: string;
    ringColor: string;
    renderGlyph: (className: string) => ReactNode;
}

function ArchitecturalIsometricGlyph({
    templateKey,
    className,
}: {
    templateKey: string;
    className: string;
}) {
    switch (templateKey) {
        // ══════════════════════════════════════════════════════════════════════
        // ── IoT Hardware, Edge, Cloud Core & Analytics (3D Isometric Matte) ──
        // ══════════════════════════════════════════════════════════════════════

        // IR, PIR & Time-of-Flight Optical Proximity Sensor (Pink/Magenta Matte)
        case "iot-ir-proximity":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <polygon points="15,5.5 24.5,10.25 15,15 5.5,10.25" fill="#FDF2F8" />
                    <polygon points="5.5,10.25 15,15 15,26.5 5.5,21.75" fill="#FBCFE8" />
                    <polygon points="24.5,10.25 15,15 15,26.5 24.5,21.75" fill="#F472B6" />
                    <path d="M5.5 10.25 15 15 24.5 10.25M15 15v11.5" stroke="#DB2777" strokeWidth="0.9" />
                    <polygon points="15,5.5 24.5,10.25 24.5,21.75 15,26.5 5.5,21.75 5.5,10.25" stroke="#9D174D" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Dual IR Emitter / Receiver Lenses */}
                    <circle cx="18.2" cy="18.2" r="1.65" fill="#831843" />
                    <circle cx="21.8" cy="16.4" r="1.65" fill="#831843" />
                    {/* Infrared Beam Cone */}
                    <path d="M23.5 15.5 28.5 13M23.5 17.5 28.5 19" stroke="#BE185D" strokeWidth="1.35" strokeLinecap="round" strokeDasharray="1.6 1.6" />
                </svg>
            );

        // Camera & Machine Vision Module (Indigo/Violet Matte)
        case "iot-camera-vision":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <polygon points="14.5,6 24,10.75 14.5,15.5 5,10.75" fill="#EEF2FF" />
                    <polygon points="5,10.75 14.5,15.5 14.5,25.5 5,20.75" fill="#C7D2FE" />
                    <polygon points="24,10.75 14.5,15.5 14.5,25.5 24,20.75" fill="#818CF8" />
                    <path d="M5 10.75 14.5 15.5 24 10.75M14.5 15.5v10" stroke="#4F46E5" strokeWidth="0.9" />
                    <polygon points="14.5,6 24,10.75 24,20.75 14.5,25.5 5,20.75 5,10.75" stroke="#3730A3" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Extruded Optical Lens Barrel */}
                    <ellipse cx="22.8" cy="16.8" rx="3.8" ry="4.6" fill="#E0E7FF" stroke="#312E81" strokeWidth="1.25" />
                    <ellipse cx="23.2" cy="16.8" rx="2" ry="2.6" fill="#312E81" />
                    <circle cx="22.5" cy="15.8" r="0.7" fill="#EEF2FF" />
                </svg>
            );

        // 360 LiDAR & mmWave Radar Scanner (Violet Matte)
        case "iot-lidar-radar":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Cylindrical LiDAR Puck */}
                    <path d="M6.5 11.5v11.5c0 2.3 4.3 4.2 9.5 4.2V15.7c-5.2 0-9.5-1.9-9.5-4.2Z" fill="#DDD6FE" />
                    <path d="M25.5 11.5v11.5c0 2.3-4.3 4.2-9.5 4.2V15.7c5.2 0 9.5-1.9 9.5-4.2Z" fill="#A78BFA" />
                    <ellipse cx="16" cy="11.5" rx="9.5" ry="4" fill="#F5F3FF" stroke="#5B21B6" strokeWidth="1.25" />
                    <path d="M6.5 11.5v11.5c0 2.3 4.3 4.2 9.5 4.2s9.5-1.9 9.5-4.2V11.5" stroke="#5B21B6" strokeWidth="1.25" />
                    {/* Optical Window Band & Laser Sweep */}
                    <path d="M6.5 16.5c0 2.2 4.3 4 9.5 4s9.5-1.8 9.5-4" stroke="#4C1D95" strokeWidth="2.1" />
                    <circle cx="16" cy="11.5" r="1.4" fill="#5B21B6" />
                    <path d="M16 11.5 22.5 9.8" stroke="#6D28D9" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
            );

        // UHF RFID & NFC Contactless Tag Reader (Cyan Matte)
        case "iot-rfid-nfc":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#ECFEFF" />
                    <polygon points="5.5,10.05 16,15.3 16,26.5 5.5,21.25" fill="#A5F3FC" />
                    <polygon points="26.5,10.05 16,15.3 16,26.5 26.5,21.25" fill="#22D3EE" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3v11.2" stroke="#0891B2" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,21.25 16,26.5 5.5,21.25 5.5,10.05" stroke="#155E75" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* RF Antenna Arcs on Top Plane */}
                    <path d="M12.2 10.1a4.2 2.2 0 0 1 7.6 0M13.8 10.6a2.4 1.3 0 0 1 4.4 0" stroke="#164E63" strokeWidth="1.35" strokeLinecap="round" />
                    <circle cx="16" cy="11.3" r="1.1" fill="#164E63" />
                </svg>
            );

        // Biometric & Access Control Terminal (Rose Matte)
        case "iot-biometric":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <polygon points="16,4.5 26,9.5 16,14.5 6,9.5" fill="#FFF1F2" />
                    <polygon points="6,9.5 16,14.5 16,27 6,22" fill="#FECDD3" />
                    <polygon points="26,9.5 16,14.5 16,27 26,22" fill="#FB7185" />
                    <path d="M6 9.5 16 14.5 26 9.5M16 14.5V27" stroke="#E11D48" strokeWidth="0.9" />
                    <polygon points="16,4.5 26,9.5 26,22 16,27 6,22 6,9.5" stroke="#9F1239" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Fingerprint Scanner Ridges on Left Panel */}
                    <path d="M9 16.5c0-1.4 1.6-2 2.8-1.4 1 .5 1.4 1.6 1.4 3M10.4 17.5c0-.8.8-1.1 1.4-.8.5.3.7.9.7 1.7" stroke="#881337" strokeWidth="1.25" strokeLinecap="round" />
                    {/* Access Status LED */}
                    <circle cx="21" cy="15.5" r="1.35" fill="#10B981" stroke="#881337" strokeWidth="0.8" />
                </svg>
            );

        // General IoT Telemetry Sensor Node (Emerald Matte)
        case "iot-sensor":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Wireless Antenna Mast */}
                    <path d="M16 8.5V3.5" stroke="#065F46" strokeWidth="1.5" strokeLinecap="round" />
                    <circle cx="16" cy="3.5" r="1.35" fill="#10B981" stroke="#065F46" strokeWidth="1" />
                    <path d="M12.5 5a4.8 4.8 0 0 1 7 0" stroke="#059669" strokeWidth="1.2" strokeLinecap="round" />
                    {/* Isometric Sensor Enclosure */}
                    <polygon points="16,7.5 26.5,12.75 16,18 5.5,12.75" fill="#ECFDF5" />
                    <polygon points="5.5,12.75 16,18 16,27.5 5.5,22.25" fill="#A7F3D0" />
                    <polygon points="26.5,12.75 16,18 16,27.5 26.5,22.25" fill="#34D399" />
                    <path d="M5.5 12.75 16 18 26.5 12.75M16 18v9.5" stroke="#059669" strokeWidth="0.9" />
                    <polygon points="16,7.5 26.5,12.75 26.5,22.25 16,27.5 5.5,22.25 5.5,12.75" stroke="#065F46" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Telemetry Pulse Glyph */}
                    <path d="M8 19.5h2l1.1-2 1.5 3.6 1.1-1.8h1.2" stroke="#064E3B" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        // Industrial Actuator, Valve, Relay & VFD Controller (Orange Matte)
        case "iot-actuator":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Valve Handwheel on Top */}
                    <ellipse cx="16" cy="5.5" rx="5.2" ry="2.2" fill="#FFEDD5" stroke="#9A3412" strokeWidth="1.2" />
                    <path d="M16 5.5v4" stroke="#9A3412" strokeWidth="1.5" />
                    {/* Actuator Drive Housing */}
                    <polygon points="16,8.5 26,13.5 16,18.5 6,13.5" fill="#FFF7ED" />
                    <polygon points="6,13.5 16,18.5 16,27.5 6,22.5" fill="#FED7AA" />
                    <polygon points="26,13.5 16,18.5 16,27.5 26,22.5" fill="#FB923C" />
                    <path d="M6 13.5 16 18.5 26 13.5M16 18.5v9" stroke="#EA580C" strokeWidth="0.9" />
                    <polygon points="16,8.5 26,13.5 26,22.5 16,27.5 6,22.5 6,13.5" stroke="#9A3412" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Toggle / Relay Switch */}
                    <path d="M9 19.5 13 21.5" stroke="#7C2D12" strokeWidth="1.8" strokeLinecap="round" />
                    <circle cx="13" cy="21.5" r="1.2" fill="#7C2D12" />
                </svg>
            );

        // IoT Field Gateway & Protocol Concentrator (Cyan Matte)
        case "iot-gateway":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Dual MIMO Antennas */}
                    <path d="M10.5 9.5V4M21.5 9.5V4" stroke="#155E75" strokeWidth="1.45" strokeLinecap="round" />
                    <circle cx="10.5" cy="4" r="1.15" fill="#06B6D4" stroke="#155E75" strokeWidth="0.9" />
                    <circle cx="21.5" cy="4" r="1.15" fill="#06B6D4" stroke="#155E75" strokeWidth="0.9" />
                    {/* Rugged DIN-Rail Gateway Chassis */}
                    <polygon points="16,7.5 27,13 16,18.5 5,13" fill="#ECFEFF" />
                    <polygon points="5,13 16,18.5 16,26.5 5,21" fill="#A5F3FC" />
                    <polygon points="27,13 16,18.5 16,26.5 27,21" fill="#22D3EE" />
                    <path d="M5 13 16 18.5 27 13M16 18.5v8" stroke="#0891B2" strokeWidth="0.9" />
                    <polygon points="16,7.5 27,13 27,21 16,26.5 5,21 5,13" stroke="#155E75" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* RJ45 / RS485 Port Indicators */}
                    <circle cx="8.2" cy="18.2" r="0.95" fill="#164E63" />
                    <circle cx="10.8" cy="19.5" r="0.95" fill="#164E63" />
                    <circle cx="13.4" cy="20.8" r="0.95" fill="#164E63" />
                </svg>
            );

        // Edge Compute, Jetson AI Box, Coral TPU & Industrial PLC (Violet Matte)
        case "iot-edge-compute":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Finned Heatsink Edge AI Box */}
                    <polygon points="16,4.8 27,10.3 16,15.8 5,10.3" fill="#F5F3FF" />
                    <polygon points="5,10.3 16,15.8 16,26.8 5,21.3" fill="#DDD6FE" />
                    <polygon points="27,10.3 16,15.8 16,26.8 27,21.3" fill="#A78BFA" />
                    {/* Heatsink Cooling Fins on Top */}
                    <path d="M9 12.3 20 6.8M11.5 13.55 22.5 8.05M14 14.8 25 9.3" stroke="#6D28D9" strokeWidth="1.15" strokeLinecap="round" />
                    <path d="M5 10.3 16 15.8 27 10.3M16 15.8v11" stroke="#7C3AED" strokeWidth="0.9" />
                    <polygon points="16,4.8 27,10.3 27,21.3 16,26.8 5,21.3 5,10.3" stroke="#5B21B6" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Neural NPU Core Badge */}
                    <polygon points="10.5,17.2 13.8,18.85 13.8,22.2 10.5,20.55" fill="#4C1D95" />
                </svg>
            );

        // MQTT Broker & Pub/Sub Event Mesh (Fuchsia Matte)
        case "iot-mqtt-broker":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <polygon points="16,4.5 26.8,9.9 16,15.3 5.2,9.9" fill="#FDF4FF" />
                    <polygon points="5.2,9.9 16,15.3 16,26.8 5.2,21.4" fill="#F5D0FE" />
                    <polygon points="26.8,9.9 16,15.3 16,26.8 26.8,21.4" fill="#E879F9" />
                    <path d="M5.2 9.9 16 15.3 26.8 9.9M16 15.3v11.5" stroke="#C026D3" strokeWidth="0.9" />
                    <polygon points="16,4.5 26.8,9.9 26.8,21.4 16,26.8 5.2,21.4 5.2,9.9" stroke="#86198F" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Pub/Sub Topic Fan-Out Hub on Top */}
                    <circle cx="16" cy="9.9" r="1.5" fill="#701A75" />
                    <path d="M16 9.9 11 7.6M16 9.9 21 7.6M16 9.9 11 12.2M16 9.9 21 12.2" stroke="#701A75" strokeWidth="1.25" strokeLinecap="round" />
                    <circle cx="11" cy="7.6" r="1" fill="#701A75" />
                    <circle cx="21" cy="7.6" r="1" fill="#701A75" />
                    <circle cx="11" cy="12.2" r="1" fill="#701A75" />
                    <circle cx="21" cy="12.2" r="1" fill="#701A75" />
                </svg>
            );

        // Digital Twin & Device Shadow State Mirror (Indigo Matte)
        case "iot-digital-twin":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Physical Asset Cube (Bottom-Left) */}
                    <polygon points="12.5,11 20.5,15 12.5,19 4.5,15" fill="#EEF2FF" />
                    <polygon points="4.5,15 12.5,19 12.5,27.5 4.5,23.5" fill="#C7D2FE" />
                    <polygon points="20.5,15 12.5,19 12.5,27.5 20.5,23.5" fill="#818CF8" />
                    <polygon points="12.5,11 20.5,15 20.5,23.5 12.5,27.5 4.5,23.5 4.5,15" stroke="#3730A3" strokeWidth="1.2" strokeLinejoin="round" />
                    {/* Synchronized Virtual Twin Wireframe Cube (Top-Right) */}
                    <polygon points="19.5,4.5 27.5,8.5 19.5,12.5 11.5,8.5" fill="#E0E7FF" fillOpacity="0.85" />
                    <polygon points="19.5,4.5 27.5,8.5 27.5,17 19.5,21 11.5,17 11.5,8.5" stroke="#4F46E5" strokeWidth="1.2" strokeDasharray="2 1.5" strokeLinejoin="round" />
                    <path d="M11.5 8.5 19.5 12.5 27.5 8.5M19.5 12.5V21" stroke="#4F46E5" strokeWidth="1" strokeDasharray="2 1.5" />
                </svg>
            );

        // Time-Series Telemetry Database (Emerald/Teal Matte)
        case "iot-timeseries-db":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <path d="M6.5 9v14.5c0 2.5 4.3 4.5 9.5 4.5V13.5c-5.2 0-9.5-2-9.5-4.5Z" fill="#A7F3D0" />
                    <path d="M25.5 9v14.5c0 2.5-4.3 4.5-9.5 4.5V13.5c5.2 0 9.5-2 9.5-4.5Z" fill="#34D399" />
                    <ellipse cx="16" cy="9" rx="9.5" ry="4.2" fill="#ECFDF5" stroke="#065F46" strokeWidth="1.25" />
                    <path d="M6.5 14c0 2.3 4.3 4.2 9.5 4.2s9.5-1.9 9.5-4.2" stroke="#065F46" strokeWidth="1.15" />
                    <path d="M6.5 9v14.5c0 2.5 4.3 4.5 9.5 4.5s9.5-2 9.5-4.5V9" stroke="#065F46" strokeWidth="1.25" />
                    {/* Time-Series Trendline on Cylinder Wall */}
                    <path d="M9 22.5 12 20.5 14.5 22 18.5 19 22.5 20.2" stroke="#064E3B" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        // Real-Time Stream Engine & CEP Rules (Purple Matte)
        case "iot-stream-engine":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <polygon points="16,4.5 26.8,9.9 16,15.3 5.2,9.9" fill="#FAF5FF" />
                    <polygon points="5.2,9.9 16,15.3 16,26.5 5.2,21.1" fill="#DDD6FE" />
                    <polygon points="26.8,9.9 16,15.3 16,26.5 26.8,21.1" fill="#A78BFA" />
                    <path d="M5.2 9.9 16 15.3 26.8 9.9M16 15.3v11.2" stroke="#7C3AED" strokeWidth="0.9" />
                    <polygon points="16,4.5 26.8,9.9 26.8,21.1 16,26.5 5.2,21.1 5.2,9.9" stroke="#5B21B6" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Sliding Window CEP Waves */}
                    <path d="M8 16.5c1.5-1.5 3 .5 4.5-1s2.5 1 2.5 1M18 19.5c1.5-1.5 3 .5 4.5-1s2.5 1 2.5 1" stroke="#4C1D95" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
            );

        // OTA Firmware & Fleet Lifecycle Orchestrator (Lime/Olive Matte)
        case "iot-ota-service":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#F7FEE7" />
                    <polygon points="5.5,10.05 16,15.3 16,26.5 5.5,21.25" fill="#D9F99D" />
                    <polygon points="26.5,10.05 16,15.3 16,26.5 26.5,21.25" fill="#A3E635" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3v11.2" stroke="#65A30D" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,21.25 16,26.5 5.5,21.25 5.5,10.05" stroke="#3F6212" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* OTA Firmware Package Sync Arrows on Top */}
                    <path d="M12.5 9.8a3.8 2 0 0 1 6.6-.8m.4 1.6a3.8 2 0 0 1-6.6.8" stroke="#365314" strokeWidth="1.35" strokeLinecap="round" />
                    <path d="M19.3 7.8v1.5h-1.6M12.7 12.2v-1.5h1.6" stroke="#365314" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        // ══════════════════════════════════════════════════════════════════════
        // ── Software Architecture Symbols (100% Preserved Unchanged) ──────────
        // ══════════════════════════════════════════════════════════════════════

        // ── Compute (Indigo: top #EEF2FF, left #C7D2FE, right #818CF8, stroke #3730A3) ──
        case "backend-service":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3-Tier Isometric Server Chassis */}
                    <polygon points="16,3.5 27,9 16,14.5 5,9" fill="#EEF2FF" />
                    <polygon points="5,9 16,14.5 16,28 5,22.5" fill="#C7D2FE" />
                    <polygon points="27,9 16,14.5 16,28 27,22.5" fill="#818CF8" />
                    {/* Internal Ridge Bevels */}
                    <path d="M5 9 16 14.5 27 9M16 14.5V28" stroke="#4F46E5" strokeWidth="0.9" />
                    <path d="M5 13.5 16 19 27 13.5M5 18 16 23.5 27 18" stroke="#3730A3" strokeWidth="1.15" strokeLinejoin="round" />
                    {/* Crisp Outer Perimeter */}
                    <polygon points="16,3.5 27,9 27,22.5 16,28 5,22.5 5,9" stroke="#3730A3" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Blade Activity LEDs */}
                    <circle cx="7.8" cy="12.8" r="0.9" fill="#312E81" />
                    <circle cx="7.8" cy="17.3" r="0.9" fill="#312E81" />
                    <circle cx="7.8" cy="21.8" r="0.9" fill="#312E81" />
                    {/* Right Face Ventilation Louvers */}
                    <path d="M19 15.5 24 13M19 20 24 17.5M19 24.5 24 22" stroke="#312E81" strokeWidth="1.1" strokeLinecap="round" />
                </svg>
            );

        case "frontend-app":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Isometric Browser Viewport Block */}
                    <polygon points="16,4.5 27.5,10.25 16,16 4.5,10.25" fill="#EEF2FF" />
                    <polygon points="4.5,10.25 16,16 16,26.5 4.5,20.75" fill="#C7D2FE" />
                    <polygon points="27.5,10.25 16,16 16,26.5 27.5,20.75" fill="#818CF8" />
                    {/* Browser Chrome Bar & Layout Grid on Top Plane */}
                    <path d="M7.5 11.75 19 6" stroke="#4F46E5" strokeWidth="1.15" strokeLinecap="round" />
                    <polygon points="11.5,11.6 16.5,9.1 20,10.85 15,13.35" fill="#A5B4FC" stroke="#3730A3" strokeWidth="0.95" strokeLinejoin="round" />
                    <path d="M18.2 8.2 22.5 10.35M20.2 7.2 24.2 9.2" stroke="#3730A3" strokeWidth="1.15" strokeLinecap="round" />
                    {/* Internal Edges & Crisp Perimeter */}
                    <path d="M4.5 10.25 16 16 27.5 10.25M16 16v10.5" stroke="#4F46E5" strokeWidth="0.9" />
                    <polygon points="16,4.5 27.5,10.25 27.5,20.75 16,26.5 4.5,20.75 4.5,10.25" stroke="#3730A3" strokeWidth="1.25" strokeLinejoin="round" />
                </svg>
            );

        case "worker":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Isometric Async Processor Housing */}
                    <polygon points="16,5 26.5,10.25 16,15.5 5.5,10.25" fill="#EEF2FF" />
                    <polygon points="5.5,10.25 16,15.5 16,27 5.5,21.75" fill="#C7D2FE" />
                    <polygon points="26.5,10.25 16,15.5 16,27 26.5,21.75" fill="#818CF8" />
                    <path d="M5.5 10.25 16 15.5 26.5 10.25M16 15.5V27" stroke="#4F46E5" strokeWidth="0.9" />
                    <polygon points="16,5 26.5,10.25 26.5,21.75 16,27 5.5,21.75 5.5,10.25" stroke="#3730A3" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Isometric Schedule Dial on Top Face */}
                    <ellipse cx="16" cy="10.25" rx="5.5" ry="2.9" fill="#E0E7FF" stroke="#3730A3" strokeWidth="1.15" />
                    <path d="M16 8.3v2l2.6 1.1" stroke="#312E81" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                    {/* Task Queue Progress Bars on Left Face */}
                    <path d="M8.5 15 13 17.25M8.5 18.5 12 20.25" stroke="#312E81" strokeWidth="1.35" strokeLinecap="round" />
                </svg>
            );

        case "serverless-function":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Low-Profile Isometric Compute Pad */}
                    <polygon points="16,8 27.5,13.75 16,19.5 4.5,13.75" fill="#EEF2FF" />
                    <polygon points="4.5,13.75 16,19.5 16,25 4.5,19.25" fill="#C7D2FE" />
                    <polygon points="27.5,13.75 16,19.5 16,25 27.5,19.25" fill="#818CF8" />
                    <path d="M4.5 13.75 16 19.5 27.5 13.75M16 19.5V25" stroke="#4F46E5" strokeWidth="0.9" />
                    <polygon points="16,8 27.5,13.75 27.5,19.25 16,25 4.5,19.25 4.5,13.75" stroke="#3730A3" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* 3D Extruded Event Bolt */}
                    <path
                        d="M18.4 3.5 11.8 11.5h4.7L14.8 18l7.2-8.2h-4.9l1.3-6.3Z"
                        fill="#FBBF24"
                        stroke="#312E81"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                    />
                </svg>
            );

        // ── Data (Teal: top #F0FDFA, left #99F6E4, right #2DD4BF, stroke #115E59) ──
        case "relational-database":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Cylindrical Platter Stack */}
                    <path d="M6.5 9.2v14.3c0 2.5 4.3 4.5 9.5 4.5V13.7c-5.2 0-9.5-2-9.5-4.5Z" fill="#99F6E4" />
                    <path d="M25.5 9.2v14.3c0 2.5-4.3 4.5-9.5 4.5V13.7c5.2 0 9.5-2 9.5-4.5Z" fill="#2DD4BF" />
                    <ellipse cx="16" cy="9.2" rx="9.5" ry="4.2" fill="#F0FDFA" stroke="#115E59" strokeWidth="1.25" />
                    {/* Platter Tier Rings */}
                    <path d="M6.5 14c0 2.3 4.3 4.2 9.5 4.2s9.5-1.9 9.5-4.2M6.5 18.8c0 2.3 4.3 4.2 9.5 4.2s9.5-1.9 9.5-4.2" stroke="#115E59" strokeWidth="1.15" />
                    {/* Outer Cylinder Silhouette */}
                    <path d="M6.5 9.2v14.3c0 2.5 4.3 4.5 9.5 4.5s9.5-2 9.5-4.5V9.2" stroke="#115E59" strokeWidth="1.25" strokeLinejoin="round" />
                </svg>
            );

        case "nosql-database":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Isometric Document Store Cube */}
                    <polygon points="16,4.5 26.5,9.75 16,15 5.5,9.75" fill="#F0FDFA" />
                    <polygon points="5.5,9.75 16,15 16,27 5.5,21.75" fill="#99F6E4" />
                    <polygon points="26.5,9.75 16,15 16,27 26.5,21.75" fill="#2DD4BF" />
                    <path d="M5.5 9.75 16 15 26.5 9.75M16 15v12" stroke="#0D9488" strokeWidth="0.9" />
                    <polygon points="16,4.5 26.5,9.75 26.5,21.75 16,27 5.5,21.75 5.5,9.75" stroke="#115E59" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* JSON Braces on Left Plane & Key Bars on Right Plane */}
                    <path
                        d="M9.5 15.2c-.9 0-.9 1.1-.9 1.9s-.7.9-.7.9.7.2.7.9 0 1.9.9 1.9M12.3 15.2c.9 0 .9 1.1.9 1.9s.7.9.7.9-.7.2-.7.9 0 1.9-.9 1.9"
                        stroke="#134E4A"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                    />
                    <path d="M19 16.5 23.5 14.25M19 20.5 23.5 18.25" stroke="#134E4A" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
            );

        case "cache":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Isometric Memory Bus Pins */}
                    <path
                        d="M8.5 19.5 5.5 21M12 21.25 9 22.75M23.5 19.5 26.5 21M20 21.25 23 22.75M8.5 11.5 5.5 10M23.5 11.5 26.5 10"
                        stroke="#115E59"
                        strokeWidth="1.45"
                        strokeLinecap="round"
                    />
                    {/* 3D Isometric Silicon Die */}
                    <polygon points="16,6 25.5,10.75 16,15.5 6.5,10.75" fill="#F0FDFA" />
                    <polygon points="6.5,10.75 16,15.5 16,22.5 6.5,17.75" fill="#99F6E4" />
                    <polygon points="25.5,10.75 16,15.5 16,22.5 25.5,17.75" fill="#2DD4BF" />
                    <path d="M6.5 10.75 16 15.5 25.5 10.75M16 15.5v7" stroke="#0D9488" strokeWidth="0.9" />
                    <polygon points="16,6 25.5,10.75 25.5,17.75 16,22.5 6.5,17.75 6.5,10.75" stroke="#115E59" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Raised Core Plate */}
                    <polygon points="16,8.2 21.2,10.75 16,13.3 10.8,10.75" fill="#5EEAD4" stroke="#115E59" strokeWidth="1.05" strokeLinejoin="round" />
                </svg>
            );

        case "object-storage":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Tapered Isometric Bucket */}
                    <path d="M7.5 10.2 9.8 23.6c0 2.1 2.8 3.8 6.2 3.8V13.8c-4.7 0-8.5-1.6-8.5-3.6Z" fill="#99F6E4" />
                    <path d="M24.5 10.2 22.2 23.6c0 2.1-2.8 3.8-6.2 3.8V13.8c4.7 0 8.5-1.6 8.5-3.6Z" fill="#2DD4BF" />
                    <path d="M7.5 10.2 9.8 23.6c0 2.1 2.8 3.8 6.2 3.8s6.2-1.7 6.2-3.8l2.3-13.4" stroke="#115E59" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Rim & Recessed Well */}
                    <ellipse cx="16" cy="10.2" rx="8.5" ry="3.5" fill="#F0FDFA" stroke="#115E59" strokeWidth="1.25" />
                    <ellipse cx="16" cy="10.2" rx="5.7" ry="2.1" fill="#5EEAD4" stroke="#115E59" strokeWidth="1" />
                </svg>
            );

        case "redis":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Multi-Slab Isometric In-Memory Store (Ruby-Rose Matte) */}
                    <polygon points="16,4.5 26.5,9.75 16,15 5.5,9.75" fill="#FFF1F2" />
                    <polygon points="5.5,9.75 16,15 16,26.5 5.5,21.25" fill="#FECDD3" />
                    <polygon points="26.5,9.75 16,15 16,26.5 26.5,21.25" fill="#FB7185" />
                    <path d="M5.5 9.75 16 15 26.5 9.75M16 15v11.5" stroke="#E11D48" strokeWidth="0.9" />
                    <path d="M5.5 15.2 16 20.45 26.5 15.2" stroke="#9F1239" strokeWidth="1.15" strokeLinejoin="round" />
                    <polygon points="16,4.5 26.5,9.75 26.5,21.25 16,26.5 5.5,21.25 5.5,9.75" stroke="#9F1239" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Top Key-Value Diamond */}
                    <polygon points="16,7.3 21.2,9.75 16,12.2 10.8,9.75" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1" strokeLinejoin="round" />
                </svg>
            );

        case "cassandra":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3-Node Quorum Ring Cluster (Teal Matte) */}
                    <ellipse cx="16" cy="23.8" rx="9.5" ry="3.7" fill="#5EEAD4" stroke="#115E59" strokeWidth="1.2" />
                    <path d="M7.5 11.8v7.4c0 1.2 1.8 2.2 4 2.2s4-1 4-2.2v-7.4" fill="#99F6E4" stroke="#115E59" strokeWidth="1.15" />
                    <ellipse cx="11.5" cy="11.8" rx="4" ry="1.9" fill="#F0FDFA" stroke="#115E59" strokeWidth="1.15" />
                    <path d="M16.5 11.8v7.4c0 1.2 1.8 2.2 4 2.2s4-1 4-2.2v-7.4" fill="#2DD4BF" stroke="#115E59" strokeWidth="1.15" />
                    <ellipse cx="20.5" cy="11.8" rx="4" ry="1.9" fill="#F0FDFA" stroke="#115E59" strokeWidth="1.15" />
                    <path d="M12 7.2v7.4c0 1.2 1.8 2.2 4 2.2s4-1 4-2.2V7.2" fill="#5EEAD4" stroke="#115E59" strokeWidth="1.2" />
                    <ellipse cx="16" cy="7.2" rx="4" ry="1.9" fill="#F0FDFA" stroke="#115E59" strokeWidth="1.2" />
                </svg>
            );

        case "read-replica":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Offset Background Read Platter */}
                    <path d="M11.5 7.2v11.5c0 2 3.3 3.6 7.3 3.6s7.3-1.6 7.3-3.6V7.2" fill="#5EEAD4" stroke="#115E59" strokeWidth="1.15" />
                    <ellipse cx="18.8" cy="7.2" rx="7.3" ry="3.2" fill="#F0FDFA" stroke="#115E59" strokeWidth="1.15" />
                    {/* Foreground Replica Cylinder */}
                    <path d="M6 12.2v12c0 2 3.3 3.6 7.3 3.6V15.8c-4 0-7.3-1.6-7.3-3.6Z" fill="#99F6E4" />
                    <path d="M20.6 12.2v12c0 2-3.3 3.6-7.3 3.6V15.8c4 0 7.3-1.6 7.3-3.6Z" fill="#2DD4BF" />
                    <ellipse cx="13.3" cy="12.2" rx="7.3" ry="3.2" fill="#F0FDFA" stroke="#115E59" strokeWidth="1.25" />
                    <path d="M6 17.2c0 1.8 3.3 3.3 7.3 3.3s7.3-1.5 7.3-3.3" stroke="#115E59" strokeWidth="1.1" />
                    <path d="M6 12.2v12c0 2 3.3 3.6 7.3 3.6s7.3-1.6 7.3-3.6v-12" stroke="#115E59" strokeWidth="1.25" />
                </svg>
            );

        case "search-engine":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Isometric Inverted-Index Cube */}
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#F0FDFA" />
                    <polygon points="5.5,10.05 16,15.3 16,26.5 5.5,21.25" fill="#99F6E4" />
                    <polygon points="26.5,10.05 16,15.3 16,26.5 26.5,21.25" fill="#2DD4BF" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3v11.2" stroke="#0D9488" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,21.25 16,26.5 5.5,21.25 5.5,10.05" stroke="#115E59" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Top-Plane Search Lens */}
                    <ellipse cx="14.8" cy="9.7" rx="3.8" ry="2.05" fill="#CCFBF1" stroke="#115E59" strokeWidth="1.2" />
                    <path d="m18 11.1 3.4 1.7" stroke="#115E59" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            );

        // ── Messaging (Purple: top #FAF5FF, left #DDD6FE, right #A78BFA, stroke #5B21B6) ──
        case "message-queue":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric FIFO Buffer Channel */}
                    <polygon points="15,6.5 25,11.5 15,16.5 5,11.5" fill="#FAF5FF" />
                    <polygon points="5,11.5 15,16.5 15,24.5 5,19.5" fill="#DDD6FE" />
                    <polygon points="25,11.5 15,16.5 15,24.5 25,19.5" fill="#A78BFA" />
                    {/* Partition Dividers */}
                    <path d="M8.3 9.85 18.3 14.85v8M11.6 8.2 21.6 13.2v8" stroke="#6D28D9" strokeWidth="1.15" strokeLinejoin="round" />
                    <polygon points="15,6.5 25,11.5 25,19.5 15,24.5 5,19.5 5,11.5" stroke="#5B21B6" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Dequeue Directional Vector */}
                    <path d="M23.5 17.5 28.5 20m0 0-2.5.6m2.5-.6-1-2.3" stroke="#4C1D95" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        case "event-streaming":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Event Log Block */}
                    <polygon points="16,4.5 26.5,9.75 16,15 5.5,9.75" fill="#FAF5FF" />
                    <polygon points="5.5,9.75 16,15 16,25.5 5.5,20.25" fill="#DDD6FE" />
                    <polygon points="26.5,9.75 16,15 16,25.5 26.5,20.25" fill="#A78BFA" />
                    <path d="M5.5 9.75 16 15 26.5 9.75M16 15v10.5" stroke="#7C3AED" strokeWidth="0.9" />
                    <polygon points="16,4.5 26.5,9.75 26.5,20.25 16,25.5 5.5,20.25 5.5,9.75" stroke="#5B21B6" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Streaming Event Chevrons */}
                    <path d="M8.5 15 13 17.25 8.5 19.5M19 19.5 23.5 17.25 19 15" stroke="#4C1D95" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M12.5 9.75 16 8 19.5 9.75" stroke="#5B21B6" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        case "kafka":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Partitioned Commit-Log Cluster (Purple Matte) */}
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#FAF5FF" />
                    <polygon points="5.5,10.05 16,15.3 16,26 5.5,20.75" fill="#DDD6FE" />
                    <polygon points="26.5,10.05 16,15.3 16,26 26.5,20.75" fill="#A78BFA" />
                    <path d="M9 12v10.5M12.5 13.75v10.5M19.5 13.75v10.5M23 12v10.5" stroke="#6D28D9" strokeWidth="1.05" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3V26" stroke="#7C3AED" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,20.75 16,26 5.5,20.75 5.5,10.05" stroke="#5B21B6" strokeWidth="1.25" strokeLinejoin="round" />
                </svg>
            );

        case "notification-service":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Dispatch Envelope Block (Purple Matte) */}
                    <polygon points="16,5.2 26.5,10.45 16,15.7 5.5,10.45" fill="#FAF5FF" />
                    <polygon points="5.5,10.45 16,15.7 16,25.5 5.5,20.25" fill="#DDD6FE" />
                    <polygon points="26.5,10.45 16,15.7 16,25.5 26.5,20.25" fill="#A78BFA" />
                    <path d="M5.5 10.45 16 15.7 26.5 10.45M16 15.7v9.8" stroke="#7C3AED" strokeWidth="0.9" />
                    <polygon points="16,5.2 26.5,10.45 26.5,20.25 16,25.5 5.5,20.25 5.5,10.45" stroke="#5B21B6" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Envelope Flap Lines */}
                    <path d="M9.5 10.45 16 12.6l6.5-2.15" stroke="#4C1D95" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        // ── Networking (Sky Blue: top #F0F9FF, left #BAE6FD, right #38BDF8, stroke #075985) ──
        case "api-gateway":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Hexagonal Routing Prism */}
                    <polygon points="16,4 25.5,8.75 25.5,13 16,17.75 6.5,13 6.5,8.75" fill="#F0F9FF" />
                    <polygon points="6.5,13 16,17.75 16,27.5 6.5,22.75" fill="#BAE6FD" />
                    <polygon points="25.5,13 16,17.75 16,27.5 25.5,22.75" fill="#38BDF8" />
                    <path d="M6.5 13 16 17.75 25.5 13M16 17.75v9.75" stroke="#0284C7" strokeWidth="0.9" />
                    <polygon points="16,4 25.5,8.75 25.5,22.75 16,27.5 6.5,22.75 6.5,8.75" stroke="#075985" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Top Ingress/Egress Arrow & Left Gateway Portal */}
                    <path d="M12 10.8h8m0 0-2.5-2m2.5 2-2.5 2" stroke="#075985" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M9.5 22v-3.5l3.2 1.6v3.5" stroke="#0C4A6E" strokeWidth="1.25" strokeLinejoin="round" />
                </svg>
            );

        case "load-balancer":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Traffic Distributor Block */}
                    <polygon points="16,4.5 26.5,9.75 16,15 5.5,9.75" fill="#F0F9FF" />
                    <polygon points="5.5,9.75 16,15 16,26.5 5.5,21.25" fill="#BAE6FD" />
                    <polygon points="26.5,9.75 16,15 16,26.5 26.5,21.25" fill="#38BDF8" />
                    <path d="M5.5 9.75 16 15 26.5 9.75M16 15v11.5" stroke="#0284C7" strokeWidth="0.9" />
                    <polygon points="16,4.5 26.5,9.75 26.5,21.25 16,26.5 5.5,21.25 5.5,9.75" stroke="#075985" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* 1-to-3 Fan-Out Topology on Top Plane */}
                    <circle cx="11.5" cy="9.75" r="1.35" fill="#075985" />
                    <path d="M12.8 9.75h6.5M12.6 9l5.8-2.2M12.6 10.5l5.8 2.2" stroke="#075985" strokeWidth="1.25" strokeLinecap="round" />
                    <circle cx="19.5" cy="6.8" r="1.05" fill="#075985" />
                    <circle cx="20.2" cy="9.75" r="1.05" fill="#075985" />
                    <circle cx="19.5" cy="12.7" r="1.05" fill="#075985" />
                </svg>
            );

        case "cdn":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Isometric Edge Pedestal */}
                    <ellipse cx="16" cy="24.5" rx="9" ry="3.4" fill="#7DD3FC" stroke="#075985" strokeWidth="1.25" />
                    {/* Matte Shaded Edge Globe */}
                    <circle cx="16" cy="14" r="9.5" fill="#E0F2FE" />
                    <path d="M16 4.5a9.5 9.5 0 0 1 0 19c2.8 0 5-4.3 5-9.5s-2.2-9.5-5-9.5Z" fill="#7DD3FC" />
                    <ellipse cx="16" cy="14" rx="4.5" ry="9.5" stroke="#075985" strokeWidth="1.15" />
                    <path d="M6.8 11.5h18.4M6.8 16.5h18.4" stroke="#075985" strokeWidth="1.15" />
                    <circle cx="16" cy="14" r="9.5" stroke="#075985" strokeWidth="1.25" />
                </svg>
            );

        case "rate-limiter":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Token-Bucket Throttle Gate (Sky Blue Matte) */}
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#F0F9FF" />
                    <polygon points="5.5,10.05 16,15.3 16,26.5 5.5,21.25" fill="#BAE6FD" />
                    <polygon points="26.5,10.05 16,15.3 16,26.5 26.5,21.25" fill="#38BDF8" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3v11.2" stroke="#0284C7" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,21.25 16,26.5 5.5,21.25 5.5,10.05" stroke="#075985" strokeWidth="1.25" strokeLinejoin="round" />
                    <path d="M11.5 10.6a4.8 2.6 0 1 1 9 0" stroke="#075985" strokeWidth="1.35" strokeLinecap="round" />
                    <path d="M16 10.6 18.8 8.7" stroke="#0C4A6E" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
            );

        case "circuit-breaker":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Breaker Switch Housing (Sky Blue Matte) */}
                    <polygon points="16,5 26.5,10.25 16,15.5 5.5,10.25" fill="#F0F9FF" />
                    <polygon points="5.5,10.25 16,15.5 16,26 5.5,20.75" fill="#BAE6FD" />
                    <polygon points="26.5,10.25 16,15.5 16,26 26.5,20.75" fill="#38BDF8" />
                    <path d="M5.5 10.25 16 15.5 26.5 10.25M16 15.5V26" stroke="#0284C7" strokeWidth="0.9" />
                    <polygon points="16,5 26.5,10.25 26.5,20.75 16,26 5.5,20.75 5.5,10.25" stroke="#075985" strokeWidth="1.25" strokeLinejoin="round" />
                    <circle cx="11.5" cy="10.25" r="1.25" fill="#075985" />
                    <circle cx="20.5" cy="10.25" r="1.25" fill="#075985" />
                    <path d="M12.6 9.8 19.2 7.8" stroke="#0C4A6E" strokeWidth="1.45" strokeLinecap="round" />
                </svg>
            );

        case "service-mesh":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Sidecar Proxy Lattice (Sky Blue Matte) */}
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#F0F9FF" />
                    <polygon points="5.5,10.05 16,15.3 16,26 5.5,20.75" fill="#BAE6FD" />
                    <polygon points="26.5,10.05 16,15.3 16,26 26.5,20.75" fill="#38BDF8" />
                    <path d="M10.75 7.4 21.25 12.7M21.25 7.4 10.75 12.7" stroke="#075985" strokeWidth="1.15" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3V26" stroke="#0284C7" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,20.75 16,26 5.5,20.75 5.5,10.05" stroke="#075985" strokeWidth="1.25" strokeLinejoin="round" />
                </svg>
            );

        // ── Security (Amber: top #FFFBEB, left #FDE68A, right #FBBF24, stroke #92400E) ──
        case "auth-service":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Extruded Depth Edge */}
                    <path
                        d="M17.4 4.8 26.8 8.3v7c0 5.7-4 9.7-9.4 11.5V4.8Z"
                        fill="#F59E0B"
                        stroke="#92400E"
                        strokeWidth="1.25"
                        strokeLinejoin="round"
                    />
                    {/* Matte Front Shield Plane */}
                    <path
                        d="M15.5 4.2 6.2 7.8v7c0 5.7 4 9.7 9.3 11.5 5.3-1.8 9.3-5.8 9.3-11.5v-7L15.5 4.2Z"
                        fill="#FEF3C7"
                        stroke="#92400E"
                        strokeWidth="1.25"
                        strokeLinejoin="round"
                    />
                    <path d="m11.5 14.8 2.8 2.8 5.2-5.2" stroke="#78350F" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        case "secrets-manager":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Vault Shackle */}
                    <path d="M12.5 11.5V8.5c0-2 1.6-3.5 3.5-3.5s3.5 1.5 3.5 3.5v3" stroke="#92400E" strokeWidth="1.65" strokeLinecap="round" />
                    {/* 3D Isometric Vault Body */}
                    <polygon points="16,9.5 25,14 16,18.5 7,14" fill="#FFFBEB" />
                    <polygon points="7,14 16,18.5 16,27.5 7,23" fill="#FDE68A" />
                    <polygon points="25,14 16,18.5 16,27.5 25,23" fill="#FBBF24" />
                    <path d="M7 14 16 18.5 25 14M16 18.5v9" stroke="#D97706" strokeWidth="0.9" />
                    <polygon points="16,9.5 25,14 25,23 16,27.5 7,23 7,14" stroke="#92400E" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Keyhole */}
                    <circle cx="11.5" cy="19.5" r="1.3" fill="#78350F" />
                    <path d="M11.5 20.8v2.2" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
            );

        case "waf-firewall":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Brick Barrier (Amber Matte) */}
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#FFFBEB" />
                    <polygon points="5.5,10.05 16,15.3 16,26.5 5.5,21.25" fill="#FDE68A" />
                    <polygon points="26.5,10.05 16,15.3 16,26.5 26.5,21.25" fill="#FBBF24" />
                    <path d="M5.5 13.8 16 19.05 26.5 13.8M5.5 17.6 16 22.85 26.5 17.6" stroke="#92400E" strokeWidth="1.05" />
                    <path d="M10.75 12.7v3.8M21.25 12.7v3.8M16 15.3v11.2" stroke="#92400E" strokeWidth="0.95" />
                    <polygon points="16,4.8 26.5,10.05 26.5,21.25 16,26.5 5.5,21.25 5.5,10.05" stroke="#92400E" strokeWidth="1.25" strokeLinejoin="round" />
                </svg>
            );

        case "auth-idp":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric OIDC/SSO Token Prism (Amber Matte) */}
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#FFFBEB" />
                    <polygon points="5.5,10.05 16,15.3 16,26 5.5,20.75" fill="#FDE68A" />
                    <polygon points="26.5,10.05 16,15.3 16,26 26.5,20.75" fill="#FBBF24" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3V26" stroke="#D97706" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,20.75 16,26 5.5,20.75 5.5,10.05" stroke="#92400E" strokeWidth="1.25" strokeLinejoin="round" />
                    <circle cx="14.6" cy="9.8" r="1.7" fill="#78350F" />
                    <path d="m16.2 10.5 3.6 1.8" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            );

        // ── Observability (Blue: top #EFF6FF, left #BFDBFE, right #60A5FA, stroke #1E40AF) ──
        case "monitoring":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Telemetry Console */}
                    <polygon points="16,5 27,10.5 16,16 5,10.5" fill="#EFF6FF" />
                    <polygon points="5,10.5 16,16 16,26.5 5,21" fill="#BFDBFE" />
                    <polygon points="27,10.5 16,16 16,26.5 27,21" fill="#60A5FA" />
                    <path d="M5 10.5 16 16 27 10.5M16 16v10.5" stroke="#2563EB" strokeWidth="0.9" />
                    <polygon points="16,5 27,10.5 27,21 16,26.5 5,21 5,10.5" stroke="#1E40AF" strokeWidth="1.25" strokeLinejoin="round" />
                    {/* Pulse Waveform & Metric Bars */}
                    <path d="M6.8 16.5h2.2l1.3-2.5 1.8 4.4 1.3-2.2h1.6" stroke="#1E3A8A" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M19 22v-3.5M21.8 20.6v-5M24.6 19.2v-6.2" stroke="#1E3A8A" strokeWidth="1.45" strokeLinecap="round" />
                </svg>
            );

        case "log-aggregator":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Stacked Log Index Cube */}
                    <polygon points="16,4.5 26,9.5 16,14.5 6,9.5" fill="#EFF6FF" />
                    <polygon points="6,9.5 16,14.5 16,26.5 6,21.5" fill="#BFDBFE" />
                    <polygon points="26,9.5 16,14.5 16,26.5 26,21.5" fill="#60A5FA" />
                    <path d="M6 9.5 16 14.5 26 9.5M16 14.5v12" stroke="#2563EB" strokeWidth="0.9" />
                    <path d="M6 15.5 16 20.5 26 15.5" stroke="#1E40AF" strokeWidth="1.15" strokeLinejoin="round" />
                    <polygon points="16,4.5 26,9.5 26,21.5 16,26.5 6,21.5 6,9.5" stroke="#1E40AF" strokeWidth="1.25" strokeLinejoin="round" />
                    <path d="M8.5 13.5 13.5 16M8.5 19.5 13.5 22" stroke="#1E3A8A" strokeWidth="1.35" strokeLinecap="round" />
                </svg>
            );

        case "tracing":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Distributed Span Cube */}
                    <polygon points="16,5 26.5,10.25 16,15.5 5.5,10.25" fill="#EFF6FF" />
                    <polygon points="5.5,10.25 16,15.5 16,26.5 5.5,21.25" fill="#BFDBFE" />
                    <polygon points="26.5,10.25 16,15.5 16,26.5 26.5,21.25" fill="#60A5FA" />
                    <path d="M5.5 10.25 16 15.5 26.5 10.25M16 15.5v11" stroke="#2563EB" strokeWidth="0.9" />
                    <polygon points="16,5 26.5,10.25 26.5,21.25 16,26.5 5.5,21.25 5.5,10.25" stroke="#1E40AF" strokeWidth="1.25" strokeLinejoin="round" />
                    <path d="M8 14.5 12.5 16.75M10 18.25 14.5 20.5M18 17.5 23.5 14.75M19.5 20.75 24.5 18.25" stroke="#1E3A8A" strokeWidth="1.45" strokeLinecap="round" />
                </svg>
            );

        case "observability":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric Unified Telemetry Hub (Blue Matte) */}
                    <polygon points="16,4.8 26.5,10.05 16,15.3 5.5,10.05" fill="#EFF6FF" />
                    <polygon points="5.5,10.05 16,15.3 16,26 5.5,20.75" fill="#BFDBFE" />
                    <polygon points="26.5,10.05 16,15.3 16,26 26.5,20.75" fill="#60A5FA" />
                    <path d="M5.5 10.05 16 15.3 26.5 10.05M16 15.3V26" stroke="#2563EB" strokeWidth="0.9" />
                    <polygon points="16,4.8 26.5,10.05 26.5,20.75 16,26 5.5,20.75 5.5,10.05" stroke="#1E40AF" strokeWidth="1.25" strokeLinejoin="round" />
                    <path d="M10.5 10.1h2.2l1.4-2 2 3.8 1.5-1.8h3.9" stroke="#1E3A8A" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        // ── External & User (Slate: top #F8FAFC, left #CBD5E1, right #94A3B8, stroke #1E293B) ──
        case "external-api":
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* 3D Isometric External Integration Node */}
                    <polygon points="16,6 26.5,11.25 16,16.5 5.5,11.25" fill="#F8FAFC" />
                    <polygon points="5.5,11.25 16,16.5 16,26.5 5.5,21.25" fill="#CBD5E1" />
                    <polygon points="26.5,11.25 16,16.5 16,26.5 26.5,21.25" fill="#94A3B8" />
                    <path d="M5.5 11.25 16 16.5 26.5 11.25M16 16.5v10" stroke="#475569" strokeWidth="0.9" />
                    <polygon points="16,6 26.5,11.25 26.5,21.25 16,26.5 5.5,21.25 5.5,11.25" stroke="#1E293B" strokeWidth="1.25" strokeLinejoin="round" />
                    <path d="M13.5 12.2 19 9.5m0 0h-3.6m3.6 0v2.8" stroke="#0F172A" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );

        case "user":
        default:
            return (
                <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
                    {/* Isometric Pedestal */}
                    <ellipse cx="16" cy="24.8" rx="9" ry="3.3" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.25" />
                    {/* Two-Tone Matte Bust */}
                    <path d="M8.5 23.8c1-4 4-6.2 7.5-6.2s6.5 2.2 7.5 6.2" fill="#94A3B8" />
                    <path d="M8.5 23.8c1-4 4-6.2 7.5-6.2v6.2H8.5Z" fill="#E2E8F0" />
                    <path d="M8.5 23.8c1-4 4-6.2 7.5-6.2s6.5 2.2 7.5 6.2" stroke="#1E293B" strokeWidth="1.25" strokeLinecap="round" />
                    <circle cx="16" cy="11.2" r="4.3" fill="#F8FAFC" />
                    <path d="M16 6.9a4.3 4.3 0 0 1 0 8.6V6.9Z" fill="#CBD5E1" />
                    <circle cx="16" cy="11.2" r="4.3" stroke="#1E293B" strokeWidth="1.25" />
                </svg>
            );
    }
}

const BADGE_BY_CATEGORY: Record<string, { badgeBg: string; ringColor: string }> = {
    // Software System Design Categories
    Compute: { badgeBg: "bg-indigo-100 text-indigo-800", ringColor: "ring-indigo-500/50" },
    Data: { badgeBg: "bg-teal-100 text-teal-800", ringColor: "ring-teal-500/50" },
    Messaging: { badgeBg: "bg-purple-100 text-purple-800", ringColor: "ring-purple-500/50" },
    Networking: { badgeBg: "bg-sky-100 text-sky-800", ringColor: "ring-sky-500/50" },
    Security: { badgeBg: "bg-amber-100 text-amber-800", ringColor: "ring-amber-500/50" },
    Observability: { badgeBg: "bg-blue-100 text-blue-800", ringColor: "ring-blue-500/50" },
    Operations: { badgeBg: "bg-blue-100 text-blue-800", ringColor: "ring-blue-500/50" },
    External: { badgeBg: "bg-slate-200 text-slate-800", ringColor: "ring-slate-500/50" },
    // IoT Simulator Categories
    "Sensors & Actuators": { badgeBg: "bg-emerald-100 text-emerald-800", ringColor: "ring-emerald-500/50" },
    "Field Gateways": { badgeBg: "bg-cyan-100 text-cyan-800", ringColor: "ring-cyan-500/50" },
    "Edge & Fog": { badgeBg: "bg-violet-100 text-violet-800", ringColor: "ring-violet-500/50" },
    "Cloud IoT Core": { badgeBg: "bg-fuchsia-100 text-fuchsia-800", ringColor: "ring-fuchsia-500/50" },
    "Time-Series & Analytics": { badgeBg: "bg-teal-100 text-teal-800", ringColor: "ring-teal-500/50" },
};

const KNOWN_TEMPLATE_KEYS = new Set([
    "backend-service",
    "frontend-app",
    "worker",
    "serverless-function",
    "relational-database",
    "nosql-database",
    "cache",
    "object-storage",
    "message-queue",
    "event-streaming",
    "api-gateway",
    "load-balancer",
    "cdn",
    "auth-service",
    "secrets-manager",
    "monitoring",
    "log-aggregator",
    "tracing",
    "external-api",
    "user",
    // Phase 1: 12 Dedicated Stack & Distributed Infrastructure Components
    "redis",
    "cassandra",
    "kafka",
    "rate-limiter",
    "waf-firewall",
    "read-replica",
    "search-engine",
    "circuit-breaker",
    "notification-service",
    "service-mesh",
    "auth-idp",
    "observability",
]);

const TYPE_TO_TEMPLATE_ID: Record<string, string> = {
    service: "backend-service",
    backend: "backend-service",
    application: "frontend-app",
    frontend: "frontend-app",
    client: "frontend-app",
    worker: "worker",
    function: "serverless-function",
    serverless: "serverless-function",
    database: "relational-database",
    cache: "cache",
    storage: "object-storage",
    queue: "message-queue",
    streaming: "event-streaming",
    gateway: "api-gateway",
    "load-balancer": "load-balancer",
    cdn: "cdn",
    auth: "auth-service",
    secrets: "secrets-manager",
    monitoring: "monitoring",
    logging: "log-aggregator",
    tracing: "tracing",
    external: "external-api",
    actor: "user",
    user: "user",
};

const IOT_NODE_TYPES = new Set([
    "sensor",
    "actuator",
    "iot-gateway",
    "edge-compute",
    "mqtt-broker",
    "digital-twin",
    "timeseries-db",
    "stream-engine",
    "ota-service",
]);

function resolveIoTSymbolTheme(
    normalizedTemplate: string,
    normalizedType: string,
    category: string
): SymbolTheme | null {
    const isIoT =
        IOT_NODE_TYPES.has(normalizedType) ||
        normalizedTemplate.startsWith("iot-") ||
        category === "Sensors & Actuators" ||
        category === "Field Gateways" ||
        category === "Edge & Fog" ||
        category === "Cloud IoT Core" ||
        category === "Time-Series & Analytics";

    if (!isIoT) return null;

    // 1. Sub-categorized IoT Hardware & Domain Differentiation
    if (
        normalizedTemplate.includes("ir-") ||
        normalizedTemplate.includes("pir") ||
        normalizedTemplate.includes("tof") ||
        normalizedTemplate.includes("proximity") ||
        normalizedTemplate.includes("breakbeam")
    ) {
        return {
            templateKey: "iot-ir-proximity",
            badgeBg: "bg-pink-100 text-pink-800",
            ringColor: "ring-pink-500/50",
            renderGlyph: (className: string) => (
                <ArchitecturalIsometricGlyph templateKey="iot-ir-proximity" className={className} />
            ),
        };
    }

    if (
        normalizedTemplate.includes("cam") ||
        normalizedTemplate.includes("camera") ||
        normalizedTemplate.includes("vision") ||
        normalizedTemplate.includes("onvif") ||
        normalizedTemplate.includes("nvr")
    ) {
        return {
            templateKey: "iot-camera-vision",
            badgeBg: "bg-indigo-100 text-indigo-800",
            ringColor: "ring-indigo-500/50",
            renderGlyph: (className: string) => (
                <ArchitecturalIsometricGlyph templateKey="iot-camera-vision" className={className} />
            ),
        };
    }

    if (
        normalizedTemplate.includes("lidar") ||
        normalizedTemplate.includes("radar") ||
        normalizedTemplate.includes("mmwave")
    ) {
        return {
            templateKey: "iot-lidar-radar",
            badgeBg: "bg-violet-100 text-violet-800",
            ringColor: "ring-violet-500/50",
            renderGlyph: (className: string) => (
                <ArchitecturalIsometricGlyph templateKey="iot-lidar-radar" className={className} />
            ),
        };
    }

    if (
        normalizedTemplate.includes("rfid") ||
        normalizedTemplate.includes("nfc")
    ) {
        return {
            templateKey: "iot-rfid-nfc",
            badgeBg: "bg-cyan-100 text-cyan-800",
            ringColor: "ring-cyan-500/50",
            renderGlyph: (className: string) => (
                <ArchitecturalIsometricGlyph templateKey="iot-rfid-nfc" className={className} />
            ),
        };
    }

    if (
        normalizedTemplate.includes("biometric") ||
        normalizedTemplate.includes("fingerprint") ||
        normalizedTemplate.includes("turnstile")
    ) {
        return {
            templateKey: "iot-biometric",
            badgeBg: "bg-rose-100 text-rose-800",
            ringColor: "ring-rose-500/50",
            renderGlyph: (className: string) => (
                <ArchitecturalIsometricGlyph templateKey="iot-biometric" className={className} />
            ),
        };
    }

    // 2. Primary IoT Node Type Mapping
    switch (normalizedType) {
        case "actuator":
            return {
                templateKey: "iot-actuator",
                badgeBg: "bg-orange-100 text-orange-800",
                ringColor: "ring-orange-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-actuator" className={className} />
                ),
            };
        case "iot-gateway":
            return {
                templateKey: "iot-gateway",
                badgeBg: "bg-cyan-100 text-cyan-800",
                ringColor: "ring-cyan-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-gateway" className={className} />
                ),
            };
        case "edge-compute":
            return {
                templateKey: "iot-edge-compute",
                badgeBg: "bg-violet-100 text-violet-800",
                ringColor: "ring-violet-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-edge-compute" className={className} />
                ),
            };
        case "mqtt-broker":
            return {
                templateKey: "iot-mqtt-broker",
                badgeBg: "bg-fuchsia-100 text-fuchsia-800",
                ringColor: "ring-fuchsia-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-mqtt-broker" className={className} />
                ),
            };
        case "digital-twin":
            return {
                templateKey: "iot-digital-twin",
                badgeBg: "bg-indigo-100 text-indigo-800",
                ringColor: "ring-indigo-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-digital-twin" className={className} />
                ),
            };
        case "timeseries-db":
            return {
                templateKey: "iot-timeseries-db",
                badgeBg: "bg-emerald-100 text-emerald-800",
                ringColor: "ring-emerald-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-timeseries-db" className={className} />
                ),
            };
        case "stream-engine":
            return {
                templateKey: "iot-stream-engine",
                badgeBg: "bg-purple-100 text-purple-800",
                ringColor: "ring-purple-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-stream-engine" className={className} />
                ),
            };
        case "ota-service":
            return {
                templateKey: "iot-ota-service",
                badgeBg: "bg-lime-100 text-lime-800",
                ringColor: "ring-lime-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-ota-service" className={className} />
                ),
            };
        case "sensor":
        default:
            return {
                templateKey: "iot-sensor",
                badgeBg: "bg-emerald-100 text-emerald-800",
                ringColor: "ring-emerald-500/50",
                renderGlyph: (className: string) => (
                    <ArchitecturalIsometricGlyph templateKey="iot-sensor" className={className} />
                ),
            };
    }
}

/** Resolve an architectural 3D isometric matte symbol theme for Software & IoT catalog templates. */
export function resolveNodeSymbolTheme(
    templateId: string | undefined,
    nodeType: string,
    category: string
): SymbolTheme {
    const normalizedTemplate = templateId?.trim().toLowerCase() ?? "";
    const normalizedType = nodeType.trim().toLowerCase();

    const iotTheme = resolveIoTSymbolTheme(normalizedTemplate, normalizedType, category);
    if (iotTheme) {
        return iotTheme;
    }

    let templateKey = "backend-service";

    if (KNOWN_TEMPLATE_KEYS.has(normalizedTemplate)) {
        templateKey = normalizedTemplate;
    } else {
        if (TYPE_TO_TEMPLATE_ID[normalizedType]) {
            templateKey = TYPE_TO_TEMPLATE_ID[normalizedType];
        } else {
            const normalizedCat = category.trim().toLowerCase();
            if (normalizedCat === "data") templateKey = "relational-database";
            else if (normalizedCat === "messaging") templateKey = "message-queue";
            else if (normalizedCat === "networking") templateKey = "api-gateway";
            else if (normalizedCat === "security") templateKey = "auth-service";
            else if (normalizedCat === "observability" || normalizedCat === "operations") templateKey = "monitoring";
            else if (normalizedCat === "external") templateKey = "external-api";
        }
    }

    const palette =
        BADGE_BY_CATEGORY[category] ?? {
            badgeBg: "bg-slate-200 text-slate-800",
            ringColor: "ring-sky-500/50",
        };

    return {
        templateKey,
        badgeBg: palette.badgeBg,
        ringColor: palette.ringColor,
        renderGlyph: (className: string) => (
            <ArchitecturalIsometricGlyph templateKey={templateKey} className={className} />
        ),
    };
}