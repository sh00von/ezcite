"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { openAlexIdToShort } from "@/lib/openalex";
import type { SavedPaper } from "@/lib/types";

interface Node {
  id: string;
  type: "paper" | "concept";
  label: string;
  shortLabel: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  citations?: number;
  paperId?: string;
}

interface Edge {
  source: string;
  target: string;
  strength: number;
}

const CONCEPT_COLORS = [
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
];

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

export function MindMap({ papers }: { papers: SavedPaper[] }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const animRef = useRef<number>(0);
  const nodesRef = useRef<Node[]>([]);
  const edgesRef = useRef<Edge[]>([]);
  const [hovered, setHovered] = useState<Node | null>(null);
  const [ready, setReady] = useState(false);

  const WIDTH = 900;
  const HEIGHT = 600;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;

  // Build graph
  useEffect(() => {
    if (!papers.length) return;

    // Top concepts across all papers
    const conceptMap: Record<
      string,
      { name: string; count: number; colorIdx: number }
    > = {};
    let colorIdx = 0;
    for (const sp of papers) {
      for (const c of (sp.work.concepts ?? [])
        .filter((c) => c.level <= 1)
        .slice(0, 3)) {
        const key = c.display_name;
        if (!conceptMap[key]) {
          conceptMap[key] = {
            name: key,
            count: 0,
            colorIdx: colorIdx++ % CONCEPT_COLORS.length,
          };
        }
        conceptMap[key].count += 1;
      }
    }

    const topConcepts = Object.entries(conceptMap)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 8);

    const nodes: Node[] = [];
    const edges: Edge[] = [];

    // Concept nodes — ring around center
    const conceptRadius = Math.min(180, Math.max(120, topConcepts.length * 25));
    topConcepts.forEach(([key, meta], i) => {
      const angle = (i / topConcepts.length) * 2 * Math.PI - Math.PI / 2;
      nodes.push({
        id: `concept:${key}`,
        type: "concept",
        label: meta.name,
        shortLabel: truncate(meta.name, 18),
        x: CX + Math.cos(angle) * conceptRadius,
        y: CY + Math.sin(angle) * conceptRadius,
        vx: 0,
        vy: 0,
        r: 10 + meta.count * 3,
        color: CONCEPT_COLORS[meta.colorIdx],
      });
    });

    // Paper nodes — placed near their primary concept
    const maxCitations = Math.max(
      ...papers.map((p) => p.work.cited_by_count ?? 0),
      1,
    );

    papers.forEach((sp, pi) => {
      const work = sp.work;
      const shortId = openAlexIdToShort(work.id);
      const title = work.display_name || work.title || "Untitled";

      // Primary concept for this paper (from topConcepts)
      const matchedConcept = (work.concepts ?? []).find((c) =>
        topConcepts.some(([key]) => key === c.display_name),
      );

      let px = CX;
      let py = CY;

      if (matchedConcept) {
        const conceptNode = nodes.find(
          (n) => n.id === `concept:${matchedConcept.display_name}`,
        );
        if (conceptNode) {
          const spread = 70;
          const angle = (pi / papers.length) * 2 * Math.PI;
          px =
            conceptNode.x +
            Math.cos(angle) * spread +
            (Math.random() - 0.5) * 30;
          py =
            conceptNode.y +
            Math.sin(angle) * spread +
            (Math.random() - 0.5) * 30;
        }
      } else {
        // Scattered around center
        const angle = (pi / papers.length) * 2 * Math.PI;
        px = CX + Math.cos(angle) * 100 + (Math.random() - 0.5) * 60;
        py = CY + Math.sin(angle) * 100 + (Math.random() - 0.5) * 60;
      }

      const citations = work.cited_by_count ?? 0;
      const r = 8 + (citations / maxCitations) * 14;

      nodes.push({
        id: shortId,
        type: "paper",
        label: title,
        shortLabel: truncate(title, 30),
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        r,
        color: matchedConcept
          ? CONCEPT_COLORS[
              conceptMap[matchedConcept.display_name]?.colorIdx ?? 0
            ]
          : "#94a3b8",
        citations,
        paperId: shortId,
      });

      // Edge: paper → its concepts
      for (const c of (work.concepts ?? [])
        .filter((c) => c.level <= 1)
        .slice(0, 3)) {
        if (topConcepts.some(([key]) => key === c.display_name)) {
          edges.push({
            source: shortId,
            target: `concept:${c.display_name}`,
            strength: c.score,
          });
        }
      }
    });

    // Edges between papers that share concepts
    for (let i = 0; i < papers.length; i++) {
      for (let j = i + 1; j < papers.length; j++) {
        const ai = papers[i].work.concepts?.map((c) => c.display_name) ?? [];
        const aj = papers[j].work.concepts?.map((c) => c.display_name) ?? [];
        const shared = ai.filter((c) => aj.includes(c)).length;
        if (shared >= 2) {
          edges.push({
            source: openAlexIdToShort(papers[i].work.id),
            target: openAlexIdToShort(papers[j].work.id),
            strength: shared / 10,
          });
        }
      }
    }

    nodesRef.current = nodes;
    edgesRef.current = edges;
    setReady(true);
  }, [papers, CX, CY]);

  // Force-directed simulation
  const tick = useCallback(() => {
    const nodes = nodesRef.current;
    const edges = edgesRef.current;
    if (!nodes.length) return;

    const alpha = 0.05;
    const repulsion = 800;
    const centerStrength = 0.01;

    // Repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const minDist = nodes[i].r + nodes[j].r + 20;
        if (dist < minDist * 2) {
          const force = (repulsion / (dist * dist)) * alpha;
          nodes[i].vx -= (dx / dist) * force;
          nodes[i].vy -= (dy / dist) * force;
          nodes[j].vx += (dx / dist) * force;
          nodes[j].vy += (dy / dist) * force;
        }
      }
    }

    // Attraction along edges
    const nodeMap: Record<string, Node> = {};
    for (const n of nodes) nodeMap[n.id] = n;

    for (const e of edges) {
      const a = nodeMap[e.source];
      const b = nodeMap[e.target];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const targetDist =
        a.type === "concept" || b.type === "concept" ? 120 : 160;
      const force = ((dist - targetDist) / dist) * alpha * (e.strength + 0.5);
      a.vx += dx * force;
      a.vy += dy * force;
      b.vx -= dx * force;
      b.vy -= dy * force;
    }

    // Center gravity
    for (const n of nodes) {
      n.vx += (CX - n.x) * centerStrength * alpha;
      n.vy += (CY - n.y) * centerStrength * alpha;
      // Damping
      n.vx *= 0.85;
      n.vy *= 0.85;
      // Update
      n.x += n.vx;
      n.y += n.vy;
      // Boundary
      n.x = Math.max(n.r + 4, Math.min(WIDTH - n.r - 4, n.x));
      n.y = Math.max(n.r + 4, Math.min(HEIGHT - n.r - 4, n.y));
    }

    renderSVG();
    animRef.current = requestAnimationFrame(tick);
  }, [CX, CY, WIDTH, HEIGHT]);

  function renderSVG() {
    const svg = svgRef.current;
    if (!svg) return;

    const nodes = nodesRef.current;
    const edges = edgesRef.current;
    const nodeMap: Record<string, Node> = {};
    for (const n of nodes) nodeMap[n.id] = n;

    // Update edge positions
    const edgeEls = svg.querySelectorAll<SVGLineElement>("[data-edge]");
    edgeEls.forEach((el) => {
      const s = el.dataset.source;
      const t = el.dataset.target;
      if (!s || !t) return;
      const a = nodeMap[s];
      const b = nodeMap[t];
      if (!a || !b) return;
      el.setAttribute("x1", String(a.x));
      el.setAttribute("y1", String(a.y));
      el.setAttribute("x2", String(b.x));
      el.setAttribute("y2", String(b.y));
    });

    // Update node positions
    const nodeEls = svg.querySelectorAll<SVGGElement>("[data-node]");
    nodeEls.forEach((el) => {
      const nid = el.dataset.nodeId;
      if (!nid) return;
      const n = nodeMap[nid];
      if (!n) return;
      el.setAttribute("transform", `translate(${n.x},${n.y})`);
    });
  }

  useEffect(() => {
    if (!ready) return;
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [ready, tick]);

  if (!papers.length) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
        Add papers to see the mind map.
      </div>
    );
  }

  if (!ready) return null;

  const nodes = nodesRef.current;
  const edges = edgesRef.current;
  const nodeMap: Record<string, Node> = {};
  for (const n of nodes) nodeMap[n.id] = n;

  return (
    <div className="relative">
      <p className="text-xs text-muted-foreground mb-3">
        Papers connected by shared concepts. Dot size = citation count. Click a
        paper to open it.
      </p>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4">
        {nodes
          .filter((n) => n.type === "concept")
          .map((n) => (
            <span
              key={n.id}
              className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
            >
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: n.color }}
              />
              {n.shortLabel}
            </span>
          ))}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-muted/30 to-background">
        <p className="sm:hidden text-[11px] text-muted-foreground text-center pt-2 pb-1 px-4">
          Tap a node to open the paper
        </p>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full"
          style={{ maxHeight: 580 }}
        >
          <defs>
            <radialGradient id="bgGrad" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="oklch(0.97 0.005 220)" />
              <stop offset="100%" stopColor="oklch(0.99 0 0)" />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="nodeglow">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width={WIDTH} height={HEIGHT} fill="url(#bgGrad)" />

          {/* Grid dots for neural aesthetic */}
          {Array.from({ length: 20 }, (_, i) =>
            Array.from({ length: 14 }, (_, j) => (
              <circle
                key={`${i}-${j}`}
                cx={i * 48 + 12}
                cy={j * 44 + 12}
                r={1}
                fill="oklch(0.75 0.02 220)"
                opacity={0.4}
              />
            )),
          )}

          {/* Edges */}
          <g>
            {edges.map((e, i) => {
              const a = nodeMap[e.source];
              const b = nodeMap[e.target];
              if (!a || !b) return null;
              const isPaperEdge = a.type === "paper" && b.type === "paper";
              return (
                <line
                  key={i}
                  data-edge
                  data-source={e.source}
                  data-target={e.target}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isPaperEdge ? "#94a3b8" : a.color}
                  strokeWidth={isPaperEdge ? 0.8 : 1.5}
                  strokeOpacity={isPaperEdge ? 0.25 : 0.4}
                  strokeDasharray={isPaperEdge ? "3 4" : undefined}
                />
              );
            })}
          </g>

          {/* Nodes */}
          <g>
            {nodes.map((n) => (
              <g
                key={n.id}
                data-node
                data-node-id={n.id}
                transform={`translate(${n.x},${n.y})`}
                style={{ cursor: n.type === "paper" ? "pointer" : "default" }}
                onMouseEnter={() => setHovered(n)}
                onMouseLeave={() => setHovered(null)}
              >
                {n.type === "concept" ? (
                  <>
                    {/* Concept: hexagon-ish via large circle with ring */}
                    <circle
                      r={n.r + 4}
                      fill={n.color}
                      fillOpacity={0.12}
                      stroke={n.color}
                      strokeWidth={1.5}
                      strokeOpacity={0.5}
                    />
                    <circle
                      r={n.r}
                      fill={n.color}
                      fillOpacity={0.85}
                      filter="url(#nodeglow)"
                    />
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={7}
                      fontWeight="600"
                      fill="white"
                      style={{ pointerEvents: "none", userSelect: "none" }}
                    >
                      {truncate(n.shortLabel, 12)}
                    </text>
                  </>
                ) : (
                  <>
                    {/* Paper: circle with glow on hover */}
                    <circle
                      r={n.r + (hovered?.id === n.id ? 4 : 0)}
                      fill={n.color}
                      fillOpacity={0.15}
                      stroke={n.color}
                      strokeWidth={hovered?.id === n.id ? 2 : 0}
                      strokeOpacity={0.6}
                      style={{ transition: "r 0.15s, stroke-width 0.15s" }}
                    />
                    <circle
                      r={n.r}
                      fill={n.color}
                      fillOpacity={hovered?.id === n.id ? 1 : 0.8}
                      filter={
                        hovered?.id === n.id ? "url(#nodeglow)" : undefined
                      }
                      style={{ transition: "fill-opacity 0.15s" }}
                    />
                    {/* Paper abbreviation */}
                    {n.r > 12 && (
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        fontSize={6}
                        fill="white"
                        fontWeight="600"
                        style={{ pointerEvents: "none", userSelect: "none" }}
                      >
                        {String(n.citations?.toLocaleString() ?? "")}
                      </text>
                    )}
                  </>
                )}
              </g>
            ))}
          </g>

          {/* Hover label rendered in SVG */}
          {hovered && hovered.type === "paper" && (
            <g
              transform={`translate(${Math.min(hovered.x + 14, WIDTH - 220)},${Math.max(hovered.y - 30, 8)})`}
              style={{ pointerEvents: "none" }}
            >
              <rect
                x={0}
                y={0}
                width={200}
                height={52}
                rx={6}
                fill="white"
                stroke="oklch(0.91 0.01 220)"
                strokeWidth={1}
                style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.10))" }}
              />
              <foreignObject x={8} y={6} width={184} height={44}>
                <div
                  // @ts-expect-error xmlns is valid on foreignObject children
                  xmlns="http://www.w3.org/1999/xhtml"
                  style={{
                    fontSize: 10,
                    lineHeight: 1.4,
                    color: "#1e293b",
                    fontFamily: "inherit",
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>
                    {truncate(hovered.label, 60)}
                  </div>
                  <div style={{ color: "#64748b", fontSize: 9 }}>
                    {hovered.citations?.toLocaleString()} citations · click to
                    open
                  </div>
                </div>
              </foreignObject>
            </g>
          )}
        </svg>

        {/* Invisible click targets overlaid on paper nodes */}
        <div className="absolute inset-0 pointer-events-none">
          {nodes
            .filter((n) => n.type === "paper" && n.paperId)
            .map((n) => {
              const svgRect = svgRef.current?.getBoundingClientRect();
              const svgWidth = svgRect?.width ?? WIDTH;
              const scale = svgWidth / WIDTH;
              const svgHeight = (HEIGHT / WIDTH) * svgWidth;
              return (
                <Link
                  key={n.id}
                  href={`/paper/${n.paperId}`}
                  className="absolute rounded-full pointer-events-auto"
                  style={{
                    left: (n.x - n.r) * scale,
                    top: (n.y - n.r) * scale,
                    width: n.r * 2 * scale,
                    height: n.r * 2 * scale,
                  }}
                  title={n.label}
                />
              );
            })}
        </div>
      </div>
    </div>
  );
}
