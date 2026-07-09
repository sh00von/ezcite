"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

interface ChartDataPoint {
  date: string;
  views: number;
  visitors: number;
}

export function AnalyticsChart({ data }: { data: ChartDataPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="col-span-1 md:col-span-2">
        <div className="flex items-center justify-center py-20">
          <div className="text-center text-muted-foreground">
            No view or visitor data available yet
          </div>
        </div>
      </div>
    );
  }

  // Format dates for display
  const formattedData = data.map((item) => {
    const d = new Date(item.date);
    return {
      ...item,
      displayDate: d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
    };
  });

  return (
    <div className="col-span-1 md:col-span-2 p-4 sm:p-6 border border-border rounded-lg bg-card/10 min-w-0">
      <div className="flex flex-col pb-6">
        <h3 className="text-foreground text-lg font-semibold tracking-tight">
          Audience Overview
        </h3>
        <p className="text-muted-foreground text-sm">
          Daily page views and unique visitors
        </p>
      </div>
      <div>
        <ChartContainer
          config={{
            views: {
              label: "Page Views",
              color: "hsl(var(--primary))",
            },
            visitors: {
              label: "Unique Visitors",
              color: "hsl(var(--chart-2))",
            },
          }}
          className="h-[320px] w-full"
        >
          <AreaChart
            data={formattedData}
            margin={{ left: 10, right: 10, top: 10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-views)"
                  stopOpacity={0.2}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-views)"
                  stopOpacity={0}
                />
              </linearGradient>
              <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-visitors)"
                  stopOpacity={0.2}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-visitors)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              className="stroke-muted/30"
              vertical={false}
            />
            <XAxis
              dataKey="displayDate"
              className="fill-muted-foreground"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              className="fill-muted-foreground"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dx={-10}
              tickFormatter={(val) => `${val}`}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="views"
              stroke="var(--color-views)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorViews)"
            />
            <Area
              type="monotone"
              dataKey="visitors"
              stroke="var(--color-visitors)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorVisitors)"
            />
          </AreaChart>
        </ChartContainer>
      </div>
    </div>
  );
}
