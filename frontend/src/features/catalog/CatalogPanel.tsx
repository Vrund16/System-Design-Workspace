import {
    Boxes,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    GripVertical,
    Plus,
    Search,
    X,
} from "lucide-react";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type DragEvent,
} from "react";

import { listCatalogTemplates, type CatalogTemplate } from "../../api/catalog";
import { getApiErrorMessage } from "../../api/client";
import {
    Badge,
    Button,
    CatalogSkeleton,
    EmptyState,
    ErrorState,
} from "../../components/ui";
import { resolveNodeSymbolTheme } from "../canvas/nodeSymbols";

export const CATALOG_DND_MIME = "application/x-aew-catalog-template";

export interface CatalogPanelProps {
    onAddTemplate: (template: CatalogTemplate) => void;
}

const ALL_CATEGORIES = "All";

const PREFERRED_CATEGORY_ORDER = [
    "Compute",
    "Data",
    "Messaging",
    "Networking",
    "Security",
    "Observability",
    "Operations",
    "External",
    "Sensors & Actuators",
    "Field Gateways",
    "Edge & Fog",
    "Cloud IoT Core",
    "Time-Series & Analytics",
];

const EXTENDED_AI_REALTIME_TEMPLATES: CatalogTemplate[] = [
    {
        id: "llm-inference",
        type: "service",
        category: "Compute",
        name: "LLM Inference Worker",
        technology: "vLLM / TensorRT-LLM",
        description:
            "GPU-accelerated foundation model inference server for token generation.",
        icon: "🧠",
    },
    {
        id: "vector-database",
        type: "database",
        category: "Data",
        name: "Vector Database",
        technology: "Pinecone / pgvector / Qdrant",
        description:
            "Stores high-dimensional embeddings for semantic similarity and RAG retrieval.",
        icon: "🧬",
    },
    {
        id: "semantic-cache",
        type: "cache",
        category: "Data",
        name: "Semantic Cache",
        technology: "RedisVL / GPTCache",
        description:
            "Caches LLM responses by prompt embedding similarity to cut GPU load and latency.",
        icon: "⚡",
    },
    {
        id: "websocket-gateway",
        type: "gateway",
        category: "Networking",
        name: "WebSocket Realtime Gateway",
        technology: "Envoy / Socket.IO / Ably",
        description:
            "Maintains persistent bidirectional connections for live streaming and push updates.",
        icon: "🔌",
    },
];

function sortCategories(categories: string[]): string[] {
    return [...categories].sort((a, b) => {
        const idxA = PREFERRED_CATEGORY_ORDER.indexOf(a);
        const idxB = PREFERRED_CATEGORY_ORDER.indexOf(b);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.localeCompare(b);
    });
}

export function CatalogPanel({ onAddTemplate }: CatalogPanelProps) {
    const [templates, setTemplates] = useState<CatalogTemplate[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] =
        useState<string>(ALL_CATEGORIES);
    const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
        () => new Set()
    );
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const categoryTabsRef = useRef<HTMLDivElement | null>(null);

    const updateCategoryScrollState = useCallback(() => {
        const el = categoryTabsRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 4);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }, []);

    const scrollCategoryTabs = useCallback((direction: "left" | "right") => {
        const el = categoryTabsRef.current;
        if (!el) return;
        el.scrollBy({
            left: direction === "left" ? -140 : 140,
            behavior: "smooth",
        });
    }, []);

    const fetchTemplates = useCallback(async () => {
        setIsLoading(true);
        setLoadError(null);
        try {
            const items = await listCatalogTemplates();
            const existingIds = new Set(items.map((t) => t.id));
            const combined = [
                ...items,
                ...EXTENDED_AI_REALTIME_TEMPLATES.filter(
                    (t) => !existingIds.has(t.id)
                ),
            ];

            const orderedCategories = sortCategories(
                Array.from(new Set(combined.map((t) => t.category)))
            );
            const groupedByCategory = new Map<string, CatalogTemplate[]>();
            for (const cat of orderedCategories) {
                groupedByCategory.set(cat, []);
            }
            for (const tpl of combined) {
                groupedByCategory.get(tpl.category)?.push(tpl);
            }

            const sortedTemplates: CatalogTemplate[] = [];
            for (const cat of orderedCategories) {
                sortedTemplates.push(...(groupedByCategory.get(cat) ?? []));
            }

            setTemplates(sortedTemplates);
        } catch (error) {
            setLoadError(
                getApiErrorMessage(error, "Unable to load component catalog.")
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchTemplates();
    }, [fetchTemplates]);

    const categories = useMemo(() => {
        const seen = new Set<string>();
        for (const tpl of templates) {
            seen.add(tpl.category);
        }
        return [ALL_CATEGORIES, ...sortCategories(Array.from(seen))];
    }, [templates]);

    useEffect(() => {
        updateCategoryScrollState();
        window.addEventListener("resize", updateCategoryScrollState);
        return () =>
            window.removeEventListener("resize", updateCategoryScrollState);
    }, [categories, isLoading, updateCategoryScrollState]);

    const filteredTemplates = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return templates.filter((tpl) => {
            if (
                selectedCategory !== ALL_CATEGORIES &&
                tpl.category !== selectedCategory
            ) {
                return false;
            }
            if (!q) return true;
            return (
                tpl.name.toLowerCase().includes(q) ||
                tpl.technology.toLowerCase().includes(q) ||
                tpl.description.toLowerCase().includes(q) ||
                tpl.category.toLowerCase().includes(q)
            );
        });
    }, [templates, selectedCategory, searchQuery]);

    const groupedSections = useMemo(() => {
        const groups = new Map<string, CatalogTemplate[]>();
        for (const tpl of filteredTemplates) {
            const list = groups.get(tpl.category) ?? [];
            list.push(tpl);
            groups.set(tpl.category, list);
        }
        return sortCategories(Array.from(groups.keys())).map((category) => ({
            category,
            items: groups.get(category) ?? [],
        }));
    }, [filteredTemplates]);

    const toggleCategoryCollapse = useCallback((category: string) => {
        setCollapsedCategories((prev) => {
            const next = new Set(prev);
            if (next.has(category)) {
                next.delete(category);
            } else {
                next.add(category);
            }
            return next;
        });
    }, []);

    const handleDragStart = useCallback(
        (event: DragEvent<HTMLLIElement>, template: CatalogTemplate) => {
            const serialized = JSON.stringify(template);
            event.dataTransfer.setData(CATALOG_DND_MIME, serialized);
            event.dataTransfer.setData("text/plain", serialized);
            event.dataTransfer.effectAllowed = "copyMove";
        },
        []
    );

    const renderTemplateCard = (template: CatalogTemplate) => {
        const theme = resolveNodeSymbolTheme(
            template.id,
            template.type,
            template.category
        );
        const hasTech =
            Boolean(template.technology) &&
            template.technology !== "—" &&
            template.technology !== "â€”";

        return (
            <li
                key={template.id}
                draggable
                onDragStart={(e) => handleDragStart(e, template)}
                title="Drag onto canvas or click Add"
                className="group cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-2xs transition-[transform,opacity,border-color,background-color] duration-150 ease-out hover:border-indigo-300/80 hover:bg-slate-50/70 active:cursor-grabbing active:opacity-85"
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                        <GripVertical
                            className="mt-2.5 h-3.5 w-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500"
                            aria-hidden="true"
                        />

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 ring-1 ring-slate-200/80 transition-transform duration-150 ease-out group-hover:scale-105">
                            {theme.renderGlyph(
                                "h-7 w-7 drop-shadow-[0_2px_3px_rgba(15,23,42,0.18)]"
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p
                                title={template.name}
                                className="truncate text-xs font-semibold leading-snug text-slate-900"
                            >
                                {template.name}
                            </p>

                            <div className="mt-1 flex items-center gap-1.5 overflow-hidden">
                                <span
                                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${theme.badgeBg}`}
                                >
                                    {template.category}
                                </span>
                                {hasTech ? (
                                    <span
                                        title={template.technology}
                                        className="truncate text-[11px] font-medium text-slate-600"
                                    >
                                        {template.technology}
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    </div>

                    <div className="shrink-0">
                        <Button
                            variant="secondary"
                            size="sm"
                            aria-label={`Add ${template.name} to canvas`}
                            onClick={() => onAddTemplate({ ...template })}
                            leftIcon={<Plus className="h-3 w-3" aria-hidden="true" />}
                        >
                            Add
                        </Button>
                    </div>
                </div>

                {template.description ? (
                    <p className="mt-2 line-clamp-2 pl-[58px] text-[11px] font-medium leading-relaxed text-slate-600">
                        {template.description}
                    </p>
                ) : null}
            </li>
        );
    };

    const showGroupedSections =
        selectedCategory === ALL_CATEGORIES &&
        !searchQuery.trim() &&
        groupedSections.length > 1;

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-slate-200 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                        Component Catalog
                    </h2>
                    <Badge tone="neutral">{templates.length} templates</Badge>
                </div>

                <div className="relative mt-3">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                    />
                    <input
                        type="text"
                        role="searchbox"
                        aria-label="Search catalog"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search name or technology..."
                        className="h-8 w-full rounded-md border border-slate-300 bg-white pr-7 pl-8 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none focus-visible:outline-none"
                    />
                    {searchQuery ? (
                        <button
                            type="button"
                            aria-label="Clear catalog search"
                            onClick={() => setSearchQuery("")}
                            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-900"
                        >
                            <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                    ) : null}
                </div>

                {!isLoading && !loadError && categories.length > 1 ? (
                    <div className="relative mt-2.5 flex items-center">
                        {canScrollLeft ? (
                            <button
                                type="button"
                                onClick={() => scrollCategoryTabs("left")}
                                aria-label="Scroll categories left"
                                className="absolute left-0 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white/95 text-slate-600 shadow-xs backdrop-blur-xs transition-colors hover:bg-slate-50 hover:text-slate-900"
                            >
                                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        ) : null}

                        <div
                            ref={categoryTabsRef}
                            role="tablist"
                            aria-label="Catalog categories"
                            onScroll={updateCategoryScrollState}
                            className={`flex w-full items-center gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${canScrollLeft ? "pl-7" : ""
                                } ${canScrollRight ? "pr-7" : ""}`}
                        >
                            {categories.map((category) => {
                                const active = category === selectedCategory;
                                return (
                                    <button
                                        key={category}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setSelectedCategory(category)}
                                        className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${active
                                                ? "bg-slate-900 text-white"
                                                : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900"
                                            }`}
                                    >
                                        {category}
                                    </button>
                                );
                            })}
                        </div>

                        {canScrollRight ? (
                            <button
                                type="button"
                                onClick={() => scrollCategoryTabs("right")}
                                aria-label="Scroll categories right"
                                className="absolute right-0 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white/95 text-slate-600 shadow-xs backdrop-blur-xs transition-colors hover:bg-slate-50 hover:text-slate-900"
                            >
                                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        ) : null}
                    </div>
                ) : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {isLoading ? (
                    <CatalogSkeleton count={6} />
                ) : loadError ? (
                    <ErrorState
                        title="Catalog unavailable"
                        message={loadError}
                        onRetry={() => void fetchTemplates()}
                        retryLabel="Retry"
                    />
                ) : filteredTemplates.length === 0 ? (
                    <EmptyState
                        icon={<Boxes className="h-5 w-5" aria-hidden="true" />}
                        title="No matching templates"
                        description="Try a different search term or reset the category filter."
                        action={
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    setSearchQuery("");
                                    setSelectedCategory(ALL_CATEGORIES);
                                }}
                            >
                                Reset Filters
                            </Button>
                        }
                    />
                ) : showGroupedSections ? (
                    <div className="space-y-4" aria-label="Catalog categories list">
                        {groupedSections.map(({ category, items }) => {
                            const isCollapsed = collapsedCategories.has(category);
                            return (
                                <section key={category} aria-label={`${category} templates`}>
                                    <button
                                        type="button"
                                        onClick={() => toggleCategoryCollapse(category)}
                                        aria-expanded={!isCollapsed}
                                        className="mb-2 flex w-full items-center justify-between rounded-md px-1.5 py-1 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                                    >
                                        <span className="flex items-center gap-1">
                                            {isCollapsed ? (
                                                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                                            ) : (
                                                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                                            )}
                                            {category}
                                        </span>
                                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                                            {items.length}
                                        </span>
                                    </button>

                                    {!isCollapsed ? (
                                        <ul
                                            className="space-y-2.5"
                                            aria-label={`${category} catalog templates`}
                                        >
                                            {items.map((template) => renderTemplateCard(template))}
                                        </ul>
                                    ) : null}
                                </section>
                            );
                        })}
                    </div>
                ) : (
                    <ul className="space-y-2.5" aria-label="Catalog templates">
                        {filteredTemplates.map((template) => renderTemplateCard(template))}
                    </ul>
                )}
            </div>
        </div>
    );
}