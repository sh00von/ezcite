"use client";

import {
  ArrowCounterClockwise,
  ArrowsOut,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  TextT,
} from "@phosphor-icons/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type Network, nodeColor } from "@/lib/network";
import { openAlexIdToShort } from "@/lib/openalex";

interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  isSeed: boolean;
  isSecondary?: boolean;
  label: string;
  author: string;
  year: number;
  importance: number;
  citations: number;
}

const WIDTH = 900;
const HEIGHT = 620;

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

const YEAR_LEGEND: { label: string; color: string }[] = [
  { label: "Saved paper", color: "#6366f1" },
  { label: "2020+", color: "#f43f5e" },
  { label: "2015–19", color: "#f97316" },
  { label: "2010–14", color: "#eab308" },
  { label: "2000–09", color: "#22c55e" },
  { label: "1990–99", color: "#06b6d4" },
  { label: "Pre-1990", color: "#8b5cf6" },
];

/**
 * Fruchterman–Reingold force layout followed by collision resolution, so
 * nodes spread across the canvas instead of collapsing into a dense knot, and
 * never overlap. Saved (seed) papers are pulled a little harder to the centre.
 */
function layout(sim: SimNode[], edges: { source: string; target: string }[]) {
  const n = sim.length;
  if (n === 0) return;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;
  const k = Math.sqrt((WIDTH * HEIGHT) / n) * 0.75;
  const index = new Map(sim.map((node, i) => [node.id, i]));
  const links = edges
    .map((e) => [index.get(e.source), index.get(e.target)] as const)
    .filter((l): l is readonly [number, number] => l[0] !== undefined && l[1] !== undefined);
  const STEPS = 320;
  let temp = WIDTH / 8;

  for (let step = 0; step < STEPS; step++) {
    const dx = new Float64Array(n);
    const dy = new Float64Array(n);

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let ex = sim[i].x - sim[j].x;
        let ey = sim[i].y - sim[j].y;
        let d = Math.hypot(ex, ey);
        if (d < 0.01) {
          ex = Math.random() - 0.5;
          ey = Math.random() - 0.5;
          d = Math.hypot(ex, ey);
        }
        const f = (k * k) / d;
        dx[i] += (ex / d) * f;
        dy[i] += (ey / d) * f;
        dx[j] -= (ex / d) * f;
        dy[j] -= (ey / d) * f;
      }
    }

    for (const [a, b] of links) {
      const ex = sim[a].x - sim[b].x;
      const ey = sim[a].y - sim[b].y;
      const d = Math.hypot(ex, ey) || 0.01;
      // Damped attraction: dense reference graphs otherwise pull into a ball.
      const f = ((d * d) / k) * 0.35;
      dx[a] -= (ex / d) * f;
      dy[a] -= (ey / d) * f;
      dx[b] += (ex / d) * f;
      dy[b] += (ey / d) * f;
    }

    for (let i = 0; i < n; i++) {
      const node = sim[i];
      const g = node.isSeed ? 0.12 : 0.05;
      dx[i] += (CX - node.x) * g * (k / 60);
      dy[i] += (CY - node.y) * g * (k / 60);
      const d = Math.hypot(dx[i], dy[i]) || 1;
      const move = Math.min(d, temp);
      node.x += (dx[i] / d) * move;
      node.y += (dy[i] / d) * move;
      node.x = Math.max(node.r + 8, Math.min(WIDTH - node.r - 8, node.x));
      node.y = Math.max(node.r + 8, Math.min(HEIGHT - node.r - 8, node.y));
    }
    temp = Math.max(1, temp * 0.985);
  }

  // Resolve any remaining overlaps (labels need a little breathing room).
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = sim[i];
        const b = sim[j];
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const d = Math.hypot(ex, ey) || 0.01;
        const min = a.r + b.r + 10;
        if (d < min) {
          const push = (min - d) / 2;
          a.x -= (ex / d) * push;
          a.y -= (ey / d) * push;
          b.x += (ex / d) * push;
          b.y += (ey / d) * push;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  for (const node of sim) node.vx = node.vy = 0;
}

/** Zoom + pan that frames every node with some padding. */
function computeFit(nodes: SimNode[]): { zoom: number; pan: { x: number; y: number } } {
  if (nodes.length === 0) return { zoom: 1, pan: { x: 0, y: 0 } };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.r);
    minY = Math.min(minY, n.y - n.r);
    maxX = Math.max(maxX, n.x + n.r);
    maxY = Math.max(maxY, n.y + n.r);
  }
  const pad = 56;
  const zoom = Math.max(
    0.3,
    Math.min(1.6, Math.min(WIDTH / (maxX - minX + pad * 2), HEIGHT / (maxY - minY + pad * 2))),
  );
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return { zoom, pan: { x: WIDTH / 2 - cx * zoom, y: HEIGHT / 2 - cy * zoom } };
}

export function NetworkGraph({
  network,
  highlightIds,
}: {
  network: Network;
  highlightIds?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const svgRef = useRef<SVGSVGElement>(null);
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [edges, setEdges] = useState<{ source: string; target: string }[]>([]);
  const [hovered, setHovered] = useState<SimNode | null>(null);
  const [ready, setReady] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showLabels, setShowLabels] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragDistance = useRef(0);

  const highlight = new Set(highlightIds ?? []);

  useEffect(() => {
    const CX = WIDTH / 2;
    const CY = HEIGHT / 2;
    const maxImp = Math.max(...network.nodes.map((n) => n.importance), 1e-9);

    const ranked = [...network.nodes]
      .sort(
        (a, b) =>
          (b.isSeed ? 1 : 0) - (a.isSeed ? 1 : 0) ||
          b.importance - a.importance,
      )
      .slice(0, 40);
    const keep = new Set(ranked.map((n) => n.id));

    const sim: SimNode[] = ranked.map((n, i) => {
      const angle = (i / ranked.length) * 2 * Math.PI;
      const radius = n.isSeed ? 0 : 160 + Math.random() * 200;

      const firstAuthor = n.work.authorships?.[0]?.author.display_name ?? "";
      let authorLastName = "Unknown";
      if (firstAuthor) {
        const parts = firstAuthor.split(",");
        if (parts.length > 1) {
          authorLastName = parts[0].trim();
        } else {
          authorLastName = firstAuthor.split(" ").pop()?.trim() || "Unknown";
        }
      }

      return {
        id: n.id,
        x: CX + Math.cos(angle) * radius + (Math.random() - 0.5) * 40,
        y: CY + Math.sin(angle) * radius + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
        r: n.isSeed
          ? 18
          : n.isSecondary
            ? 5 + (n.importance / maxImp) * 8
            : 5 + (n.importance / maxImp) * 16,
        isSeed: n.isSeed,
        isSecondary: n.isSecondary,
        label: n.work.display_name || n.work.title || "Untitled",
        author: authorLastName,
        year: n.work.publication_year ?? 0,
        importance: n.importance,
        citations: n.work.cited_by_count ?? 0,
      };
    });

    const filteredEdges = network.edges.filter(
      (e) => keep.has(e.source) && keep.has(e.target),
    );

    layout(sim, filteredEdges);
    setNodes(sim);
    setEdges(filteredEdges);
    setReady(true);
    const fit = computeFit(sim);
    setZoom(fit.zoom);
    setPan(fit.pan);
  }, [network]);

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const mouseY = ((e.clientY - rect.top) / rect.height) * HEIGHT;
    const scale = e.deltaY < 0 ? 1.12 : 0.89;
    const nextZoom = Math.max(0.3, Math.min(5, zoom * scale));
    const factor = nextZoom / zoom;
    setZoom(nextZoom);
    setPan({
      x: mouseX - (mouseX - pan.x) * factor,
      y: mouseY - (mouseY - pan.y) * factor,
    });
  };

  function applyZoom(scale: number) {
    const nextZoom = Math.max(0.3, Math.min(5, zoom * scale));
    const factor = nextZoom / zoom;
    setZoom(nextZoom);
    setPan({
      x: WIDTH / 2 - (WIDTH / 2 - pan.x) * factor,
      y: HEIGHT / 2 - (HEIGHT / 2 - pan.y) * factor,
    });
  }

  const fitToView = () => {
    const fit = computeFit(nodes);
    setZoom(fit.zoom);
    setPan(fit.pan);
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    dragDistance.current = 0;
  };
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    dragDistance.current += Math.abs(e.movementX) + Math.abs(e.movementY);
    setPan({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  };
  const handleMouseUp = () => setIsDragging(false);

  const handleTouchStart = (e: React.TouchEvent<SVGSVGElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    setIsDragging(true);
    dragStart.current = { x: touch.clientX - pan.x, y: touch.clientY - pan.y };
    dragDistance.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    if (!touch) return;
    const nextPanX = touch.clientX - dragStart.current.x;
    const nextPanY = touch.clientY - dragStart.current.y;
    dragDistance.current +=
      Math.abs(nextPanX - pan.x) + Math.abs(nextPanY - pan.y);
    setPan({ x: nextPanX, y: nextPanY });
  };

  const handleTouchEnd = () => setIsDragging(false);

  const handleNodeClick = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (dragDistance.current > 6) return;
    const shortId = openAlexIdToShort(nodeId);
    const params = new URLSearchParams(searchParams);
    params.set("v", shortId);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const prevent = (e: WheelEvent) => e.preventDefault();
    svg.addEventListener("wheel", prevent, { passive: false });
    return () => svg.removeEventListener("wheel", prevent);
  }, [ready]);

  if (!ready) return null;

  const nodeMap = new Map<string, SimNode>();
  for (const n of nodes) nodeMap.set(n.id, n);

  // Edges connected to hovered node
  const hoveredEdgeSet = new Set<number>();
  if (hovered) {
    edges.forEach((e, i) => {
      if (e.source === hovered.id || e.target === hovered.id)
        hoveredEdgeSet.add(i);
    });
  }

  // Top nodes get labels
  const labeledIds = new Set(
    [...nodes]
      .sort(
        (a, b) =>
          (b.isSeed ? 1 : 0) - (a.isSeed ? 1 : 0) ||
          b.importance - a.importance,
      )
      .slice(0, 20)
      .map((n) => n.id),
  );

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-[#fafafa] dark:bg-[#0f0f11] h-full w-full">
      {/* ── Toolbar ── */}
      <div className="absolute left-3 top-3 z-10 flex items-center gap-1 select-none">
        <button
          type="button"
          onClick={() => applyZoom(1.25)}
          className="size-7 flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted text-foreground transition"
          title="Zoom in"
        >
          <MagnifyingGlassPlus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyZoom(0.8)}
          className="size-7 flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted text-foreground transition"
          title="Zoom out"
        >
          <MagnifyingGlassMinus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToView}
          className="size-7 flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted text-foreground transition"
          title="Fit to view"
        >
          <ArrowsOut className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="size-7 flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted text-foreground transition"
          title="Reset view"
        >
          <ArrowCounterClockwise className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          className={`size-7 flex items-center justify-center rounded-lg border border-border transition ${
            showLabels
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-card hover:bg-muted text-foreground"
          }`}
          title="Toggle labels"
        >
          <TextT className="size-3.5" />
        </button>
        <span className="ml-1.5 text-[10px] text-muted-foreground">
          scroll to zoom · drag to pan · click node to open
        </span>
      </div>

      {/* ── Legend ── */}
      {showLegend && (
        <div className="hidden sm:block absolute left-3 right-3 sm:left-auto sm:right-3 top-3 z-10 sm:w-[290px] rounded-xl border border-border bg-card/90 backdrop-blur px-3 py-2.5 select-none shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Year published
            </span>
            <button
              type="button"
              onClick={() => setShowLegend(false)}
              className="text-[11px] text-muted-foreground hover:text-foreground transition leading-none font-bold"
            >
              ×
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {/* Segmented Color Bar */}
            <div className="flex h-2.5 w-full rounded-full overflow-hidden">
              {YEAR_LEGEND.map(({ label, color }) => (
                <div
                  key={label}
                  className="flex-1 h-full"
                  style={{ backgroundColor: color }}
                  title={label}
                />
              ))}
            </div>
            {/* Grid labels */}
            <div className="grid grid-cols-7 text-[8px] text-muted-foreground text-center font-medium leading-none">
              {YEAR_LEGEND.map(({ label }) => {
                let displayLabel = label;
                if (label === "Saved paper") displayLabel = "Saved";
                else if (displayLabel.includes("Pre-")) displayLabel = "<1990";
                return (
                  <span key={label} className="truncate px-0.5" title={label}>
                    {displayLabel}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-border/50 flex justify-between items-center text-[9px] text-muted-foreground">
            <span>Node size = influence</span>
          </div>
        </div>
      )}

      {!showLegend && (
        <button
          type="button"
          onClick={() => setShowLegend(true)}
          className="hidden sm:block absolute right-3 top-3 z-10 text-[10px] text-muted-foreground bg-card/90 border border-border rounded-lg px-2.5 py-1.5 hover:bg-muted transition"
        >
          Legend
        </button>
      )}

      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-full select-none touch-none"
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <defs>
          {/* Arrow marker for directed edges */}
          <marker
            id="arrow"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path
              d="M0,0 L0,6 L6,3 z"
              fill="var(--muted-foreground)"
              fillOpacity={0.35}
            />
          </marker>
          <marker
            id="arrow-hi"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path
              d="M0,0 L0,6 L6,3 z"
              fill="var(--primary)"
              fillOpacity={0.9}
            />
          </marker>
          {/* Glow filter */}
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-strong" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Subtle dot grid background */}
          {Array.from({ length: 20 }, (_, i) =>
            Array.from({ length: 14 }, (_, j) => (
              <circle
                key={`${i}-${j}`}
                cx={i * 48 + 12}
                cy={j * 48 + 12}
                r={1}
                fill="currentColor"
                className="text-muted-foreground"
                opacity={0.12}
              />
            )),
          )}

          {/* Edges */}
          <g>
            {edges.map((e, i) => {
              const a = nodeMap.get(e.source);
              const b = nodeMap.get(e.target);
              if (!a || !b) return null;

              const isHighlighted = hoveredEdgeSet.has(i);
              const isDimmed = hovered !== null && !isHighlighted;

              // Shorten line so arrow doesn't overlap the target node circle
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              const margin = b.r + 4;
              const ex = b.x - (dx / dist) * margin;
              const ey = b.y - (dy / dist) * margin;

              const isSecondaryEdge = a.isSecondary || b.isSecondary;
              const defaultOpacity = isSecondaryEdge ? 0.1 : 0.22;

              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={ex}
                  y2={ey}
                  stroke={
                    isHighlighted ? "var(--primary)" : "var(--muted-foreground)"
                  }
                  strokeWidth={isHighlighted ? 1.5 : 0.7}
                  strokeOpacity={
                    isDimmed ? 0.05 : isHighlighted ? 0.85 : defaultOpacity
                  }
                  markerEnd={isHighlighted ? "url(#arrow-hi)" : "url(#arrow)"}
                  style={{
                    transition: "stroke-opacity 0.15s, stroke-width 0.15s",
                  }}
                />
              );
            })}
          </g>

          {/* Nodes */}
          <g>
            {nodes.map((n) => {
              const isHi = highlight.has(n.id);
              const active = hovered?.id === n.id;
              const color = nodeColor(n.year, n.isSeed);
              const shouldLabel = showLabels && labeledIds.has(n.id);

              const authorText =
                n.author !== "Unknown" ? truncate(n.author, 13) : "";
              const labelText = n.year
                ? authorText
                  ? `${authorText}, ${n.year}`
                  : `${n.year}`
                : authorText;

              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x},${n.y})`}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHovered(n)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={(e) => handleNodeClick(e, n.id)}
                >
                  {/* Outer pulse ring for seed papers */}
                  {n.isSeed && (
                    <circle
                      r={n.r + 8}
                      fill="none"
                      stroke={color}
                      strokeWidth={1.5}
                      strokeOpacity={0.35}
                    />
                  )}
                  {/* Active hover ring */}
                  {active && (
                    <circle
                      r={n.r + 5}
                      fill="none"
                      stroke={color}
                      strokeWidth={2}
                      strokeOpacity={0.7}
                    />
                  )}

                  {/* Main circle */}
                  <circle
                    r={n.r}
                    fill={color}
                    fillOpacity={
                      active
                        ? 1
                        : n.isSeed
                          ? 1
                          : n.isSecondary
                            ? 0.35
                            : 0.75 + n.importance * 0.25
                    }
                    stroke={n.isSecondary ? "currentColor" : undefined}
                    strokeDasharray={n.isSecondary ? "2,2" : undefined}
                    strokeOpacity={n.isSecondary ? 0.45 : undefined}
                    filter={active || n.isSeed ? "url(#glow)" : undefined}
                    style={{ transition: "r 0.15s, fill-opacity 0.15s" }}
                  />

                  {/* White inner dot for seed papers */}
                  {n.isSeed && <circle r={5} fill="white" fillOpacity={0.9} />}

                  {/* Label below node */}
                  {shouldLabel && labelText && (
                    <g className="pointer-events-none select-none">
                      <text
                        y={n.r + 13}
                        textAnchor="middle"
                        fontSize={9}
                        fontWeight={n.isSeed ? 700 : 600}
                        fill="currentColor"
                        className="text-foreground"
                        style={{ paintOrder: "stroke" }}
                        stroke="var(--background)"
                        strokeWidth={3}
                        strokeLinejoin="round"
                      >
                        {labelText}
                      </text>
                      <text
                        y={n.r + 13}
                        textAnchor="middle"
                        fontSize={9}
                        fontWeight={n.isSeed ? 700 : 600}
                        fill={color}
                        opacity={active ? 1 : 0.85}
                      >
                        {labelText}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </g>

        {/* Tooltip — rendered outside zoom group so it stays constant size */}
        {hovered &&
          (() => {
            const tx = Math.min(hovered.x * zoom + pan.x + 16, WIDTH - 260);
            const ty = Math.max(hovered.y * zoom + pan.y - 20, 8);
            const color = nodeColor(hovered.year, hovered.isSeed);
            const authorLine =
              hovered.author !== "Unknown" ? hovered.author : "";
            return (
              <g
                transform={`translate(${tx},${ty})`}
                style={{ pointerEvents: "none" }}
              >
                <rect
                  width={248}
                  height={hovered.isSeed ? 72 : 62}
                  rx={10}
                  fill="var(--card)"
                  stroke="var(--border)"
                  strokeWidth={1}
                  style={{ filter: "drop-shadow(0 6px 20px rgba(0,0,0,0.15))" }}
                />
                {/* color accent bar */}
                <rect
                  width={4}
                  height={hovered.isSeed ? 72 : 62}
                  rx={10}
                  fill={color}
                />
                <rect
                  width={4}
                  height={hovered.isSeed ? 72 : 62}
                  x={0}
                  rx={0}
                  fill={color}
                />
                <rect width={4} height={4} x={0} y={58} fill={color} />

                <foreignObject x={14} y={10} width={224} height={58}>
                  <div
                    style={{
                      fontSize: 11,
                      lineHeight: 1.4,
                      color: "var(--foreground)",
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: 3 }}>
                      {truncate(hovered.label, 55)}
                    </div>
                    <div
                      style={{ color: "var(--muted-foreground)", fontSize: 10 }}
                    >
                      {[authorLine, hovered.year || null]
                        .filter(Boolean)
                        .join(" · ")}
                      {hovered.citations > 0 &&
                        ` · ${hovered.citations.toLocaleString()} citations`}
                    </div>
                    {hovered.isSeed && (
                      <div
                        style={{
                          color,
                          fontSize: 9,
                          fontWeight: 700,
                          marginTop: 4,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        ★ Saved paper
                      </div>
                    )}
                    <div
                      style={{
                        color: "var(--muted-foreground)",
                        fontSize: 9,
                        marginTop: 3,
                        opacity: 0.7,
                      }}
                    >
                      Click to open details
                    </div>
                  </div>
                </foreignObject>
              </g>
            );
          })()}
      </svg>
    </div>
  );
}
