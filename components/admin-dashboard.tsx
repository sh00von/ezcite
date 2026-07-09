"use client";

import {
  ArrowSquareOut,
  BookmarkSimple,
  Browser,
  ChartPieSlice,
  FolderSimple,
  LinkSimple,
  Sparkle,
  Timer,
  Users,
  Lightning,
  Hash
} from "@phosphor-icons/react";
import Link from "next/link";
import { AnalyticsChart } from "@/components/analytics-chart";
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
  totalApiCalls: number;
  todayCalls: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  topUsers: { name: string; email: string; total: number }[];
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
  };
  pagesData?: PageRow[];
  clicksData?: ClickRow[];
  searchesData?: SearchRow[];
}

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

  if (tab === "overview" && overview) {
    // Group active views for the mini real-time list
    const recentPages = overview.recentActivity
      .filter((event) => event.eventType === "page_view")
      .slice(0, 5);

    content = (
      <div className="space-y-6">
        {/* Core Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex flex-row items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">
                Page Views
              </span>
              <Browser className="size-4 text-primary" />
            </div>
            <div className="text-2xl font-bold text-foreground">
              {overview.totalViews.toLocaleString()}
            </div>
          </div>
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex flex-row items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">
                Unique Visitors
              </span>
              <Users className="size-4 text-chart-2" />
            </div>
            <div className="text-2xl font-bold text-foreground">
              {overview.totalVisitors.toLocaleString()}
            </div>
          </div>
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex flex-row items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">
                Avg. Time on Page
              </span>
              <Timer className="size-4 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div className="text-2xl font-bold text-foreground">
              {overview.avgDuration}s
            </div>
          </div>
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex flex-row items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">
                Bounce Rate
              </span>
              <ChartPieSlice className="size-4 text-destructive" />
            </div>
            <div className="text-2xl font-bold text-foreground">
              {overview.bounceRate}%
            </div>
          </div>
        </div>

        {/* GA4 Style Audience Overview & Realtime Widget */}
        <div className="grid gap-4 md:grid-cols-3">
          <AnalyticsChart data={overview.chartData} />

          {/* Realtime Widget */}
          <div className="flex flex-col justify-between p-4 sm:p-6 border border-border rounded-lg bg-card/10">
            <div className="pb-3">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
                </span>
                <h3 className="text-sm font-bold tracking-wider uppercase text-muted-foreground">
                  Realtime
                </h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Active users right now
              </p>
            </div>
            <div className="flex-1 flex flex-col justify-between gap-6">
              <div>
                <div className="text-4xl font-extrabold text-foreground tracking-tight">
                  {activeCount}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Users active in last 5 minutes
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Top Active Pages
                </h4>
                <div className="space-y-2">
                  {recentPages.length > 0 ? (
                    recentPages.map((page) => (
                      <div
                        key={page.id}
                        className="flex justify-between items-center text-xs border-b border-border/50 pb-1.5 last:border-0 last:pb-0"
                      >
                        <span className="font-mono text-muted-foreground truncate max-w-[180px]">
                          {page.path || "/"}
                        </span>
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-1 py-0 font-normal"
                        >
                          Active
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-muted-foreground italic">
                      No recent page views
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="space-y-4 p-4 sm:p-6 border border-border rounded-lg bg-card/10">
          <div>
            <h3 className="text-foreground text-base font-semibold">
              Live Activity Feed
            </h3>
            <p className="text-muted-foreground text-xs">
              The latest 10 events happening on the site
            </p>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-muted/30">
                  <TableHead className="text-muted-foreground">Event</TableHead>
                  <TableHead className="text-muted-foreground">Path</TableHead>
                  <TableHead className="text-muted-foreground">
                    Details
                  </TableHead>
                  <TableHead className="text-muted-foreground text-right">
                    Time
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.recentActivity.map((event) => {
                  const meta = event.metadata as EventMetadata | null;
                  return (
                    <TableRow
                      key={event.id}
                      className="hover:bg-muted/55 border-border"
                    >
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="capitalize text-foreground border-border"
                        >
                          {event.eventType.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-foreground truncate max-w-[150px]">
                        {event.path || "/"}
                      </TableCell>
                      <TableCell className="text-muted-foreground truncate max-w-[300px]">
                        {meta?.analyticsId ? (
                          <span className="font-semibold text-primary">
                            ID: {meta.analyticsId}
                          </span>
                        ) : meta?.text ? (
                          <span>Text: {meta.text}</span>
                        ) : meta?.referrer ? (
                          <span>From: {meta.referrer}</span>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                        {new Date(event.createdAt).toLocaleTimeString()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    );
  } else if (tab === "pages" && pagesData) {
    content = (
      <div className="space-y-4 p-4 sm:p-6 border border-border rounded-lg bg-card/10">
        <div>
          <h3 className="text-foreground text-lg font-semibold tracking-tight">
            Page Performance
          </h3>
          <p className="text-muted-foreground text-sm">
            Detailed performance of pages by view and visitor metrics
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-muted/30">
                <TableHead className="text-muted-foreground">
                  Page Path
                </TableHead>
                <TableHead className="text-muted-foreground text-right">
                  Views
                </TableHead>
                <TableHead className="text-muted-foreground text-right">
                  Avg. Duration
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagesData.length > 0 ? (
                pagesData.map((page) => (
                  <TableRow
                    key={page.path || "/"}
                    className="hover:bg-muted/50 border-border"
                  >
                    <TableCell className="font-medium text-foreground">
                      {page.path || "/"}
                    </TableCell>
                    <TableCell className="text-right text-foreground">
                      {Number(page.views).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-foreground">
                      {page.avg_duration ? `${page.avg_duration}s` : "0s"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="text-center text-muted-foreground py-10"
                  >
                    No page views recorded yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  } else if (tab === "clicks" && clicksData) {
    content = (
      <div className="space-y-4 p-4 sm:p-6 border border-border rounded-lg bg-card/10">
        <div>
          <h3 className="text-foreground text-lg font-semibold tracking-tight">
            Interactions & Clicks
          </h3>
          <p className="text-muted-foreground text-sm">
            Analysis of element clicks and outbound navigation
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-muted/30">
                <TableHead className="text-muted-foreground">
                  Analytics ID
                </TableHead>
                <TableHead className="text-muted-foreground">
                  Element Type
                </TableHead>
                <TableHead className="text-muted-foreground">
                  Text Label
                </TableHead>
                <TableHead className="text-muted-foreground">
                  Destination
                </TableHead>
                <TableHead className="text-muted-foreground text-right">
                  Click Count
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clicksData.length > 0 ? (
                clicksData.map((click) => (
                  <TableRow
                    key={`${click.analytics_id || "unlabeled"}_${click.text || "notext"}_${click.href || "nohref"}_${click.element || "noelement"}`}
                    className="hover:bg-muted/50 border-border"
                  >
                    <TableCell className="font-semibold text-primary">
                      {click.analytics_id || "Unlabeled"}
                    </TableCell>
                    <TableCell className="text-foreground">
                      <Badge
                        variant="outline"
                        className="capitalize text-foreground border-border"
                      >
                        {click.element || "button"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-foreground max-w-[200px] truncate">
                      {click.text || "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[200px] truncate font-mono text-xs">
                      {click.href ? (
                        <a
                          href={click.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 hover:underline text-primary"
                        >
                          {click.href} <ArrowSquareOut className="size-3" />
                        </a>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell className="text-right font-bold text-foreground">
                      {Number(click.clicks).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground py-10"
                  >
                    No clicks recorded yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  } else if (tab === "users" && usersData) {
    content = (
      <div className="space-y-4 p-4 sm:p-6 border border-border rounded-lg bg-card/10">
        <div>
          <h3 className="text-foreground text-lg font-semibold tracking-tight">Registered Users</h3>
          <p className="text-muted-foreground text-sm">{usersData.length} total accounts</p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-muted/30">
                <TableHead className="text-muted-foreground">User</TableHead>
                <TableHead className="text-muted-foreground">Email</TableHead>
                <TableHead className="text-muted-foreground text-right">Collections</TableHead>
                <TableHead className="text-muted-foreground text-right">Papers</TableHead>
                <TableHead className="text-muted-foreground text-right">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersData.length > 0 ? usersData.map((u) => (
                <TableRow key={u.id} className="hover:bg-muted/50 border-border">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="size-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold shrink-0">
                        {u.name.trim()[0]?.toUpperCase()}
                      </div>
                      <span className="font-medium text-foreground">{u.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-right text-foreground">{u.collectionsCount}</TableCell>
                  <TableCell className="text-right text-foreground font-medium">{u.papersCount}</TableCell>
                  <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-10">No users yet</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  } else if (tab === "library" && libraryData) {
    content = (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Registered Users", value: libraryData.totalUsers, icon: Users, color: "text-primary" },
            { label: "Collections", value: libraryData.totalCollections, icon: FolderSimple, color: "text-chart-2" },
            { label: "Saved Papers", value: libraryData.totalPapers, icon: BookmarkSimple, color: "text-yellow-600 dark:text-yellow-400" },
            { label: "Share Links", value: libraryData.totalSharedLinks, icon: LinkSimple, color: "text-destructive" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
              <div className="flex flex-row items-center justify-between pb-2">
                <span className="text-muted-foreground text-sm font-medium">{label}</span>
                <Icon className={`size-4 ${color}`} />
              </div>
              <div className="text-2xl font-bold text-foreground">{value.toLocaleString()}</div>
            </div>
          ))}
        </div>

        <div className="space-y-4 p-4 sm:p-6 border border-border rounded-lg bg-card/10">
          <div>
            <h3 className="text-foreground text-base font-semibold">Top Collectors</h3>
            <p className="text-muted-foreground text-xs">Users with the most saved papers</p>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-muted/30">
                <TableHead className="text-muted-foreground">User</TableHead>
                <TableHead className="text-muted-foreground">Email</TableHead>
                <TableHead className="text-muted-foreground text-right">Papers Saved</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {libraryData.topCollectors.length > 0 ? libraryData.topCollectors.map((u, i) => (
                <TableRow key={u.email} className="hover:bg-muted/50 border-border">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-4">#{i + 1}</span>
                      <span className="font-medium text-foreground">{u.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-right font-bold text-foreground">{u.papers}</TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-10">No library data yet</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  } else if (tab === "search" && searchesData) {
    content = (
      <div className="space-y-4 p-4 sm:p-6 border border-border rounded-lg bg-card/10">
        <div>
          <h3 className="text-foreground text-lg font-semibold tracking-tight">
            Popular Search Queries
          </h3>
          <p className="text-muted-foreground text-sm">
            Keywords and terms searched by your users
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-muted/30">
                <TableHead className="text-muted-foreground">
                  Search Term
                </TableHead>
                <TableHead className="text-muted-foreground text-right">
                  Search Volume
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {searchesData.length > 0 ? (
                searchesData.map((search) => (
                  <TableRow
                    key={search.query || "noquery"}
                    className="hover:bg-muted/50 border-border"
                  >
                    <TableCell className="font-semibold text-foreground">
                      "{search.query}"
                    </TableCell>
                    <TableCell className="text-right text-foreground font-medium">
                      {Number(search.searches).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={2}
                    className="text-center text-muted-foreground py-10"
                  >
                    No search terms recorded yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  } else if (tab === "ai" && aiData) {
    const savedRate = aiData.totalApiCalls > 0
      ? Math.round((aiData.cachedSummaries / (aiData.totalApiCalls + aiData.cachedSummaries)) * 100)
      : 0;
    content = (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">Cached Summaries</span>
              <Sparkle className="size-4 text-primary" />
            </div>
            <div className="text-2xl font-bold">{aiData.cachedSummaries.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Unique papers summarized</p>
          </div>
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">Total API Calls</span>
              <ChartPieSlice className="size-4 text-chart-2" />
            </div>
            <div className="text-2xl font-bold">{aiData.totalApiCalls.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{savedRate}% served from cache</p>
          </div>
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">Today's Calls</span>
              <Timer className="size-4 text-chart-3" />
            </div>
            <div className="text-2xl font-bold">{aiData.todayCalls.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Gemini API calls today</p>
          </div>
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">Input Tokens</span>
              <Lightning className="size-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold">{aiData.totalInputTokens.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total prompt tokens</p>
          </div>
          <div className="space-y-1 p-4 border border-border rounded-lg bg-card/10">
            <div className="flex items-center justify-between pb-2">
              <span className="text-muted-foreground text-sm font-medium">Output Tokens</span>
              <Hash className="size-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold">{aiData.totalOutputTokens.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total completion tokens</p>
          </div>
        </div>
        <div className="space-y-4 p-4 sm:p-6 border border-border rounded-lg bg-card/10">
          <div>
            <h3 className="text-foreground text-lg font-semibold tracking-tight">Top Users</h3>
            <p className="text-muted-foreground text-sm">Users who generated the most summaries</p>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-muted/30">
                <TableHead className="text-muted-foreground">User</TableHead>
                <TableHead className="text-muted-foreground text-right">Total Summaries</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {aiData.topUsers.length > 0 ? (
                aiData.topUsers.map((u) => (
                  <TableRow key={u.email} className="hover:bg-muted/50 border-border">
                    <TableCell>
                      <p className="font-semibold text-foreground">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </TableCell>
                    <TableCell className="text-right font-medium">{u.total.toLocaleString()}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={2} className="text-center text-muted-foreground py-10">
                    No AI summaries generated yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* ── Main Dashboard Layout ── */}
        <div className="flex-1 flex flex-col min-w-0 bg-background/50">
          {/* Top Control Bar */}
          <header className="h-16 border-b border-border flex items-center justify-between px-4 sm:px-8 bg-card backdrop-blur-md">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <SidebarTrigger className="-ml-1 mr-2" />
              <span className="relative flex size-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
              </span>
              <span className="font-semibold text-foreground">
                {activeCount} active{" "}
                {activeCount === 1 ? "visitor" : "visitors"}{" "}
                <span className="hidden sm:inline">in the last 5m</span>
              </span>
            </div>

            <div className="flex items-center gap-4">
              <Link href="/" className="text-xs text-primary hover:underline">
                Back to Site
              </Link>
            </div>
          </header>

          {/* Dashboard Panels */}
          <div className="flex-1 p-4 sm:p-8 overflow-y-auto max-w-[1400px] w-full mx-auto">
            {content}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
