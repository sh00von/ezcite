"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import type { Network } from "@/lib/network";
import { openAlexIdToShort } from "@/lib/openalex";

interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  isSeed: boolean;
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
  const [edges, setEdges] = useState<any[]>([]);
  const [hovered, setHovered] = useState<SimNode | null>(null);
  const [ready, setReady] = useState(false);

  // Zoom & Pan State
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showLabels, setShowLabels] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragDistance = useRef(0);

  const highlight = new Set(highlightIds ?? []);

  useEffect(() => {
    const CX = WIDTH / 2;
    const CY = HEIGHT / 2;
    const maxImp = Math.max(...network.nodes.map((n) => n.importance), 1e-9);

    // Cap rendered nodes to the most important 20 for legibility
    const ranked = [...network.nodes]
      .sort(
        (a, b) =>
          (b.isSeed ? 1 : 0) - (a.isSeed ? 1 : 0) ||
          b.importance - a.importance,
      )
      .slice(0, 20);
    const keep = new Set(ranked.map((n) => n.id));

    const sim: SimNode[] = ranked.map((n, i) => {
      const angle = (i / ranked.length) * 2 * Math.PI;
      const radius = n.isSeed ? 0 : 170 + Math.random() * 180;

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
        r: n.isSeed ? 16 : 5 + (n.importance / maxImp) * 16,
        isSeed: n.isSeed,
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

    // Pre-simulate force layout 150 times to settle nodes statically
    const alpha = 0.06;
    const map = new Map<string, SimNode>();

    for (let step = 0; step < 150; step++) {
      map.clear();
      for (const n of sim) map.set(n.id, n);

      // Repulsion force
      for (let i = 0; i < sim.length; i++) {
        for (let j = i + 1; j < sim.length; j++) {
          const dx = sim[j].x - sim[i].x;
          const dy = sim[j].y - sim[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const min = sim[i].r + sim[j].r + 42;
          if (dist < min * 4) {
            const f = (4200 / (dist * dist)) * alpha;
            sim[i].vx -= (dx / dist) * f;
            sim[i].vy -= (dy / dist) * f;
            sim[j].vx += (dx / dist) * f;
            sim[j].vy += (dy / dist) * f;
          }
        }
      }

      // Attraction force along edges
      for (const e of filteredEdges) {
        const a = map.get(e.source);
        const b = map.get(e.target);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = ((dist - 150) / dist) * alpha * 0.6;
        a.vx += dx * f;
        a.vy += dy * f;
        b.vx -= dx * f;
        b.vy -= dy * f;
      }

      // Gravity toward center / seeds + damping + integration
      for (const n of sim) {
        n.vx += (CX - n.x) * 0.005 * alpha * (n.isSeed ? 12 : 1);
        n.vy += (CY - n.y) * 0.005 * alpha * (n.isSeed ? 12 : 1);
        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;
        n.x = Math.max(n.r + 4, Math.min(WIDTH - n.r - 4, n.x));
        n.y = Math.max(n.r + 4, Math.min(HEIGHT - n.r - 4, n.y));
      }
    }

    setNodes(sim);
    setEdges(filteredEdges);
    setReady(true);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [network]);

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const mouseY = ((e.clientY - rect.top) / rect.height) * HEIGHT;

    const scale = e.deltaY < 0 ? 1.15 : 0.85;
    const nextZoom = Math.max(0.3, Math.min(5, zoom * scale));

    const factor = nextZoom / zoom;
    const nextPanX = mouseX - (mouseX - pan.x) * factor;
    const nextPanY = mouseY - (mouseY - pan.y) * factor;

    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  };

  const zoomIn = () => {
    const nextZoom = Math.min(5, zoom * 1.25);
    const factor = nextZoom / zoom;
    const nextPanX = WIDTH / 2 - (WIDTH / 2 - pan.x) * factor;
    const nextPanY = HEIGHT / 2 - (HEIGHT / 2 - pan.y) * factor;
    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  };

  const zoomOut = () => {
    const nextZoom = Math.max(0.3, zoom * 0.8);
    const factor = nextZoom / zoom;
    const nextPanX = WIDTH / 2 - (WIDTH / 2 - pan.x) * factor;
    const nextPanY = HEIGHT / 2 - (HEIGHT / 2 - pan.y) * factor;
    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return; // Left click only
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

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleNodeClick = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (dragDistance.current > 6) return; // Count as drag pan, not click
    const shortId = openAlexIdToShort(nodeId);
    const params = new URLSearchParams(searchParams);
    params.set("v", shortId);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const resetZoomPan = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Fit all nodes neatly into view by computing their bounding box
  const fitToView = () => {
    if (nodes.length === 0) {
      resetZoomPan();
      return;
    }
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x - n.r);
      minY = Math.min(minY, n.y - n.r);
      maxX = Math.max(maxX, n.x + n.r);
      maxY = Math.max(maxY, n.y + n.r);
    }
    const pad = 40;
    const bw = maxX - minX + pad * 2;
    const bh = maxY - minY + pad * 2;
    const nextZoom = Math.max(
      0.3,
      Math.min(5, Math.min(WIDTH / bw, HEIGHT / bh)),
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(nextZoom);
    setPan({
      x: WIDTH / 2 - cx * nextZoom,
      y: HEIGHT / 2 - cy * nextZoom,
    });
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
    };
    svg.addEventListener("wheel", handleNativeWheel, { passive: false });
    return () => {
      svg.removeEventListener("wheel", handleNativeWheel);
    };
  }, [ready]);

  if (!ready) return null;

  const maxImp = Math.max(...nodes.map((n) => n.importance), 1e-9);
  const map = new Map<string, SimNode>();
  for (const n of nodes) map.set(n.id, n);

  const labeledNodeIds = new Set(
    [...nodes]
      .sort((a, b) => {
        if (a.isSeed && !b.isSeed) return -1;
        if (!a.isSeed && b.isSeed) return 1;
        return b.importance - a.importance;
      })
      .slice(0, 25)
      .map((n) => n.id),
  );

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-muted/30 to-background h-full w-full">
      {/* Zoom / Pan Instructions & Reset button */}
      <div className="absolute left-4 top-4 z-10 flex items-center gap-1.5 select-none">
        <span className="text-[10px] text-muted-foreground bg-background/85 px-2.5 py-1.5 rounded-lg border border-border">
          🖱 Drag to Pan
        </span>
        <button
          type="button"
          onClick={zoomIn}
          className="text-[13px] bg-background hover:bg-muted text-foreground size-7 flex items-center justify-center rounded-lg border border-border font-bold transition"
          title="Zoom In"
        >
          +
        </button>
        <button
          type="button"
          onClick={zoomOut}
          className="text-[13px] bg-background hover:bg-muted text-foreground size-7 flex items-center justify-center rounded-lg border border-border font-bold transition"
          title="Zoom Out"
        >
          -
        </button>
        <button
          type="button"
          onClick={fitToView}
          className="text-[10px] bg-background hover:bg-muted text-foreground h-7 px-2.5 flex items-center justify-center rounded-lg border border-border font-semibold transition"
          title="Fit graph to view"
        >
          Fit
        </button>
        <button
          type="button"
          onClick={resetZoomPan}
          className="text-[10px] bg-background hover:bg-muted text-foreground h-7 px-2.5 flex items-center justify-center rounded-lg border border-border font-semibold transition"
          title="Reset zoom & pan"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          className={`text-[10px] h-7 px-2.5 flex items-center justify-center rounded-lg border border-border font-semibold transition ${
            showLabels
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-background hover:bg-muted text-foreground"
          }`}
          title="Toggle labels"
        >
          Labels
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-full select-none"
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <defs>
          <filter id="nglow">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer transform group applying Zoom and Pan */}
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* dot grid */}
          {Array.from({ length: 19 }, (_, i) =>
            Array.from({ length: 13 }, (_, j) => (
              <circle
                key={`${i}-${j}`}
                cx={i * 48 + 12}
                cy={j * 48 + 12}
                r={1}
                fill="var(--muted-foreground)"
                opacity={0.15}
              />
            )),
          )}

          {/* edges */}
          <g>
            {edges.map((e, i) => {
              const a = map.get(e.source);
              const b = map.get(e.target);
              if (!a || !b) return null;
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="var(--muted-foreground)"
                  strokeWidth={0.8}
                  strokeOpacity={0.25}
                />
              );
            })}
          </g>

          {/* nodes */}
          <g>
            {nodes.map((n) => {
              const isHi = highlight.has(n.id);
              const active = hovered?.id === n.id;

              // We render text label for seed papers or papers with significant importance/citations, capped to 25 titles
              const shouldShowLabel = showLabels && labeledNodeIds.has(n.id);

              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x},${n.y})`}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHovered(n)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={(e) => handleNodeClick(e, n.id)}
                >
                  {/* Outer halo */}
                  <circle
                    r={n.r + (active ? 3 : 0)}
                    fill={
                      n.isSeed
                        ? "var(--primary)"
                        : isHi
                          ? "#f59e0b"
                          : "var(--foreground)"
                    }
                    fillOpacity={
                      n.isSeed ? 1 : isHi ? 0.9 : 0.35 + n.importance * 0.55
                    }
                    stroke={n.isSeed ? "var(--primary)" : "transparent"}
                    strokeWidth={2}
                    filter={active || n.isSeed ? "url(#nglow)" : undefined}
                    style={{ transition: "r 0.15s" }}
                  />
                  {n.isSeed && (
                    <circle
                      r={n.r + 6}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth={1}
                      strokeOpacity={0.4}
                    />
                  )}

                  {/* Text Label with background pill outline for readability */}
                  {shouldShowLabel && (
                    <g className="pointer-events-none select-none">
                      {(() => {
                        // Keep author short so the text always fits inside the pill
                        const author = truncate(n.author, 14);
                        const text = n.year
                          ? `${author}, ${n.year}`
                          : author;
                        // 9px bold ≈ 5.9px per char + horizontal padding
                        const w = Math.max(44, text.length * 5.9 + 16);
                        const h = 16;
                        const nodeColor = n.isSeed
                          ? "var(--primary)"
                          : isHi
                            ? "#f59e0b"
                            : "var(--foreground)";
                        const opacity = n.isSeed ? 1 : isHi ? 0.95 : 0.8;
                        const textCol = n.isSeed
                          ? "var(--primary-foreground)"
                          : "var(--background)";
                        return (
                          <g>
                            <rect
                              x={-w / 2}
                              y={-h / 2}
                              width={w}
                              height={h}
                              rx={h / 2}
                              fill={nodeColor}
                              fillOpacity={opacity}
                              stroke="var(--background)"
                              strokeWidth={1}
                            />
                            <text
                              dy={3.5}
                              textAnchor="middle"
                              className="text-[9px] font-bold"
                              fill={textCol}
                            >
                              {text}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </g>

        {/* hover tooltip (rendered outside zoomed group so tooltip size stays constant) */}
        {hovered && (
          <g
            // Calculate screen coordinates for tooltip based on current pan & zoom
            transform={`translate(${Math.min(hovered.x * zoom + pan.x + 14, WIDTH - 240)},${Math.max(hovered.y * zoom + pan.y - 24, 8)})`}
            style={{ pointerEvents: "none" }}
          >
            <rect
              width={224}
              height={50}
              rx={8}
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth={1}
              style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.12))" }}
            />
            <foreignObject x={10} y={7} width={204} height={38}>
              <div
                style={{
                  fontSize: 10,
                  lineHeight: 1.35,
                  color: "var(--foreground)",
                }}
              >
                <div style={{ fontWeight: 600 }}>
                  {truncate(hovered.label, 62)}
                </div>
                <div
                  style={{
                    color: "var(--muted-foreground)",
                    fontSize: 9,
                    marginTop: 2,
                  }}
                >
                  {hovered.isSeed ? "★ Seed · " : ""}
                  {hovered.citations.toLocaleString()} citations · click to open
                </div>
              </div>
            </foreignObject>
          </g>
        )}
      </svg>
    </div>
  );
}
