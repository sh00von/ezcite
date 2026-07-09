"use client";

import { useMemo } from "react";
import type { SavedPaper } from "@/lib/types";
import { ChartBar } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

// Vibrant tailwind colors for the bars
const COLORS = [
  "bg-rose-500",
  "bg-orange-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-cyan-500",
  "bg-blue-500",
  "bg-violet-500",
  "bg-fuchsia-500"
];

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
      .slice(0, 8); // Top 8 concepts
  }, [papers]);

  const maxCount = data.length > 0 ? Math.max(...data.map(d => d.count)) : 0;

  if (papers.length === 0 || data.length === 0) return null;

  return (
    <div className="w-full h-full flex flex-col pt-2">
      <h3 className="px-2 text-[12px] font-bold text-muted-foreground uppercase tracking-widest mb-6">Topic Saturation</h3>
      
      <div className="flex items-end justify-start h-[140px] sm:h-[160px] w-full gap-4 sm:gap-5 px-2 overflow-x-auto pb-1">
        {data.map((item, index) => {
          const percentage = maxCount > 0 ? Math.max((item.count / maxCount) * 100, 5) : 0;
          const delay = index * 30;
          const colorClass = COLORS[index % COLORS.length];

          return (
            <div
              key={item.name}
              className="group relative flex flex-col items-center justify-end h-full w-16 sm:w-20 shrink-0"
            >
              {/* Count always visible on mobile; hover on desktop */}
              <div className="absolute -top-6 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity bg-foreground text-background text-[10px] font-bold py-0.5 px-2 rounded shadow-sm pointer-events-none z-10 whitespace-nowrap">
                {item.count}
              </div>
              
              {/* Vertical Bar */}
              <div 
                className={cn(
                  "w-full transition-all duration-200 rounded-t-sm opacity-80 group-hover:opacity-100",
                  colorClass
                )}
                style={{ 
                  height: `${percentage}%`,
                  animation: `grow-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms both`
                }}
              />
              
              {/* Minimal Label */}
              <div
                className="mt-1.5 text-[11px] text-muted-foreground group-hover:text-foreground transition-colors text-center w-full leading-tight h-8 line-clamp-2 break-words"
                title={item.name}
              >
                {item.name}
              </div>
            </div>
          );
        })}
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes grow-up {
          from { height: 0%; opacity: 0; }
          to { opacity: 1; }
        }
      `}} />
    </div>
  );
}
