"use client";

import {
  BookmarkSimple,
  ChartBar,
  Database,
  FolderSimple,
  Hash,
  Lightning,
  LinkSimple,
  Moon,
  Robot,
  Sparkle,
  Sun,
  Users,
} from "@phosphor-icons/react";
import { useTheme } from "@/components/layout/theme-provider";
import { AppSidebar } from "@/components/app-sidebar";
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

// ── Types ────────────────────────────────────────────────────────────────────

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
  usersData?: UserRow[];
  libraryData?: LibraryData;
  aiData?: AiData;
  overview?: {
    totalUsers: number;
    totalCollections: number;
    totalPapers: number;
    totalSharedLinks: number;
    aiTotalCalls: number;
    aiTodayCalls: number;
    aiTotalTokens: number;
    aiCacheRate: number;
    recentUsers: { name: string; email: string; createdAt: string }[];
  };
}

// ── Primitives ───────────────────────────────────────────────────────────────

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold">
      {name.trim()[0]?.toUpperCase() ?? "?"}
    </span>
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

function Panel({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  accent: string; // tailwind bg color class for icon pill
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground leading-snug">{label}</p>
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${accent}`}>
          <Icon className="size-4 text-white" />
        </span>
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight text-foreground">
          {typeof value === "number" ? value.toLocaleString() : value}
        </p>
        {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

// ── Tab content ──────────────────────────────────────────────────────────────

function OverviewTab({ overview }: { overview: NonNullable<AdminDashboardProps["overview"]> }) {
  return (
    <div className="space-y-6">
      {/* Library stats */}
      <div>
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Library</p>
        <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
          <StatCard label="Registered Users"  value={overview.totalUsers}       sub="total accounts"       icon={Users}          accent="bg-indigo-500" />
          <StatCard label="Collections"       value={overview.totalCollections}  sub="across all users"     icon={FolderSimple}   accent="bg-sky-500"    />
          <StatCard label="Saved Papers"      value={overview.totalPapers}       sub="items in libraries"   icon={BookmarkSimple} accent="bg-amber-500"  />
          <StatCard label="Shared Links"      value={overview.totalSharedLinks}  sub="public share links"   icon={LinkSimple}     accent="bg-emerald-500"/>
        </div>
      </div>

      {/* AI stats */}
      <div>
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">AI Usage</p>
        <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total AI Calls"   value={overview.aiTotalCalls}   sub={`${overview.aiTodayCalls} today`}           icon={Robot}    accent="bg-primary"    />
          <StatCard label="Tokens Consumed"  value={overview.aiTotalTokens}  sub="input + output tokens"                      icon={Lightning} accent="bg-purple-500" />
          <StatCard label="Cache Hit Rate"   value={`${overview.aiCacheRate}%`} sub="requests served from cache"              icon={Database}  accent="bg-teal-500"   />
          <StatCard label="Calls Today"      value={overview.aiTodayCalls}   sub="AI requests since midnight"                 icon={ChartBar}  accent="bg-rose-500"   />
        </div>
      </div>

      {/* Recent users */}
      <Panel title="Recently Joined" sub="Newest accounts on EzyCite">
        <div className="divide-y divide-border">
          {overview.recentUsers.length > 0 ? overview.recentUsers.map((u) => (
            <div key={u.email} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={u.name} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                </div>
              </div>
              <time className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                {new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </time>
            </div>
          )) : (
            <p className="py-4 text-sm text-muted-foreground italic">No users yet</p>
          )}
        </div>
      </Panel>
    </div>
  );
}

function UsersTab({ usersData }: { usersData: UserRow[] }) {
  return (
    <Panel title="All Users" sub={`${usersData.length} registered accounts`}>
      <div className="overflow-x-auto -mx-5 px-5">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-border">
              <TableHead className="text-muted-foreground text-xs font-semibold">User</TableHead>
              <TableHead className="text-muted-foreground text-xs font-semibold">Email</TableHead>
              <TableHead className="text-muted-foreground text-xs font-semibold text-right">Collections</TableHead>
              <TableHead className="text-muted-foreground text-xs font-semibold text-right">Papers</TableHead>
              <TableHead className="text-muted-foreground text-xs font-semibold text-right">Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersData.length > 0 ? usersData.map((u) => (
              <TableRow key={u.id} className="hover:bg-muted/40 border-border">
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={u.name} />
                    <span className="text-sm font-medium text-foreground">{u.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                <TableCell className="text-right text-sm text-foreground">{u.collectionsCount}</TableCell>
                <TableCell className="text-right">
                  <span className="text-sm font-semibold text-foreground">{u.papersCount}</span>
                </TableCell>
                <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">
                  {new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </TableCell>
              </TableRow>
            )) : <EmptyRow cols={5} message="No users yet" />}
          </TableBody>
        </Table>
      </div>
    </Panel>
  );
}

function LibraryTab({ libraryData }: { libraryData: LibraryData }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Users"      value={libraryData.totalUsers}       sub="registered accounts"  icon={Users}          accent="bg-indigo-500" />
        <StatCard label="Collections"      value={libraryData.totalCollections}  sub="across all users"     icon={FolderSimple}   accent="bg-sky-500"    />
        <StatCard label="Saved Papers"     value={libraryData.totalPapers}       sub="items saved"          icon={BookmarkSimple} accent="bg-amber-500"  />
        <StatCard label="Share Links"      value={libraryData.totalSharedLinks}  sub="active links"         icon={LinkSimple}     accent="bg-emerald-500"/>
      </div>
      <Panel title="Top Collectors" sub="Users with the most saved papers">
        <div className="overflow-x-auto -mx-5 px-5">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border">
                <TableHead className="text-muted-foreground text-xs font-semibold w-10">#</TableHead>
                <TableHead className="text-muted-foreground text-xs font-semibold">User</TableHead>
                <TableHead className="text-muted-foreground text-xs font-semibold">Email</TableHead>
                <TableHead className="text-muted-foreground text-xs font-semibold text-right">Papers</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {libraryData.topCollectors.length > 0 ? libraryData.topCollectors.map((u, i) => (
                <TableRow key={u.email} className="hover:bg-muted/40 border-border">
                  <TableCell className="text-xs text-muted-foreground font-mono">#{i + 1}</TableCell>
                  <TableCell className="text-sm font-medium text-foreground">{u.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-right">
                    <span className="text-sm font-bold text-foreground">{u.papers}</span>
                  </TableCell>
                </TableRow>
              )) : <EmptyRow cols={4} message="No library data yet" />}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </div>
  );
}

function AiTab({ aiData }: { aiData: AiData }) {
  const totalCached = aiData.cachedSummaries + aiData.cachedCrossAnalyses;
  const totalRequests = aiData.totalApiCalls + totalCached;
  const cacheRate = totalRequests > 0 ? Math.round((totalCached / totalRequests) * 100) : 0;
  const totalTokens = aiData.totalInputTokens + aiData.totalOutputTokens;

  return (
    <div className="space-y-6">
      {/* Key numbers */}
      <div className="grid gap-4 grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total API Calls"         value={aiData.totalApiCalls}       sub={`${aiData.todayCalls} today`}                       icon={Robot}    accent="bg-primary"    />
        <StatCard label="Cached Summaries"        value={aiData.cachedSummaries}     sub="unique papers summarised"                           icon={Sparkle}  accent="bg-violet-500" />
        <StatCard label="Cached Cross-Analyses"   value={aiData.cachedCrossAnalyses} sub="unique paper sets analysed"                         icon={Database}  accent="bg-teal-500"   />
        <StatCard label="Input Tokens"            value={aiData.totalInputTokens}    sub={`${(aiData.totalInputTokens/1000).toFixed(1)}k prompt tokens`}    icon={Lightning} accent="bg-amber-500"  />
        <StatCard label="Output Tokens"           value={aiData.totalOutputTokens}   sub={`${(aiData.totalOutputTokens/1000).toFixed(1)}k completion tokens`} icon={Hash}      accent="bg-sky-500"    />

        {/* Cache rate card */}
        <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">Cache Hit Rate</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500">
              <ChartBar className="size-4 text-white" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold tracking-tight text-foreground">{cacheRate}%</p>
            <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${cacheRate}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{totalCached.toLocaleString()} of {totalRequests.toLocaleString()} served from cache</p>
          </div>
        </div>
      </div>

      {/* Token distribution */}
      {totalTokens > 0 && (
        <Panel title="Token Distribution" sub="Prompt vs completion split">
          <div className="h-2 w-full rounded-full overflow-hidden bg-muted flex">
            <div className="h-full bg-violet-500" style={{ width: `${Math.round((aiData.totalInputTokens / totalTokens) * 100)}%` }} />
            <div className="h-full bg-sky-500" style={{ width: `${Math.round((aiData.totalOutputTokens / totalTokens) * 100)}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-violet-500 shrink-0" />
              <span className="text-xs text-muted-foreground">
                Input — {aiData.totalInputTokens.toLocaleString()} ({Math.round((aiData.totalInputTokens / totalTokens) * 100)}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-sky-500 shrink-0" />
              <span className="text-xs text-muted-foreground">
                Output — {aiData.totalOutputTokens.toLocaleString()} ({Math.round((aiData.totalOutputTokens / totalTokens) * 100)}%)
              </span>
            </div>
          </div>
        </Panel>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* By provider */}
        <Panel title="By Provider" sub="Calls and tokens per AI provider">
          <div className="overflow-x-auto -mx-5 px-5">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-muted-foreground text-xs font-semibold">Provider</TableHead>
                  <TableHead className="text-muted-foreground text-xs font-semibold text-right">Calls</TableHead>
                  <TableHead className="text-muted-foreground text-xs font-semibold text-right">In tokens</TableHead>
                  <TableHead className="text-muted-foreground text-xs font-semibold text-right">Out tokens</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {aiData.providerBreakdown.length > 0 ? aiData.providerBreakdown.map((p) => (
                  <TableRow key={p.provider} className="hover:bg-muted/40 border-border">
                    <TableCell>
                      <span className="text-sm font-medium text-foreground capitalize">
                        {p.provider === "gemini" ? "🔵 Gemini" : p.provider === "azure" ? "🟢 Azure OpenAI" : `⚫ ${p.provider}`}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm font-semibold text-foreground">{p.calls.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{p.inputTokens.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{p.outputTokens.toLocaleString()}</TableCell>
                  </TableRow>
                )) : <EmptyRow cols={4} message="No provider data yet" />}
              </TableBody>
            </Table>
          </div>
        </Panel>

        {/* By feature */}
        <Panel title="By Feature" sub="How AI is used across the app">
          <div className="overflow-x-auto -mx-5 px-5">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="text-muted-foreground text-xs font-semibold">Feature</TableHead>
                  <TableHead className="text-muted-foreground text-xs font-semibold text-right">Calls</TableHead>
                  <TableHead className="text-muted-foreground text-xs font-semibold text-right">In tokens</TableHead>
                  <TableHead className="text-muted-foreground text-xs font-semibold text-right">Out tokens</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {aiData.featureBreakdown.length > 0 ? aiData.featureBreakdown.map((f) => (
                  <TableRow key={f.feature} className="hover:bg-muted/40 border-border">
                    <TableCell>
                      <span className="text-sm font-medium text-foreground">
                        {f.feature === "summary" ? "✦ Paper Summary" : f.feature === "cross-analysis" ? "⊞ Cross-Analysis" : f.feature === "search" ? "🔍 AI Search" : f.feature}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm font-semibold text-foreground">{f.calls.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{f.inputTokens.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{f.outputTokens.toLocaleString()}</TableCell>
                  </TableRow>
                )) : <EmptyRow cols={4} message="No feature data yet" />}
              </TableBody>
            </Table>
          </div>
        </Panel>
      </div>

      {/* Top AI users */}
      <Panel title="Top AI Users" sub="Users with the most AI requests">
        <div className="overflow-x-auto -mx-5 px-5">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border">
                <TableHead className="text-muted-foreground text-xs font-semibold">User</TableHead>
                <TableHead className="text-muted-foreground text-xs font-semibold text-right">Total calls</TableHead>
                <TableHead className="text-muted-foreground text-xs font-semibold text-right">Tokens in</TableHead>
                <TableHead className="text-muted-foreground text-xs font-semibold text-right">Tokens out</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {aiData.topUsers.length > 0 ? aiData.topUsers.map((u) => (
                <TableRow key={u.email} className="hover:bg-muted/40 border-border">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.name} />
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.name}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-sm font-bold text-foreground">{u.total.toLocaleString()}</span>
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">{u.inputTokens.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">{u.outputTokens.toLocaleString()}</TableCell>
                </TableRow>
              )) : <EmptyRow cols={4} message="No AI usage yet" />}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </div>
  );
}

// ── Page header ──────────────────────────────────────────────────────────────

const TAB_LABELS: Record<string, string> = {
  overview: "Overview",
  users:    "Users",
  library:  "Library",
  ai:       "AI Summaries",
};

function AdminHeader({ tab }: { tab: string }) {
  const { theme, toggle } = useTheme();

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/95 backdrop-blur-sm px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <SidebarTrigger className="-ml-1 shrink-0" />
        <div className="h-4 w-px bg-border shrink-0" />
        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-foreground truncate">
            {TAB_LABELS[tab] ?? "Dashboard"}
          </h1>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          {theme === "dark"
            ? <Sun className="size-4" weight="bold" />
            : <Moon className="size-4" weight="bold" />}
        </button>
      </div>
    </header>
  );
}

// ── Main export ──────────────────────────────────────────────────────────────

export function AdminDashboard({ tab, overview, usersData, libraryData, aiData }: AdminDashboardProps) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-h-screen bg-background">
        <AdminHeader tab={tab} />

        <main className="p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {tab === "overview" && overview && <OverviewTab overview={overview} />}
          {tab === "users"    && usersData   && <UsersTab usersData={usersData} />}
          {tab === "library"  && libraryData  && <LibraryTab libraryData={libraryData} />}
          {tab === "ai"       && aiData       && <AiTab aiData={aiData} />}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
