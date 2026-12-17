import type { ArchitectureDocument } from "../../types/architecture";
import { serializeArchitectureJson, toSafeFilename } from "./documentCodec";

function triggerDataDownload(href: string, filename: string): void {
    const link = window.document.createElement("a");
    link.href = href;
    link.download = filename;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
}

/** Trigger a client-side download of the canonical ArchitectureDocument JSON. */
export function downloadArchitectureJson(
    document: ArchitectureDocument,
    projectName: string
): void {
    const content = serializeArchitectureJson(document);
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
        triggerDataDownload(url, toSafeFilename(projectName, "json"));
    } finally {
        URL.revokeObjectURL(url);
    }
}