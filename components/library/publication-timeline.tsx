"use client";

import { useMemo } from "react";
import type { SavedPaper } from "@/lib/types";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = [
  "#f43f5e",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899"
];

export function PublicationTimeline({ papers }: { papers: SavedPaper[] }) {
  const data = useMemo(() => {
    const counts = new Map<number, number>();
    
    for (const p of papers) {
      const year = p.work.publication_year;
      if (year) {
        counts.set(year, (counts.get(year) || 0) + 1);
      }
    }
    
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name: name.toString(), value }))
      .sort((a, b) => parseInt(b.name) - parseInt(a.name))
      .slice(0, 8)
      .sort((a, b) => parseInt(a.name) - parseInt(b.name));
  }, [papers]);

  if (papers.length === 0 || data.length === 0) return null;

  return (
    <div className="w-full h-full flex flex-col pt-2">
      <h3 className="px-2 text-[12px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Timeline</h3>
      
      <div className="flex-1 flex flex-col items-center justify-center h-[160px] sm:h-[180px] w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip 
              contentStyle={{ 
                borderRadius: '8px', 
                border: '1px solid hsl(var(--border))', 
                backgroundColor: 'hsl(var(--card))',
                fontSize: '11px',
                fontWeight: 600,
                color: 'hsl(var(--foreground))',
                padding: '4px 8px'
              }}
              itemStyle={{ color: 'hsl(var(--foreground))' }}
            />
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={35}
              outerRadius={55}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        
        {/* Simple Legend for Pie Chart */}
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-2 px-2 pb-2">
          {data.map((entry, index) => (
            <div key={entry.name} className="flex items-center gap-1.5 text-[12px] text-muted-foreground font-medium">
              <span className="size-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
              {entry.name}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
