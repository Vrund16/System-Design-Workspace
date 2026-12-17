import {
    BookOpen,
    Check,
    Copy,
    Download,
    FileText,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge, Button } from "../../components/ui";
import { useCurrency } from "../currency";
import {
    generateArchitectureDecisionRecord,
    generateOperationalRunbook,
    type DocumentationGeneratorInput,
} from "./adrRunbookGenerator";

export interface DocumentationExportModalProps {
    open: boolean;
    onClose: () => void;
    generatorInput: Omit<DocumentationGeneratorInput, "currency" | "exchangeRate">;
}

export function DocumentationExportModal({
    open,
    onClose,
    generatorInput,
}: DocumentationExportModalProps) {
    const { currency, rate } = useCurrency();
    const [activeDoc, setActiveDoc] = useState<"adr" | "runbook">("adr");
    const [copied, setCopied] = useState(false);

    const fullInput: DocumentationGeneratorInput = useMemo(
        () => ({
            ...generatorInput,
            currency,
            exchangeRate: rate,
        }),
        [generatorInput, currency, rate]
    );

    const adrMarkdown = useMemo(
        () => generateArchitectureDecisionRecord(fullInput),
        [fullInput]
    );

    const runbookMarkdown = useMemo(
        () => generateOperationalRunbook(fullInput),
        [fullInput]
    );

    if (!open) return null;

    const currentMarkdown = activeDoc === "adr" ? adrMarkdown : runbookMarkdown;
    const slug = generatorInput.projectName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "architecture";
    const filename =
        activeDoc === "adr" ? `${slug}-ADR-001.md` : `${slug}-RUNBOOK.md`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(currentMarkdown);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Fallback ignored if clipboard blocked
        }
    };

    const handleDownload = () => {
        const blob = new Blob([currentMarkdown], {
            type: "text/markdown;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const link = window.document.createElement("a");
        link.href = url;
        link.download = filename;
        window.document.body.appendChild(link);
        link.click();
        window.document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Architecture ADR and Runbook Exporter"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
            <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                            <FileText className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-bold text-slate-900">
                                    Architecture Docs & Runbook Generator
                                </h2>
                                <Badge tone="info">{currency}</Badge>
                            </div>
                            <p className="text-xs text-slate-500">
                                Auto-synthesized from live topology, TCO breakdown, simulation KPIs & A/B diffs
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close documentation modal"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Document Switcher & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-2.5">
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveDoc("adr");
                                setCopied(false);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${activeDoc === "adr"
                                    ? "bg-white text-indigo-950 shadow-2xs"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                        >
                            <FileText className="h-3.5 w-3.5 text-indigo-600" />
                            <span>ADR-001 (Design & TCO)</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setActiveDoc("runbook");
                                setCopied(false);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${activeDoc === "runbook"
                                    ? "bg-white text-indigo-950 shadow-2xs"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                        >
                            <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Operational Runbook</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleCopy()}
                            leftIcon={
                                copied ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                )
                            }
                        >
                            {copied ? "Copied Markdown" : "Copy Markdown"}
                        </Button>

                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleDownload}
                            leftIcon={<Download className="h-3.5 w-3.5" />}
                        >
                            Download {filename}
                        </Button>
                    </div>
                </div>

                {/* Markdown Preview */}
                <div className="flex-1 overflow-y-auto bg-slate-950 p-5">
                    <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-100">
                        {currentMarkdown}
                    </pre>
                </div>
            </div>
        </div>
    );
}