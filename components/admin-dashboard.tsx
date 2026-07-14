"use client";

import {
  ArrowSquareOut,
  BookmarkSimple,
  Browser,
  ChartBar,
  ChartPieSlice,
  Database,
  FolderSimple,
  LinkSimple,
  MagnifyingGlass,
  Sparkle,
  Timer,
  Users,
  Lightning,
  Hash,
  Robot,
} from "@phosphor-icons/react";
import Link from "next/link";
import dynamic from "next/dynamic";
const AnalyticsChart = dynamic(
  () => import("@/components/analytics-chart").then((m) => ({ default: m.AnalyticsChart })),
  { ssr: false },
);
import { AppSidebar } from "@/components/app-sidebar";
import { Badge } from "@/components/ui/badge";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface EventMetadata {
  analyticsId?: string;
  text?: string;
  referrer?: string;
  element?: string;
  href?: string;
  query?: string;
}

interface PageRow {
  path: string | null;
  views: number;
  avg_duration: string | null;
}

interface ClickRow {
  analytics_id: string | null;
  element: string | null;
  text: string | null;
  href: string | null;
  clicks: number;
}

interface SearchRow {
  query: string | null;
  searches: number;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  createdAt: string;
  collectionsCount: number;
  papersCount: number;
}

interface LibraryData {
  totalUsers: number;
  totalCollections: number;
  totalPapers: number;
  totalSharedLinks: number;
  topCollectors: { name: string; email: string; papers: number }[];
}

interface AiData {
  cachedSummaries: number;
  cachedCrossAnalyses: number;
  totalApiCalls: number;
  todayCalls: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  providerBreakdown: { provider: string; calls: number; inputTokens: number; outputTokens: number }[];
  featureBreakdown: { feature: string; calls: number; inputTokens: number; outputTokens: number }[];
  topUsers: { name: string; email: string; total: number; inputTokens: number; outputTokens: number }[];
}

interface AdminDashboardProps {
  tab: string;
  activeCount: number;
  usersData?: UserRow[];
  libraryData?: LibraryData;
  aiData?: AiData;
  overview?: {
    totalViews: number;
    totalVisitors: number;
    avgDuration: number;
    bounceRate: number;
    chartData: { date: string; views: number; visitors: number }[];
    recentActivity: {
      id: number;
      eventType: string;
      path: string | null;
      metadata: unknown;
      createdAt: string;
    }[];
    totalUsers: number;
    totalCollections: number;
    totalPapers: number;
    totalSharedLinks: number;
    aiTotalCalls: number;
    aiTodayCalls: number;
    aiTotalTokens: number;
    aiCacheRate: number;
    topPages: { path: string | null; views: number }[];
    topSearches: { query: string | null; searches: number }[];
    recentUsers: { name: string; email: string; createdAt: string }[];
  };
  pagesData?: PageRow[];
  clicksData?: ClickRow[];
  searchesData?: SearchRow[];
}

// ── Shared primitives ────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  iconClass = "text-primary",
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  iconClass?: string;
}) {
  return (
    <div className="flex flex-col gap-3 p-4 border border-border rounded-lg bg-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        <Icon className={`size-4 ${iconClass}`} />
      </div>
      <div className="text-2xl font-bold text-foreground tracking-tight">
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

function EmptyRow({ cols, message }: { cols: number; message: string }) {
  return (
    <TableRow>
      <TableCell colSpan={cols} className="text-center text-muted-foreground py-10 text-sm">
        {message}
      </TableCell>
    </TableRow>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-4 sm:p-6 border border-border rounded-lg bg-card min-w-0">
      {children}
    </div>
  );
}

// ── Tab content ──────────────────────────────────────────────────────────────

export function AdminDashboard({
  tab,
  activeCount,
  overview,
  pagesData,
  clicksData,
  searchesData,
  usersData,
  libraryData,
  aiData,
}: AdminDashboardProps) {
  let content = null;

  // ── Overview ──
  if (tab === "overview" && overview) {
    content = (
      <div className="space-y-6">

        {/* ── Section: Traffic ── */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Traffic</p>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard label="Page Views" value={overview.totalViews} icon={Browser} />
            <StatCard label="Unique Visitors" value={overview.totalVisitors} icon={Users} iconClass="text-chart-2" />
            <StatCard label="Avg. Time on Page" value={`${overview.avgDuration}s`} icon={Timer} iconClass="text-yellow-500" />
            <StatCard label="Bounce Rate" value={`${overview.bounceRate}%`} icon={ChartPieSlice} iconClass="text-destructive" />
          </div>
        </div>

        {/* ── Section: Library ── */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Library</p>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard label="Registered Users" value={overview.totalUsers} icon={Users} iconClass="text-indigo-500" />
            <StatCard label="Collections" value={overview.totalCollections} icon={FolderSimple} iconClass="text-chart-2" />
            <StatCard label="Saved Papers" value={overview.totalPapers} icon={BookmarkSimple} iconClass="text-yellow-500" />
            <StatCard label="Shared Links" value={overview.totalSharedLinks} icon={LinkSimple} iconClass="text-emerald-500" />
          </div>
        </div>

        {/* ── Section: AI ── */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">AI Usage</p>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total AI Calls" value={overview.aiTotalCalls} sub={`${overview.aiTodayCalls} today`} icon={Robot} iconClass="text-primary" />
            <StatCard label="Total Tokens Used" value={overview.aiTotalTokens.toLocaleString()} icon={Lightning} iconClass="text-purple-500" />
            <StatCard label="Cache Hit Rate" value={`${overview.aiCacheRate}%`} icon={Database} iconClass="text-chart-2" />
            <StatCard
              label="Active Now"
              value={activeCount}
              sub="users in last 5 min"
              icon={ChartBar}
              iconClass="text-emerald-500"
            />
          </div>
        </div>

        {/* ── Chart + Realtime ── */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2 min-w-0">
            <AnalyticsChart data={overview.chartData} />
          </div>
          <Panel>
            <div className="flex items-center gap-2 mb-1">
              <span className="relative flex size-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live</span>
            </div>
            <div className="text-4xl font-extrabold text-foreground tracking-tight mt-3 mb-0.5">{activeCount}</div>
            <p className="text-xs text-muted-foreground mb-5">active visitors right now</p>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Top Pages</p>
            <div className="space-y-2">
              {overview.topPages.length > 0 ? overview.topPages.map((p) => (
                <div key={p.path} className="flex justify-between items-center text-xs border-b border-border/50 pb-1.5 last:border-0 last:pb-0">
                  <span className="font-mono text-muted-foreground truncate max-w-[140px]">{p.path || "/"}</span>
                  <span className="font-semibold text-foreground tabular-nums">{p.views.toLocaleString()}</span>
                </div>
              )) : <p className="text-xs text-muted-foreground italic">No data yet</p>}
            </div>
          </Panel>
        </div>

        {/* ── Top Searches + Recent Users ── */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <SectionHeader title="Top Searches" sub="Most-searched queries across the site" />
            <div className="space-y-2">
              {overview.topSearches.length > 0 ? overview.topSearches.map((s, i) => {
                const max = overview.topSearches[0]?.searches ?? 1;
                return (
                  <div key={s.query || i} className="flex items-center gap-3">
                    <span className="w-4 text-xs font-mono text-muted-foreground text-right shrink-0">#{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-0.5">
                        <span className="text-sm text-foreground font-medium flex items-center gap-1 min-w-0 flex-1">
                          <MagnifyingGlass className="size-3 text-muted-foreground shrink-0" /><span className="truncate">{s.query}</span>
                        </span>
                        <span className="text-xs font-semibold text-foreground tabular-nums ml-2 shrink-0">{s.searches}</span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((s.searches / max) * 100)}%` }} />
                      </div>
                    </div>
                  </div>
                );
              }) : <p className="text-xs text-muted-foreground italic">No searches yet</p>}
            </div>
          </Panel>

          <Panel>
            <SectionHeader title="New Users" sub="Most recently registered accounts" />
            <div className="space-y-3">
              {overview.recentUsers.length > 0 ? overview.recentUsers.map((u) => (
                <div key={u.email} className="flex items-center justify-between gap-3 border-b border-border/50 pb-2.5 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="size-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                      {u.name.trim()[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </span>
                </div>
              )) : <p className="text-xs text-muted-foreground italic">No users yet</p>}
            </div>
          </Panel>
        </div>

        {/* ── Live Activity Feed ── */}
        <Panel>
          <SectionHeader title="Live Activity Feed" sub="Latest 10 events across the site" />
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Event</TableHead>
                  <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Path</TableHead>
                  <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Details</TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.recentActivity.map((event) => {
                  const meta = event.metadata as EventMetadata | null;
                  return (
                    <TableRow key={event.id} className="hover:bg-muted/40 border-border">
                      <TableCell>
                        <Badge variant="outline" className="capitalize text-xs border-border font-normal">
                          {event.eventType.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-foreground truncate max-w-[120px] sm:max-w-[150px]">{event.path || "/"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate max-w-[150px] sm:max-w-[280px]">
                        {meta?.analyticsId ? <span className="font-medium text-primary">ID: {meta.analyticsId}</span>
                          : meta?.text ? `"${meta.text}"`
                          : meta?.referrer ? `From: ${meta.referrer}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(event.createdAt).toLocaleTimeString()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Panel>
      </div>
    );

  // ── Pages ──
  } else if (tab === "pages" && pagesData) {
    const maxViews = Math.max(...pagesData.map((p) => Number(p.views)), 1);
    content = (
      <Panel>
        <SectionHeader title="Page Performance" sub="Views and average time spent per page" />
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Page</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Relative Traffic</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Views</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Avg. Duration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagesData.length > 0 ? pagesData.map((page) => (
                <TableRow key={page.path || "/"} className="hover:bg-muted/40 border-border">
                  <TableCell className="font-mono text-sm text-foreground max-w-[120px] sm:max-w-[200px] truncate">{page.path || "/"}</TableCell>
                  <TableCell className="w-48">
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.round((Number(page.views) / maxViews) * 100)}%` }}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-sm text-foreground font-medium">{Number(page.views).toLocaleString()}</TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">{page.avg_duration ? `${page.avg_duration}s` : "—"}</TableCell>
                </TableRow>
              )) : <EmptyRow cols={4} message="No page views recorded yet" />}
            </TableBody>
          </Table>
        </div>
      </Panel>
    );

  // ── Clicks ──
  } else if (tab === "clicks" && clicksData) {
    content = (
      <Panel>
        <SectionHeader title="Interactions & Clicks" sub="Element clicks and outbound navigation" />
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Analytics ID</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Element</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Label</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Destination</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Clicks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clicksData.length > 0 ? clicksData.map((click) => (
                <TableRow
                  key={`${click.analytics_id}_${click.text}_${click.href}_${click.element}`}
                  className="hover:bg-muted/40 border-border"
                >
                  <TableCell className="font-medium text-sm text-primary">{click.analytics_id || <span className="text-muted-foreground font-normal">Unlabeled</span>}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize text-xs border-border font-normal">{click.element || "button"}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-foreground max-w-[140px] sm:max-w-[180px] truncate">{click.text || "—"}</TableCell>
                  <TableCell className="max-w-[140px] sm:max-w-[180px] truncate">
                    {click.href ? (
                      <a href={click.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs font-mono text-primary hover:underline">
                        {click.href} <ArrowSquareOut className="size-3 shrink-0" />
                      </a>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-bold text-foreground">{Number(click.clicks).toLocaleString()}</TableCell>
                </TableRow>
              )) : <EmptyRow cols={5} message="No clicks recorded yet" />}
            </TableBody>
          </Table>
        </div>
      </Panel>
    );

  // ── Users ──
  } else if (tab === "users" && usersData) {
    content = (
      <Panel>
        <SectionHeader title="Registered Users" sub={`${usersData.length} total accounts`} />
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">User</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Email</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Collections</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Papers</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersData.length > 0 ? usersData.map((u) => (
                <TableRow key={u.id} className="hover:bg-muted/40 border-border">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="size-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                        {u.name.trim()[0]?.toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-foreground">{u.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-right text-sm text-foreground">{u.collectionsCount}</TableCell>
                  <TableCell className="text-right text-sm font-semibold text-foreground">{u.papersCount}</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              )) : <EmptyRow cols={5} message="No users yet" />}
            </TableBody>
          </Table>
        </div>
      </Panel>
    );

  // ── Library ──
  } else if (tab === "library" && libraryData) {
    content = (
      <div className="space-y-6">
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <StatCard label="Registered Users" value={libraryData.totalUsers} icon={Users} />
          <StatCard label="Collections" value={libraryData.totalCollections} icon={FolderSimple} iconClass="text-chart-2" />
          <StatCard label="Saved Papers" value={libraryData.totalPapers} icon={BookmarkSimple} iconClass="text-yellow-500" />
          <StatCard label="Share Links" value={libraryData.totalSharedLinks} icon={LinkSimple} iconClass="text-destructive" />
        </div>
        <Panel>
          <SectionHeader title="Top Collectors" sub="Users with the most saved papers" />
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground text-xs w-8 whitespace-nowrap">#</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">User</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Email</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Papers</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {libraryData.topCollectors.length > 0 ? libraryData.topCollectors.map((u, i) => (
                <TableRow key={u.email} className="hover:bg-muted/40 border-border">
                  <TableCell className="text-xs text-muted-foreground font-mono">#{i + 1}</TableCell>
                  <TableCell className="text-sm font-medium text-foreground">{u.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-right text-sm font-bold text-foreground">{u.papers}</TableCell>
                </TableRow>
              )) : <EmptyRow cols={4} message="No library data yet" />}
            </TableBody>
          </Table>
        </Panel>
      </div>
    );

  // ── Search ──
  } else if (tab === "search" && searchesData) {
    const maxSearches = Math.max(...searchesData.map((s) => Number(s.searches)), 1);
    content = (
      <Panel>
        <SectionHeader title="Popular Search Queries" sub="Keywords searched by users, ranked by volume" />
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground text-xs w-8 whitespace-nowrap">#</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Query</TableHead>
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Volume</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Searches</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {searchesData.length > 0 ? searchesData.map((s, i) => (
                <TableRow key={s.query || i} className="hover:bg-muted/40 border-border">
                  <TableCell className="text-xs text-muted-foreground font-mono">#{i + 1}</TableCell>
                  <TableCell className="text-sm font-medium text-foreground">
                    <span className="flex items-center gap-1.5">
                      <MagnifyingGlass className="size-3.5 text-muted-foreground shrink-0" />
                      {s.query}
                    </span>
                  </TableCell>
                  <TableCell className="w-40">
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.round((Number(s.searches) / maxSearches) * 100)}%` }}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold text-foreground">{Number(s.searches).toLocaleString()}</TableCell>
                </TableRow>
              )) : <EmptyRow cols={4} message="No search terms recorded yet" />}
            </TableBody>
          </Table>
        </div>
      </Panel>
    );

  // ── AI ──
  } else if (tab === "ai" && aiData) {
    const totalCached = aiData.cachedSummaries + aiData.cachedCrossAnalyses;
    const totalRequests = aiData.totalApiCalls + totalCached;
    const cacheRate = totalRequests > 0 ? Math.round((totalCached / totalRequests) * 100) : 0;
    const totalTokens = aiData.totalInputTokens + aiData.totalOutputTokens;

    content = (
      <div className="space-y-6">
        {/* Top stat row */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Total API Calls"
            value={aiData.totalApiCalls}
            sub={`${aiData.todayCalls} calls today`}
            icon={Robot}
            iconClass="text-primary"
          />
          <StatCard
            label="Cached Summaries"
            value={aiData.cachedSummaries}
            sub="Unique papers summarised"
            icon={Sparkle}
            iconClass="text-primary"
          />
          <StatCard
            label="Cached Cross-Analyses"
            value={aiData.cachedCrossAnalyses}
            sub="Unique paper sets analysed"
            icon={Database}
            iconClass="text-chart-2"
          />
        {/* Token + cache row */}
          <StatCard
            label="Input Tokens"
            value={aiData.totalInputTokens}
            sub={`${Math.round(aiData.totalInputTokens / 1000)}k prompt tokens`}
            icon={Lightning}
            iconClass="text-purple-500"
          />
          <StatCard
            label="Output Tokens"
            value={aiData.totalOutputTokens}
            sub={`${Math.round(aiData.totalOutputTokens / 1000)}k completion tokens`}
            icon={Hash}
            iconClass="text-emerald-500"
          />

          {/* Cache hit rate card */}
          <div className="flex flex-col gap-3 p-4 border border-border rounded-lg bg-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Cache Hit Rate</span>
              <ChartBar className="size-4 text-yellow-500" />
            </div>
            <div className="text-2xl font-bold text-foreground tracking-tight">{cacheRate}%</div>
            <div className="space-y-1.5">
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${cacheRate}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">{totalCached.toLocaleString()} of {totalRequests.toLocaleString()} requests served from cache</p>
            </div>
          </div>
        </div>

        {/* Provider + Feature breakdown */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <SectionHeader title="By Provider" sub="Calls and tokens per AI provider" />
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Provider</TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Calls</TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Input tokens</TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Output tokens</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {aiData.providerBreakdown.length > 0 ? aiData.providerBreakdown.map((p) => (
                  <TableRow key={p.provider} className="hover:bg-muted/40 border-border">
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground capitalize">
                        {p.provider === "gemini" ? "🔵" : p.provider === "openai" || p.provider === "azure" ? "🟢" : "⚫"}
                        {p.provider === "azure" ? "OpenAI" : p.provider.charAt(0).toUpperCase() + p.provider.slice(1)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium text-foreground">{p.calls.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{p.inputTokens.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{p.outputTokens.toLocaleString()}</TableCell>
                  </TableRow>
                )) : <EmptyRow cols={4} message="No provider data yet" />}
              </TableBody>
            </Table>
          </Panel>

          <Panel>
            <SectionHeader title="By Feature" sub="How AI is being used across the app" />
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-muted-foreground text-xs whitespace-nowrap">Feature</TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Calls</TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Input tokens</TableHead>
                  <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Output tokens</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {aiData.featureBreakdown.length > 0 ? aiData.featureBreakdown.map((f) => (
                  <TableRow key={f.feature} className="hover:bg-muted/40 border-border">
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                        {f.feature === "summary" ? "✦ Paper Summary" : f.feature === "cross-analysis" ? "⊞ Cross-Analysis" : f.feature === "search" ? "🔍 AI Search" : f.feature}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium text-foreground">{f.calls.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{f.inputTokens.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{f.outputTokens.toLocaleString()}</TableCell>
                  </TableRow>
                )) : <EmptyRow cols={4} message="No feature data yet" />}
              </TableBody>
            </Table>
          </Panel>
        </div>

        {/* Top users */}
        <Panel>
          <SectionHeader title="Top AI Users" sub="Users with the most AI requests" />
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground text-xs whitespace-nowrap">User</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Calls</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Tokens in</TableHead>
                <TableHead className="text-muted-foreground text-xs text-right whitespace-nowrap">Tokens out</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {aiData.topUsers.length > 0 ? aiData.topUsers.map((u) => (
                <TableRow key={u.email} className="hover:bg-muted/40 border-border">
                  <TableCell>
                    <p className="text-sm font-medium text-foreground">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </TableCell>
                  <TableCell className="text-right text-sm font-bold text-foreground">{u.total.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">{u.inputTokens.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">{u.outputTokens.toLocaleString()}</TableCell>
                </TableRow>
              )) : <EmptyRow cols={4} message="No AI usage yet" />}
            </TableBody>
          </Table>
        </Panel>

        {/* Token total summary bar */}
        {totalTokens > 0 && (
          <Panel>
            <SectionHeader title="Token Distribution" sub="Prompt vs completion token split" />
            <div className="flex items-center gap-3">
              <div className="flex-1 h-3 rounded-full overflow-hidden bg-muted flex">
                <div
                  className="h-full bg-purple-500"
                  style={{ width: `${Math.round((aiData.totalInputTokens / totalTokens) * 100)}%` }}
                />
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${Math.round((aiData.totalOutputTokens / totalTokens) * 100)}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-6 mt-3">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-purple-500 shrink-0" />
                <span className="text-xs text-muted-foreground">Input — {aiData.totalInputTokens.toLocaleString()} ({Math.round((aiData.totalInputTokens / totalTokens) * 100)}%)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-xs text-muted-foreground">Output — {aiData.totalOutputTokens.toLocaleString()} ({Math.round((aiData.totalOutputTokens / totalTokens) * 100)}%)</span>
              </div>
            </div>
          </Panel>
        )}
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <div className="flex-1 flex flex-col min-w-0 bg-background">
          <header className="h-14 border-b border-border flex items-center justify-between px-4 sm:px-6 bg-card">
            <div className="flex items-center gap-2.5 text-sm">
              <SidebarTrigger className="-ml-1 mr-1" />
              <span className="relative flex size-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
              </span>
              <span className="font-medium text-foreground">
                {activeCount} active <span className="hidden sm:inline">{activeCount === 1 ? "visitor" : "visitors"}</span>
                <span className="hidden sm:inline text-muted-foreground font-normal"> in the last 5m</span>
              </span>
            </div>
            <Link href="/" className="text-xs text-primary hover:underline whitespace-nowrap">
              <span className="sm:hidden">← Back</span>
              <span className="hidden sm:inline">← Back to site</span>
            </Link>
          </header>

          <div className="flex-1 p-4 sm:p-6 overflow-y-auto max-w-[1400px] w-full mx-auto">
            {content}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
