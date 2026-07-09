"use client";

import { SpinnerGap } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ConceptTrendPoint {
  year: number;
  count: number;
  normalized: number;
}

interface ConceptTrend {
  id: string;
  name: string;
  data: ConceptTrendPoint[];
}

const COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#0ea5e9",
];

interface TrendsChartProps {
  query: string;
}

export function TrendsChart({ query }: TrendsChartProps) {
  const [concepts, setConcepts] = useState<ConceptTrend[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [normalized, setNormalized] = useState(true);
  const [active, setActive] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!query) return;
    setLoading(true);
    setError("");
    setConcepts([]);

    fetch(`/api/search/trends?q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then((data) => {
        const c: ConceptTrend[] = data.concepts ?? [];
        setConcepts(c);
        setActive(new Set(c.map((x) => x.id)));
      })
      .catch(() => setError("Failed to load trend data."))
      .finally(() => setLoading(false));
  }, [query]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <SpinnerGap className="size-6 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">
          Analyzing topic trends...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!concepts.length) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        No trend data found for this query.
      </div>
    );
  }

  // Merge all concepts into one row per year for Recharts
  const years = concepts[0].data.map((d) => d.year);
  const chartData = years.map((year) => {
    const row: Record<string, number | string> = { year };
    for (const c of concepts) {
      const point = c.data.find((d) => d.year === year);
      row[c.id] = normalized ? (point?.normalized ?? 0) : (point?.count ?? 0);
    }
    return row;
  });

  function toggleConcept(id: string) {
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size === 1) return prev; // keep at least one active
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          How subtopics of{" "}
          <span className="font-semibold text-foreground">&quot;{query}&quot;</span>{" "}
          evolved from 2015–2025
        </p>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setNormalized(true)}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              normalized
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            % of papers
          </button>
          <button
            type="button"
            onClick={() => setNormalized(false)}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              !normalized
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Raw count
          </button>
        </div>
      </div>

      {/* Concept toggles */}
      <div className="flex flex-wrap gap-2">
        {concepts.map((c, i) => {
          const on = active.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggleConcept(c.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                on
                  ? "border-transparent text-white"
                  : "border-border bg-transparent text-muted-foreground hover:text-foreground"
              }`}
              style={on ? { backgroundColor: COLORS[i % COLORS.length] } : {}}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: COLORS[i % COLORS.length] }}
              />
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Chart */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={chartData} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.91 0.01 220)" />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 12, fill: "oklch(0.55 0.02 240)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "oklch(0.55 0.02 240)" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => (normalized ? `${v}%` : v.toLocaleString())}
              width={normalized ? 48 : 64}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 10,
                border: "1px solid oklch(0.91 0.01 220)",
                fontSize: 12,
                boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
              }}
              formatter={(value, name) => {
                const v = Number(value ?? 0);
                const concept = concepts.find((c) => c.id === name);
                return [
                  normalized ? `${v}%` : v.toLocaleString(),
                  concept?.name ?? String(name),
                ];
              }}
            />
            <Legend
              formatter={(value) =>
                concepts.find((c) => c.id === value)?.name ?? value
              }
              wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
            />
            {concepts.map((c, i) =>
              active.has(c.id) ? (
                <Line
                  key={c.id}
                  type="monotone"
                  dataKey={c.id}
                  stroke={COLORS[i % COLORS.length]}
                  strokeWidth={2.5}
                  dot={{ r: 3, strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              ) : null,
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Data from OpenAlex · Articles only · Concept frequency across all indexed papers
      </p>
    </div>
  );
}
