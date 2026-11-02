"use client";

import { useMemo } from "react";
import type { SavedPaper } from "@/lib/types";

/**
 * Top topics across the collection, as horizontal bars. Horizontal bars keep
 * long concept names readable, and a single hue avoids implying categories
 * that the colours don't actually encode.
 */
export function ConceptMap({ papers }: { papers: SavedPaper[] }) {
  const data = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of papers) {
      if (!p.work.concepts) continue;
      for (const c of p.work.concepts) {
        if (c.level === 0) continue;
        counts.set(c.display_name, (counts.get(c.display_name) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [papers]);

  if (papers.length === 0 || data.length === 0) return null;
  const max = data[0].count;

  return (
    <div className="w-full">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-[12px] font-bold uppercase tracking-widest text-muted-foreground">
          Top topics
        </h3>
        <span className="text-[11px] text-muted-foreground">papers</span>
      </div>
      <ul className="flex flex-col gap-2.5">
        {data.map((item) => {
          const share = Math.round((item.count / papers.length) * 100);
          return (
            <li key={item.name} className="group" title={`${item.count} of ${papers.length} papers (${share}%)`}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-[12px]">
                <span className="truncate font-medium text-foreground">{item.name}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {item.count}
                  <span className="ml-1 text-muted-foreground/60">· {share}%</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/80 transition-[width] duration-500 group-hover:bg-primary"
                  style={{ width: `${Math.max((item.count / max) * 100, 4)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
