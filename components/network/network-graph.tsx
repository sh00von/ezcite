"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import type { Network } from "@/lib/network";

interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  isSeed: boolean;
  label: string;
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
  const svgRef = useRef<SVGSVGElement>(null);
  const nodesRef = useRef<SimNode[]>([]);
  const animRef = useRef<number>(0);
  const [hovered, setHovered] = useState<SimNode | null>(null);
  const [ready, setReady] = useState(false);

  const highlight = new Set(highlightIds ?? []);

  useEffect(() => {
    const CX = WIDTH / 2;
    const CY = HEIGHT / 2;
    const maxImp = Math.max(...network.nodes.map((n) => n.importance), 1e-9);

    // Cap rendered nodes to the most important ~60 for legibility
    const ranked = [...network.nodes]
      .sort((a, b) => (b.isSeed ? 1 : 0) - (a.isSeed ? 1 : 0) || b.importance - a.importance)
      .slice(0, 60);
    const keep = new Set(ranked.map((n) => n.id));

    const sim: SimNode[] = ranked.map((n, i) => {
      const angle = (i / ranked.length) * 2 * Math.PI;
      const radius = n.isSeed ? 0 : 120 + Math.random() * 160;
      return {
        id: n.id,
        x: CX + Math.cos(angle) * radius + (Math.random() - 0.5) * 40,
        y: CY + Math.sin(angle) * radius + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
        r: n.isSeed ? 16 : 5 + (n.importance / maxImp) * 16,
        isSeed: n.isSeed,
        label: n.work.display_name || n.work.title || "Untitled",
        importance: n.importance,
        citations: n.work.cited_by_count ?? 0,
      };
    });

    nodesRef.current = sim;
    (nodesRef as unknown as { keep: Set<string> }).keep = keep;
    setReady(true);
  }, [network]);

  const tick = useCallback(() => {
    const nodes = nodesRef.current;
    const keep = (nodesRef as unknown as { keep: Set<string> }).keep;
    const edges = network.edges.filter((e) => keep?.has(e.source) && keep?.has(e.target));
    if (!nodes.length) return;
    const CX = WIDTH / 2;
    const CY = HEIGHT / 2;
    const alpha = 0.06;

    const map = new Map<string, SimNode>();
    for (const n of nodes) map.set(n.id, n);

    // repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const min = nodes[i].r + nodes[j].r + 14;
        if (dist < min * 3) {
          const f = (900 / (dist * dist)) * alpha;
          nodes[i].vx -= (dx / dist) * f;
          nodes[i].vy -= (dy / dist) * f;
          nodes[j].vx += (dx / dist) * f;
          nodes[j].vy += (dy / dist) * f;
        }
      }
    }
    // attraction along edges
    for (const e of edges) {
      const a = map.get(e.source);
      const b = map.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = ((dist - 90) / dist) * alpha * 0.6;
      a.vx += dx * f; a.vy += dy * f;
      b.vx -= dx * f; b.vy -= dy * f;
    }
    // gravity toward seeds/center + damping + integrate
    for (const n of nodes) {
      n.vx += (CX - n.x) * 0.008 * alpha * (n.isSeed ? 8 : 1);
      n.vy += (CY - n.y) * 0.008 * alpha * (n.isSeed ? 8 : 1);
      n.vx *= 0.86; n.vy *= 0.86;
      n.x += n.vx; n.y += n.vy;
      n.x = Math.max(n.r + 4, Math.min(WIDTH - n.r - 4, n.x));
      n.y = Math.max(n.r + 4, Math.min(HEIGHT - n.r - 4, n.y));
    }
    render();
    animRef.current = requestAnimationFrame(tick);
  }, [network]);

  function render() {
    const svg = svgRef.current;
    if (!svg) return;
    const nodes = nodesRef.current;
    const map = new Map<string, SimNode>();
    for (const n of nodes) map.set(n.id, n);
    svg.querySelectorAll<SVGLineElement>("[data-edge]").forEach((el) => {
      const a = map.get(el.dataset.s!);
      const b = map.get(el.dataset.t!);
      if (!a || !b) return;
      el.setAttribute("x1", String(a.x));
      el.setAttribute("y1", String(a.y));
      el.setAttribute("x2", String(b.x));
      el.setAttribute("y2", String(b.y));
    });
    svg.querySelectorAll<SVGGElement>("[data-node]").forEach((el) => {
      const n = map.get(el.dataset.id!);
      if (n) el.setAttribute("transform", `translate(${n.x},${n.y})`);
    });
  }

  useEffect(() => {
    if (!ready) return;
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [ready, tick]);

  if (!ready) return null;

  const nodes = nodesRef.current;
  const keep = (nodesRef as unknown as { keep: Set<string> }).keep;
  const edges = network.edges.filter((e) => keep?.has(e.source) && keep?.has(e.target));
  const map = new Map<string, SimNode>();
  for (const n of nodes) map.set(n.id, n);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-muted/30 to-background">
      <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" style={{ maxHeight: 620 }}>
        <defs>
          <filter id="nglow">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* dot grid */}
        {Array.from({ length: 19 }, (_, i) =>
          Array.from({ length: 13 }, (_, j) => (
            <circle key={`${i}-${j}`} cx={i * 48 + 12} cy={j * 48 + 12} r={1} fill="var(--muted-foreground)" opacity={0.15} />
          ))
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
                data-edge data-s={e.source} data-t={e.target}
                x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke="var(--muted-foreground)" strokeWidth={0.6} strokeOpacity={0.22}
              />
            );
          })}
        </g>

        {/* nodes */}
        <g>
          {nodes.map((n) => {
            const isHi = highlight.has(n.id);
            const active = hovered?.id === n.id;
            return (
              <g
                key={n.id}
                data-node data-id={n.id}
                transform={`translate(${n.x},${n.y})`}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHovered(n)}
                onMouseLeave={() => setHovered(null)}
              >
                <circle
                  r={n.r + (active ? 3 : 0)}
                  fill={n.isSeed ? "var(--primary)" : isHi ? "#f59e0b" : "var(--foreground)"}
                  fillOpacity={n.isSeed ? 1 : isHi ? 0.9 : 0.35 + n.importance * 0.55}
                  stroke={n.isSeed ? "var(--primary)" : "transparent"}
                  strokeWidth={2}
                  filter={active || n.isSeed ? "url(#nglow)" : undefined}
                  style={{ transition: "r 0.15s" }}
                />
                {n.isSeed && (
                  <circle r={n.r + 6} fill="none" stroke="var(--primary)" strokeWidth={1} strokeOpacity={0.4} />
                )}
              </g>
            );
          })}
        </g>

        {/* hover tooltip */}
        {hovered && (
          <g transform={`translate(${Math.min(hovered.x + 14, WIDTH - 240)},${Math.max(hovered.y - 24, 8)})`} style={{ pointerEvents: "none" }}>
            <rect width={224} height={50} rx={8} fill="var(--card)" stroke="var(--border)" strokeWidth={1} style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.12))" }} />
            <foreignObject x={10} y={7} width={204} height={38}>
              <div style={{ fontSize: 10, lineHeight: 1.35, color: "var(--foreground)" }}>
                <div style={{ fontWeight: 600 }}>{truncate(hovered.label, 62)}</div>
                <div style={{ color: "var(--muted-foreground)", fontSize: 9, marginTop: 2 }}>
                  {hovered.isSeed ? "★ Seed · " : ""}{hovered.citations.toLocaleString()} citations · click to open
                </div>
              </div>
            </foreignObject>
          </g>
        )}
      </svg>

      {/* click layer */}
      <div className="absolute inset-0 pointer-events-none">
        {nodes.map((n) => {
          const rect = svgRef.current?.getBoundingClientRect();
          const scale = (rect?.width ?? WIDTH) / WIDTH;
          return (
            <Link
              key={n.id}
              href={`/paper/${n.id}`}
              className="absolute rounded-full pointer-events-auto"
              style={{ left: (n.x - n.r) * scale, top: (n.y - n.r) * scale, width: n.r * 2 * scale, height: n.r * 2 * scale }}
              title={n.label}
            />
          );
        })}
      </div>
    </div>
  );
}
