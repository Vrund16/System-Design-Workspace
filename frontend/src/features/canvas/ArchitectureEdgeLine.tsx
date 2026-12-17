import {
    BaseEdge,
    EdgeLabelRenderer,
    getSmoothStepPath,
    Position,
    useReactFlow,
    type EdgeProps,
} from "@xyflow/react";
import {
    memo,
    useCallback,
    useRef,
    useState,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
} from "react";

import type { ArchitectureFlowEdge } from "./adapter";

export interface Waypoint {
    x: number;
    y: number;
}

function getPortStub(
    x: number,
    y: number,
    pos: Position,
    stub = 24
): Waypoint {
    switch (pos) {
        case Position.Left:
            return { x: x - stub, y };
        case Position.Right:
            return { x: x + stub, y };
        case Position.Top:
            return { x, y: y - stub };
        case Position.Bottom:
            return { x, y: y + stub };
    }
}

function connectOrthogonally(
    from: Waypoint,
    to: Waypoint,
    preferHorizontalFirst: boolean
): Waypoint[] {
    if (Math.abs(from.x - to.x) < 0.5 || Math.abs(from.y - to.y) < 0.5) {
        return [to];
    }
    if (preferHorizontalFirst) {
        return [{ x: to.x, y: from.y }, to];
    }
    return [{ x: from.x, y: to.y }, to];
}

function buildMultiWaypointOrthogonalPath(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    sourcePos: Position,
    targetPos: Position,
    waypoints: Waypoint[],
    radius = 12
): string {
    const isSourceHorizontal =
        sourcePos === Position.Left || sourcePos === Position.Right;
    const isTargetHorizontal =
        targetPos === Position.Left || targetPos === Position.Right;

    const sStub = getPortStub(sx, sy, sourcePos, 24);
    const tStub = getPortStub(tx, ty, targetPos, 24);

    const rawPoints: Waypoint[] = [{ x: sx, y: sy }, sStub];

    let prev = sStub;
    let horizontalNext = isSourceHorizontal;

    for (const wp of waypoints) {
        const leg = connectOrthogonally(prev, wp, horizontalNext);
        rawPoints.push(...leg);
        prev = wp;
        horizontalNext = !horizontalNext;
    }

    const finalLeg = connectOrthogonally(prev, tStub, !isTargetHorizontal);
    rawPoints.push(...finalLeg, { x: tx, y: ty });

    const deduped: Waypoint[] = [rawPoints[0]];
    for (let i = 1; i < rawPoints.length; i++) {
        const last = deduped[deduped.length - 1];
        if (Math.hypot(rawPoints[i].x - last.x, rawPoints[i].y - last.y) > 0.5) {
            deduped.push(rawPoints[i]);
        }
    }

    const clean: Waypoint[] = [];
    for (let i = 0; i < deduped.length; i++) {
        const pPrev = clean[clean.length - 1];
        const curr = deduped[i];
        const pNext = deduped[i + 1];
        if (pPrev && pNext) {
            const sameX =
                Math.abs(pPrev.x - curr.x) < 0.5 && Math.abs(curr.x - pNext.x) < 0.5;
            const sameY =
                Math.abs(pPrev.y - curr.y) < 0.5 && Math.abs(curr.y - pNext.y) < 0.5;
            if (sameX || sameY) continue;
        }
        clean.push(curr);
    }

    if (clean.length < 2) {
        return `M ${sx},${sy} L ${tx},${ty}`;
    }

    let d = `M ${clean[0].x},${clean[0].y}`;
    for (let i = 1; i < clean.length - 1; i++) {
        const p0 = clean[i - 1];
        const p1 = clean[i];
        const p2 = clean[i + 1];

        const d1 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const d2 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const r = Math.min(radius, d1 / 2, d2 / 2);

        if (r <= 0.5) {
            d += ` L ${p1.x},${p1.y}`;
            continue;
        }

        const ux1 = (p0.x - p1.x) / d1;
        const uy1 = (p0.y - p1.y) / d1;
        const ux2 = (p2.x - p1.x) / d2;
        const uy2 = (p2.y - p1.y) / d2;

        const startCornerX = p1.x + ux1 * r;
        const startCornerY = p1.y + uy1 * r;
        const endCornerX = p1.x + ux2 * r;
        const endCornerY = p1.y + uy2 * r;

        d += ` L ${startCornerX},${startCornerY} Q ${p1.x},${p1.y} ${endCornerX},${endCornerY}`;
    }
    const last = clean[clean.length - 1];
    d += ` L ${last.x},${last.y}`;

    return d;
}

function normalizeWaypoints(data: ArchitectureFlowEdge["data"]): Waypoint[] {
    if (Array.isArray(data?.waypoints)) {
        return data.waypoints.filter(
            (wp): wp is Waypoint =>
                Boolean(wp) &&
                typeof wp === "object" &&
                typeof wp.x === "number" &&
                typeof wp.y === "number"
        );
    }
    if (
        data?.controlPoint &&
        typeof data.controlPoint === "object" &&
        typeof (data.controlPoint as { x?: unknown }).x === "number" &&
        typeof (data.controlPoint as { y?: unknown }).y === "number"
    ) {
        return [data.controlPoint as Waypoint];
    }
    return [];
}

function findBestWaypointInsertIndex(
    start: Waypoint,
    end: Waypoint,
    existing: Waypoint[],
    point: Waypoint
): number {
    if (existing.length === 0) return 0;
    const chain = [start, ...existing, end];
    let bestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;

    for (let i = 0; i < chain.length - 1; i++) {
        const a = chain[i];
        const b = chain[i + 1];
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const dist = Math.hypot(point.x - midX, point.y - midY);
        if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
        }
    }
    return bestIdx;
}

function ArchitectureEdgeLineInner({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    label,
    selected,
    markerEnd,
    data,
}: EdgeProps<ArchitectureFlowEdge>) {
    const { screenToFlowPosition } = useReactFlow();
    const [liveWaypoints, setLiveWaypoints] = useState<Waypoint[] | null>(null);
    const draggingIndexRef = useRef<number | null>(null);
    const workingWaypointsRef = useRef<Waypoint[]>([]);

    const parallelIndex =
        typeof data?.parallelIndex === "number" ? data.parallelIndex : 0;
    const parallelCount =
        typeof data?.parallelCount === "number" ? data.parallelCount : 1;
    const isBrokenPath = Boolean(data?.isBrokenPath);
    const isSimulationActive = Boolean(data?.isSimulationActive);
    const isTracerEdge = Boolean(data?.isTracerEdge);
    const simRps =
        !isBrokenPath && typeof data?.simRps === "number" ? data.simRps : 0;
    const simCongested = Boolean(data?.simCongested);

    const storedWaypoints = normalizeWaypoints(data);
    const activeWaypoints = liveWaypoints ?? storedWaypoints;

    let edgePath: string;
    let labelX: number;
    let labelY: number;
    let defaultHandles: Waypoint[] = [];

    if (activeWaypoints.length > 0) {
        edgePath = buildMultiWaypointOrthogonalPath(
            sourceX,
            sourceY,
            targetX,
            targetY,
            sourcePosition,
            targetPosition,
            activeWaypoints,
            12
        );
        const midWp = activeWaypoints[Math.floor(activeWaypoints.length / 2)];
        labelX = midWp.x;
        labelY = midWp.y - 16;
    } else if (parallelCount <= 1) {
        [edgePath, labelX, labelY] = getSmoothStepPath({
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
            borderRadius: 12,
        });
        defaultHandles = [{ x: labelX, y: labelY }];
    } else {
        const isSourceHorizontal =
            sourcePosition === Position.Left || sourcePosition === Position.Right;
        const isTargetHorizontal =
            targetPosition === Position.Left || targetPosition === Position.Right;
        const isBothVertical = !isSourceHorizontal && !isTargetHorizontal;

        const isOuterHorizontalWrap =
            (sourcePosition === Position.Left &&
                targetPosition === Position.Right &&
                sourceX < targetX) ||
            (sourcePosition === Position.Right &&
                targetPosition === Position.Left &&
                sourceX > targetX);

        const laneSpacing = 32;
        const centeredIdx = parallelIndex - (parallelCount - 1) / 2;
        const laneOffset = centeredIdx * laneSpacing;

        let midPoint: Waypoint;
        if (isOuterHorizontalWrap) {
            const verticalClearance = laneOffset >= 0 ? 115 : -115;
            midPoint = {
                x: Math.round((sourceX + targetX) / 2),
                y: Math.round((sourceY + targetY) / 2 + verticalClearance),
            };
        } else if (isBothVertical) {
            const dir = sourcePosition === Position.Top ? -1 : 1;
            const verticalStep = 34 + Math.abs(parallelIndex) * 26;
            midPoint = {
                x: Math.round((sourceX + targetX) / 2),
                y: Math.round((sourceY + targetY) / 2 + dir * verticalStep),
            };
        } else {
            midPoint = {
                x: Math.round(
                    (sourceX + targetX) / 2 + (!isSourceHorizontal ? laneOffset : 0)
                ),
                y: Math.round(
                    (sourceY + targetY) / 2 + (isSourceHorizontal ? laneOffset : 0)
                ),
            };
        }

        edgePath = buildMultiWaypointOrthogonalPath(
            sourceX,
            sourceY,
            targetX,
            targetY,
            sourcePosition,
            targetPosition,
            [midPoint],
            12
        );
        labelX = midPoint.x;
        labelY = midPoint.y;
        defaultHandles = [midPoint];
    }

    const updateWaypointAt = useCallback(
        (index: number, clientX: number, clientY: number) => {
            const flowPos = screenToFlowPosition({ x: clientX, y: clientY });
            const snapped: Waypoint = {
                x: Math.round(flowPos.x),
                y: Math.round(flowPos.y),
            };
            const updated = workingWaypointsRef.current.map((wp, idx) =>
                idx === index ? snapped : wp
            );
            workingWaypointsRef.current = updated;
            setLiveWaypoints(updated);
        },
        [screenToFlowPosition]
    );

    const commitDrag = useCallback(() => {
        if (draggingIndexRef.current === null) return;
        draggingIndexRef.current = null;
        const finalWaypoints = workingWaypointsRef.current;
        data?.onChangeEdgeWaypoints?.(id, finalWaypoints);
        setLiveWaypoints(null);
    }, [id, data]);

    const handleWaypointPointerDown = useCallback(
        (index: number, event: ReactPointerEvent<Element>) => {
            if (event.button !== 0 && event.pointerType === "mouse") return;
            event.stopPropagation();
            event.preventDefault();

            const base = [...activeWaypoints];
            workingWaypointsRef.current = base;
            draggingIndexRef.current = index;

            try {
                event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
                // Ignore if pointer capture is unavailable
            }

            updateWaypointAt(index, event.clientX, event.clientY);
        },
        [activeWaypoints, updateWaypointAt]
    );

    const handleWirePointerDown = useCallback(
        (event: ReactPointerEvent<Element>) => {
            if (event.button !== 0 && event.pointerType === "mouse") return;
            event.stopPropagation();
            event.preventDefault();

            const flowPos = screenToFlowPosition({
                x: event.clientX,
                y: event.clientY,
            });
            const newPoint: Waypoint = {
                x: Math.round(flowPos.x),
                y: Math.round(flowPos.y),
            };

            const base = [...activeWaypoints];
            const insertIdx = findBestWaypointInsertIndex(
                { x: sourceX, y: sourceY },
                { x: targetX, y: targetY },
                base,
                newPoint
            );
            base.splice(insertIdx, 0, newPoint);

            workingWaypointsRef.current = base;
            draggingIndexRef.current = insertIdx;
            setLiveWaypoints(base);

            try {
                event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
                // Ignore if pointer capture is unavailable
            }
        },
        [
            activeWaypoints,
            screenToFlowPosition,
            sourceX,
            sourceY,
            targetX,
            targetY,
        ]
    );

    const handlePointerMove = useCallback(
        (event: ReactPointerEvent<Element>) => {
            const idx = draggingIndexRef.current;
            if (idx === null) return;
            event.stopPropagation();
            event.preventDefault();
            updateWaypointAt(idx, event.clientX, event.clientY);
        },
        [updateWaypointAt]
    );

    const handlePointerUp = useCallback(
        (event: ReactPointerEvent<Element>) => {
            if (draggingIndexRef.current === null) return;
            event.stopPropagation();
            try {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                }
            } catch {
                // Ignore
            }
            commitDrag();
        },
        [commitDrag]
    );

    const handleRemoveSingleWaypoint = useCallback(
        (index: number, event: ReactMouseEvent<Element>) => {
            event.stopPropagation();
            event.preventDefault();
            draggingIndexRef.current = null;
            const next = activeWaypoints.filter((_, idx) => idx !== index);
            setLiveWaypoints(null);
            data?.onChangeEdgeWaypoints?.(id, next);
        },
        [id, data, activeWaypoints]
    );

    const handleResetAllWaypoints = useCallback(
        (event: ReactMouseEvent<Element>) => {
            event.stopPropagation();
            event.preventDefault();
            draggingIndexRef.current = null;
            setLiveWaypoints(null);
            data?.onChangeEdgeWaypoints?.(id, []);
        },
        [id, data]
    );

    let strokeColor = selected ? "#38bdf8" : "#94a3b8";
    let strokeDasharray: string | undefined;
    let strokeOpacity = 1;

    if (isTracerEdge) {
        strokeColor = "#38bdf8";
    } else if (isBrokenPath) {
        strokeColor = selected ? "#fb7185" : "#f43f5e";
        strokeDasharray = "6 4";
        strokeOpacity = 0.8;
    } else if (simRps > 0) {
        strokeColor = simCongested ? "#f43f5e" : "#34d399";
    } else if (isSimulationActive) {
        strokeColor = selected ? "#38bdf8" : "#64748b";
        strokeOpacity = 0.65;
    }

    const shouldAnimate = isTracerEdge || (!isBrokenPath && simRps > 0);
    const packetDuration = isTracerEdge
        ? "0.85s"
        : simRps > 1500
            ? "0.65s"
            : simRps > 400
                ? "1.1s"
                : "1.7s";

    const handlesToRender =
        activeWaypoints.length > 0 ? activeWaypoints : defaultHandles;

    return (
        <g
            className="nodrag nopan"
            onPointerDown={handleWirePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onDoubleClick={handleResetAllWaypoints}
            style={{ cursor: "grab" }}
        >
            <BaseEdge
                id={id}
                path={edgePath}
                markerEnd={markerEnd}
                interactionWidth={28}
                style={{
                    stroke: strokeColor,
                    strokeWidth: selected || shouldAnimate ? 2.5 : 1.75,
                    strokeDasharray,
                    opacity: strokeOpacity,
                }}
            />

            {shouldAnimate ? (
                <circle
                    r={isTracerEdge ? "4.5" : "3.5"}
                    fill={
                        isTracerEdge
                            ? "#7dd3fc"
                            : simCongested
                                ? "#fda4af"
                                : "#6ee7b7"
                    }
                    pointerEvents="none"
                >
                    <animateMotion
                        dur={packetDuration}
                        repeatCount="indefinite"
                        path={edgePath}
                    />
                </circle>
            ) : null}

            <EdgeLabelRenderer>
                {selected
                    ? handlesToRender.map((pt, idx) => (
                        <div
                            key={`${id}-wp-${idx}`}
                            role="slider"
                            tabIndex={0}
                            aria-label={`Bend point ${idx + 1} (drag to move, double-click to remove)`}
                            aria-valuetext={`${pt.x}, ${pt.y}`}
                            title="Drag to move bend • Drag wire elsewhere to add another bend • Double-click handle to remove bend"
                            onPointerDown={(e) => handleWaypointPointerDown(idx, e)}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerUp}
                            onDoubleClick={(e) => handleRemoveSingleWaypoint(idx, e)}
                            style={{
                                position: "absolute",
                                transform: `translate(-50%, -50%) translate(${pt.x}px, ${pt.y}px)`,
                                pointerEvents: "all",
                                touchAction: "none",
                                zIndex: 30,
                            }}
                            className="nodrag nopan flex h-4 w-4 cursor-grab items-center justify-center rounded-full border-2 border-sky-400 bg-slate-900 shadow-md ring-2 ring-sky-400/30 transition-transform hover:scale-125 active:cursor-grabbing"
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                        </div>
                    ))
                    : null}

                {label ? (
                    <div
                        style={{
                            position: "absolute",
                            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                            pointerEvents: "all",
                            zIndex: 10,
                        }}
                        className={`nodrag nopan rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none shadow-xs transition-colors ${isTracerEdge
                                ? "border-sky-400 bg-sky-950/95 text-sky-200 ring-1 ring-sky-400/40"
                                : isBrokenPath
                                    ? "border-rose-500/70 bg-rose-950/90 text-rose-200 line-through opacity-85"
                                    : simRps > 0
                                        ? simCongested
                                            ? "border-rose-500/80 bg-rose-950/95 text-rose-200"
                                            : "border-emerald-500/80 bg-emerald-950/95 text-emerald-200"
                                        : selected
                                            ? "border-sky-400 bg-slate-900 text-sky-300"
                                            : "border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500"
                            }`}
                    >
                        {label}
                    </div>
                ) : null}
            </EdgeLabelRenderer>
        </g>
    );
}

export const ArchitectureEdgeLine = memo(ArchitectureEdgeLineInner);