"use client";

import { useMemo } from "react";
import type { SavedPaper } from "@/lib/types";

/** Max columns before years are grouped into multi-year buckets. */
const MAX_COLUMNS = 16;

/**
 * Papers per publication year as a column chart. Every saved paper is counted:
 * the range is continuous (empty years show as gaps), and long spans are
 * grouped into equal multi-year buckets so the chart stays legible.
 */
export function PublicationTimeline({ papers }: { papers: SavedPaper[] }) {
  const { buckets, span } = useMemo(() => {
    const years = papers
      .map((p) => p.work.publication_year)
      .filter((y): y is number => Boolean(y));
    if (years.length === 0) return { buckets: [], span: "" };

    const min = Math.min(...years);
    const max = Math.max(...years);
    const size = Math.max(1, Math.ceil((max - min + 1) / MAX_COLUMNS));
    const start = size > 1 ? min - (min % size) : min;
    const out: { label: string; count: number }[] = [];
    for (let y = start; y <= max; y += size) {
      const end = y + size - 1;
      out.push({
        label: size === 1 ? String(y) : `${y}–${String(end).slice(-2)}`,
        count: years.filter((yr) => yr >= y && yr <= end).length,
      });
    }
    return { buckets: out, span: min === max ? String(min) : `${min}–${max}` };
  }, [papers]);

  if (buckets.length === 0) return null;
  const peak = Math.max(...buckets.map((b) => b.count));
  // Label every column when there are few; otherwise first, last and every 4th.
  const showLabel = (i: number) =>
    buckets.length <= 8 || i === 0 || i === buckets.length - 1 || i % 4 === 0;

  return (
    <div className="w-full">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-[12px] font-bold uppercase tracking-widest text-muted-foreground">
          Publication years
        </h3>
        <span className="text-[11px] tabular-nums text-muted-foreground">{span}</span>
      </div>
      <div className="flex h-[132px] items-end gap-1">
        {buckets.map((b) => (
          <div
            key={b.label}
            className="group relative flex h-full flex-1 flex-col justify-end"
            title={`${b.label}: ${b.count} paper${b.count === 1 ? "" : "s"}`}
          >
            {b.count > 0 && (
              <span className="pointer-events-none absolute inset-x-0 -top-0.5 text-center text-[10px] font-semibold tabular-nums text-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {b.count}
              </span>
            )}
            <div
              className={
                b.count > 0
                  ? "rounded-t-[3px] bg-primary/75 transition-colors group-hover:bg-primary"
                  : "h-px bg-border"
              }
              style={b.count > 0 ? { height: `${Math.max((b.count / peak) * 85, 6)}%` } : undefined}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1 border-t border-border pt-1.5">
        {buckets.map((b, i) => (
          <span
            key={b.label}
            className="flex-1 truncate text-center text-[10px] tabular-nums text-muted-foreground"
          >
            {showLabel(i) ? b.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
