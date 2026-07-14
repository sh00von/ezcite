import { desc, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { aiSummaries, aiSummaryUsage, collections, crossAnalysisCache, events, savedPapers, sharedLinks, user } from "@/lib/db/schema";

export const metadata: Metadata = {
  title: "Admin Analytics Dashboard - EzyCite",
};

export const revalidate = 0; // Fresh analytics only

interface SearchParams {
  tab?: string;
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

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // Authentication check — uses the same Better Auth session as the frontend
  const session = await auth.api.getSession({ headers: await headers() });
  const adminEmail = process.env.ADMIN_EMAIL;
  const isAdmin = !!session?.user?.email && session.user.email === adminEmail;

  if (!isAdmin) {
    redirect("/admin/login");
  }

  const { tab = "overview" } = await searchParams;

  // 1. Fetch Shared Metrics (Active visitors in last 5 minutes, excluding admin views)
  const activeUsersQuery = await db.execute(sql`
    SELECT COUNT(DISTINCT session_id) as active_count
    FROM events
    WHERE created_at >= NOW() - INTERVAL '5 minutes' AND (path IS NULL OR path NOT LIKE '/admin%')
  `);
  const activeCount = Number(activeUsersQuery.rows[0]?.active_count || 0);

  // Tab specific data loaders
  let usersData: { id: string; name: string; email: string; image: string | null; createdAt: string; collectionsCount: number; papersCount: number }[] | undefined;
  let libraryData: { totalUsers: number; totalCollections: number; totalPapers: number; totalSharedLinks: number; topCollectors: { name: string; email: string; papers: number }[] } | undefined;
  let aiData: {
    cachedSummaries: number;
    cachedCrossAnalyses: number;
    totalApiCalls: number;
    todayCalls: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    providerBreakdown: { provider: string; calls: number; inputTokens: number; outputTokens: number }[];
    featureBreakdown: { feature: string; calls: number; inputTokens: number; outputTokens: number }[];
    topUsers: { name: string; email: string; total: number; inputTokens: number; outputTokens: number }[];
  } | undefined;

  let overviewData:
    | {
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
        // cross-section summaries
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
      }
    | undefined;
  let pagesData: PageRow[] | undefined;
  let clicksData: ClickRow[] | undefined;
  let searchesData: SearchRow[] | undefined;

  if (tab === "overview") {
    // Basic stats excluding admin
    const viewsQuery = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(events)
      .where(
        sql`${events.eventType} = 'page_view' AND (${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%')`,
      );
    const totalViews = viewsQuery[0]?.count || 0;

    const visitorsQuery = await db
      .select({
        count: sql<number>`cast(count(distinct ${events.sessionId}) as integer)`,
      })
      .from(events)
      .where(sql`${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%'`);
    const totalVisitors = visitorsQuery[0]?.count || 0;

    const avgDurationQuery = await db
      .select({ avg: sql<number>`avg(duration_ms)` })
      .from(events)
      .where(
        sql`${events.eventType} = 'page_leave' AND (${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%')`,
      );
    const avgDuration = avgDurationQuery[0]?.avg
      ? Math.round(avgDurationQuery[0].avg / 1000)
      : 0;

    // Calculate Bounce Rate (sessions with only 1 page view, excluding admin)
    const bounceQuery = await db.execute(sql`
      WITH session_counts AS (
        SELECT session_id, COUNT(*) as view_count
        FROM events
        WHERE event_type = 'page_view' AND (path IS NULL OR path NOT LIKE '/admin%')
        GROUP BY session_id
      )
      SELECT 
        COUNT(*) as total_sessions,
        SUM(CASE WHEN view_count = 1 THEN 1 ELSE 0 END) as bounce_sessions
      FROM session_counts
    `);
    const totalSessions = Number(bounceQuery.rows[0]?.total_sessions || 0);
    const bounceSessions = Number(bounceQuery.rows[0]?.bounce_sessions || 0);
    const bounceRate =
      totalSessions > 0
        ? Math.round((bounceSessions / totalSessions) * 100)
        : 0;

    // Charts: Page Views & Visitors over time excluding admin
    const viewsPerDay = await db
      .select({
        date: sql<string>`to_char(created_at, 'YYYY-MM-DD')`,
        views: sql<number>`cast(count(*) as integer)`,
      })
      .from(events)
      .where(
        sql`${events.eventType} = 'page_view' AND (${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%')`,
      )
      .groupBy(sql`to_char(created_at, 'YYYY-MM-DD')`)
      .orderBy(sql`to_char(created_at, 'YYYY-MM-DD')`);

    const visitorsPerDay = await db
      .select({
        date: sql<string>`to_char(created_at, 'YYYY-MM-DD')`,
        visitors: sql<number>`cast(count(distinct ${events.sessionId}) as integer)`,
      })
      .from(events)
      .where(sql`${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%'`)
      .groupBy(sql`to_char(created_at, 'YYYY-MM-DD')`)
      .orderBy(sql`to_char(created_at, 'YYYY-MM-DD')`);

    const chartData = viewsPerDay.map((v) => {
      const visitorRecord = visitorsPerDay.find((vis) => vis.date === v.date);
      return {
        date: v.date,
        views: v.views,
        visitors: visitorRecord ? visitorRecord.visitors : 0,
      };
    });

    // Recent Activity log excluding admin
    const recentActivityRaw = await db
      .select()
      .from(events)
      .where(sql`${events.path} IS NULL OR ${events.path} NOT LIKE '/admin%'`)
      .orderBy(desc(events.createdAt))
      .limit(10);

    const recentActivity = recentActivityRaw.map((event) => ({
      id: event.id,
      eventType: event.eventType,
      path: event.path,
      metadata: event.metadata,
      createdAt: event.createdAt.toISOString(),
    }));

    // Cross-section summary fetches
    const today = new Date().toISOString().slice(0, 10);
    const [
      totalUsersRes, totalColRes, totalPapersRes, totalSharesRes,
      aiTotalRes, aiTodayRes, aiTokensRes, aiCachedRes, aiCrossRes,
      topPagesRes, topSearchesRes, recentUsersRes,
    ] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(user),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(collections),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(savedPapers),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(sharedLinks),
      db.select({ total: sql<number>`cast(coalesce(sum(count), 0) as integer)` }).from(aiSummaryUsage),
      db.select({ total: sql<number>`cast(coalesce(sum(count), 0) as integer)` }).from(aiSummaryUsage).where(sql`${aiSummaryUsage.date} = ${today}`),
      db.select({ total: sql<number>`cast(coalesce(sum(input_tokens) + sum(output_tokens), 0) as integer)` }).from(aiSummaryUsage),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(aiSummaries),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(crossAnalysisCache),
      db.execute(sql`
        SELECT path, COUNT(*) as views FROM events
        WHERE event_type = 'page_view' AND (path IS NULL OR path NOT LIKE '/admin%')
        GROUP BY path ORDER BY views DESC LIMIT 5
      `),
      db.execute(sql`
        SELECT metadata->>'query' as query, COUNT(*) as searches FROM events
        WHERE event_type = 'search' AND metadata->>'query' IS NOT NULL AND (path IS NULL OR path NOT LIKE '/admin%')
        GROUP BY metadata->>'query' ORDER BY searches DESC LIMIT 5
      `),
      db.execute(sql`SELECT name, email, created_at FROM "user" ORDER BY created_at DESC LIMIT 5`),
    ]);

    const aiTotalCalls = aiTotalRes[0]?.total ?? 0;
    const aiTodayCalls = aiTodayRes[0]?.total ?? 0;
    const aiTotalTokens = aiTokensRes[0]?.total ?? 0;
    const totalCached = (aiCachedRes[0]?.count ?? 0) + (aiCrossRes[0]?.count ?? 0);
    const totalRequests = aiTotalCalls + totalCached;
    const aiCacheRate = totalRequests > 0 ? Math.round((totalCached / totalRequests) * 100) : 0;

    overviewData = {
      totalViews,
      totalVisitors,
      avgDuration,
      bounceRate,
      chartData,
      recentActivity,
      totalUsers: totalUsersRes[0]?.count ?? 0,
      totalCollections: totalColRes[0]?.count ?? 0,
      totalPapers: totalPapersRes[0]?.count ?? 0,
      totalSharedLinks: totalSharesRes[0]?.count ?? 0,
      aiTotalCalls,
      aiTodayCalls,
      aiTotalTokens,
      aiCacheRate,
      topPages: (topPagesRes.rows as Array<{ path: string | null; views: number }>).map(r => ({ path: r.path, views: Number(r.views) })),
      topSearches: (topSearchesRes.rows as Array<{ query: string | null; searches: number }>).map(r => ({ query: r.query, searches: Number(r.searches) })),
      recentUsers: (recentUsersRes.rows as Array<{ name: string; email: string; created_at: Date }>).map(r => ({ name: r.name, email: r.email, createdAt: new Date(r.created_at).toISOString() })),
    };
  } else if (tab === "pages") {
    const pagesQuery = await db.execute(sql`
      SELECT 
        v.path, 
        COUNT(v.id) as views,
        ROUND(AVG(l.duration_ms) / 1000.0, 1) as avg_duration
      FROM events v
      LEFT JOIN events l ON v.session_id = l.session_id AND v.path = l.path AND l.event_type = 'page_leave'
      WHERE v.event_type = 'page_view' AND (v.path IS NULL OR v.path NOT LIKE '/admin%')
      GROUP BY v.path
      ORDER BY views DESC
    `);
    pagesData = pagesQuery.rows as unknown as PageRow[];
  } else if (tab === "clicks") {
    const clicksQuery = await db.execute(sql`
      SELECT 
        metadata->>'analyticsId' as analytics_id,
        metadata->>'text' as text,
        metadata->>'element' as element,
        metadata->>'href' as href,
        COUNT(*) as clicks
      FROM events
      WHERE (event_type = 'click' OR event_type = 'outbound_click') AND (path IS NULL OR path NOT LIKE '/admin%')
      GROUP BY metadata->>'analyticsId', metadata->>'text', metadata->>'element', metadata->>'href'
      ORDER BY clicks DESC
    `);
    clicksData = clicksQuery.rows as unknown as ClickRow[];
  } else if (tab === "users") {
    const usersQuery = await db.execute(sql`
      SELECT
        u.id, u.name, u.email, u.image, u.created_at,
        COUNT(DISTINCT c.id) as collections_count,
        COUNT(DISTINCT sp.id) as papers_count
      FROM "user" u
      LEFT JOIN collections c ON c.user_id = u.id
      LEFT JOIN saved_papers sp ON sp.user_id = u.id
      GROUP BY u.id, u.name, u.email, u.image, u.created_at
      ORDER BY u.created_at DESC
    `);
    usersData = (usersQuery.rows as Array<{ id: string; name: string; email: string; image: string | null; created_at: Date; collections_count: number; papers_count: number }>).map(r => ({
      id: r.id,
      name: r.name,
      email: r.email,
      image: r.image,
      createdAt: new Date(r.created_at).toISOString(),
      collectionsCount: Number(r.collections_count),
      papersCount: Number(r.papers_count),
    }));
  } else if (tab === "library") {
    const [totalUsersRes, totalColRes, totalPapersRes, totalSharesRes] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(user),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(collections),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(savedPapers),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(sharedLinks),
    ]);
    const topCollectorsQuery = await db.execute(sql`
      SELECT u.name, u.email, COUNT(sp.id) as papers
      FROM "user" u
      JOIN saved_papers sp ON sp.user_id = u.id
      GROUP BY u.id, u.name, u.email
      ORDER BY papers DESC
      LIMIT 10
    `);
    libraryData = {
      totalUsers: totalUsersRes[0]?.count ?? 0,
      totalCollections: totalColRes[0]?.count ?? 0,
      totalPapers: totalPapersRes[0]?.count ?? 0,
      totalSharedLinks: totalSharesRes[0]?.count ?? 0,
      topCollectors: (topCollectorsQuery.rows as Array<{ name: string; email: string; papers: number }>).map(r => ({ name: r.name, email: r.email, papers: Number(r.papers) })),
    };
  } else if (tab === "ai") {
    const today = new Date().toISOString().slice(0, 10);
    const [cachedRes, cachedCrossRes, totalCallsRes, todayCallsRes, tokensRes] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(aiSummaries),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(crossAnalysisCache),
      db.select({ total: sql<number>`cast(coalesce(sum(count), 0) as integer)` }).from(aiSummaryUsage),
      db.select({ total: sql<number>`cast(coalesce(sum(count), 0) as integer)` }).from(aiSummaryUsage).where(sql`${aiSummaryUsage.date} = ${today}`),
      db.select({
        totalInput: sql<number>`cast(coalesce(sum(input_tokens), 0) as integer)`,
        totalOutput: sql<number>`cast(coalesce(sum(output_tokens), 0) as integer)`,
      }).from(aiSummaryUsage),
    ]);
    const [topUsersQuery, providerQuery, featureQuery] = await Promise.all([
      db.execute(sql`
        SELECT u.name, u.email, SUM(a.count) as total, SUM(a.input_tokens) as input_tokens, SUM(a.output_tokens) as output_tokens
        FROM ai_summary_usage a
        JOIN "user" u ON u.id = a.user_id
        GROUP BY u.id, u.name, u.email
        ORDER BY total DESC
        LIMIT 10
      `),
      db.execute(sql`
        SELECT model as provider, SUM(count) as calls, SUM(input_tokens) as input_tokens, SUM(output_tokens) as output_tokens
        FROM ai_summary_usage
        GROUP BY model
        ORDER BY calls DESC
      `),
      db.execute(sql`
        SELECT feature, SUM(count) as calls, SUM(input_tokens) as input_tokens, SUM(output_tokens) as output_tokens
        FROM ai_summary_usage
        GROUP BY feature
        ORDER BY calls DESC
      `),
    ]);
    aiData = {
      cachedSummaries: cachedRes[0]?.count ?? 0,
      cachedCrossAnalyses: cachedCrossRes[0]?.count ?? 0,
      totalApiCalls: totalCallsRes[0]?.total ?? 0,
      todayCalls: todayCallsRes[0]?.total ?? 0,
      totalInputTokens: tokensRes[0]?.totalInput ?? 0,
      totalOutputTokens: tokensRes[0]?.totalOutput ?? 0,
      providerBreakdown: (providerQuery.rows as Array<{ provider: string; calls: number; input_tokens: number; output_tokens: number }>).map(r => ({
        provider: r.provider,
        calls: Number(r.calls),
        inputTokens: Number(r.input_tokens),
        outputTokens: Number(r.output_tokens),
      })),
      featureBreakdown: (featureQuery.rows as Array<{ feature: string; calls: number; input_tokens: number; output_tokens: number }>).map(r => ({
        feature: r.feature,
        calls: Number(r.calls),
        inputTokens: Number(r.input_tokens),
        outputTokens: Number(r.output_tokens),
      })),
      topUsers: (topUsersQuery.rows as Array<{ name: string; email: string; total: number; input_tokens: number; output_tokens: number }>).map(r => ({
        name: r.name,
        email: r.email,
        total: Number(r.total),
        inputTokens: Number(r.input_tokens),
        outputTokens: Number(r.output_tokens),
      })),
    };
  } else if (tab === "search") {
    const searchesQuery = await db.execute(sql`
      SELECT 
        metadata->>'query' as query,
        COUNT(*) as searches
      FROM events
      WHERE event_type = 'search' AND metadata->>'query' IS NOT NULL AND (path IS NULL OR path NOT LIKE '/admin%')
      GROUP BY metadata->>'query'
      ORDER BY searches DESC
    `);
    searchesData = searchesQuery.rows as unknown as SearchRow[];
  }

  return (
    <AdminDashboard
      tab={tab}
      activeCount={activeCount}
      overview={overviewData}
      pagesData={pagesData}
      clicksData={clicksData}
      searchesData={searchesData}
      usersData={usersData}
      libraryData={libraryData}
      aiData={aiData}
    />
  );
}
