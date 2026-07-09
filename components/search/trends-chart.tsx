"use client";

import { ChartLineUp, SpinnerGap } from "@phosphor-icons/react";
import { signIn } from "@/lib/auth-client";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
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
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok || data.error) {
          throw new Error(data.error || "Failed to load trend data.");
        }
        return data;
      })
      .then((data) => {
        const c: ConceptTrend[] = data.concepts ?? [];
        setConcepts(c);
        setActive(new Set(c.map((x) => x.id)));
      })
      .catch((e) => setError(e.message || "Failed to load trend data."))
      .finally(() => setLoading(false));
  }, [query]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <SpinnerGap className="size-6 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Analyzing topic trends...</p>
      </div>
    );
  }

  if (error) {
    if (error === "Unauthorized") {
      return (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ChartLineUp className="size-7" weight="fill" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Sign in to view topic trends</h3>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-[320px] mx-auto leading-relaxed">
              Analyze how subtopics of &quot;{query}&quot; have evolved over the last 10 years.
            </p>
          </div>
          <button
            type="button"
            onClick={() => signIn.social({ provider: "google" })}
            className="mt-3 rounded-lg bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Sign in
          </button>
        </div>
      );
    }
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
        if (next.size === 1) return prev;
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header controls */}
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
              normalized ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            % of query papers
          </button>
          <button
            type="button"
            onClick={() => setNormalized(false)}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              !normalized ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Raw count
          </button>
        </div>
      </div>

      {/* Topic pill toggles */}
      <div className="flex flex-wrap gap-2">
        {concepts.map((c, i) => {
          const on = active.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggleConcept(c.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-all ${
                on ? "border-transparent text-white" : "border-border bg-transparent text-muted-foreground hover:text-foreground"
              }`}
              style={on ? { backgroundColor: COLORS[i % COLORS.length] } : {}}
            >
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: COLORS[i % COLORS.length] }}
              />
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Area chart */}
      <div className="pt-1">
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              {concepts.map((c, i) => (
                <linearGradient key={c.id} id={`fill-${c.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.18} />
                  <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>

            <CartesianGrid
              strokeDasharray="4 4"
              stroke="var(--border)"
              vertical={false}
            />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
              dy={6}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => (normalized ? `${v}%` : v.toLocaleString())}
              width={normalized ? 44 : 60}
            />
            <Tooltip
              cursor={{ stroke: "var(--border)", strokeWidth: 1.5 }}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid var(--border)",
                fontSize: 12,
                background: "var(--card)",
                color: "var(--foreground)",
                boxShadow: "0 8px 24px rgba(0,0,0,0.10)",
                padding: "10px 14px",
              }}
              formatter={(value, name) => {
                const v = Number(value ?? 0);
                const concept = concepts.find((c) => c.id === name);
                return [
                  <span key="val" style={{ fontWeight: 700 }}>
                    {normalized ? `${v}%` : v.toLocaleString()}
                  </span>,
                  concept?.name ?? String(name),
                ];
              }}
            />
            {concepts.map((c, i) =>
              active.has(c.id) ? (
                <Area
                  key={c.id}
                  type="monotone"
                  dataKey={c.id}
                  stroke={COLORS[i % COLORS.length]}
                  strokeWidth={2.5}
                  fill={`url(#fill-${c.id})`}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 0, fill: COLORS[i % COLORS.length] }}
                />
              ) : null,
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}
