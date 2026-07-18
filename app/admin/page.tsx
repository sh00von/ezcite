import { sql } from "drizzle-orm";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
  aiSummaries,
  aiSummaryUsage,
  collections,
  crossAnalysisCache,
  savedPapers,
  sharedLinks,
  user,
} from "@/lib/db/schema";

export const metadata: Metadata = {
  title: "Admin Dashboard - EzyCite",
};

export const revalidate = 0;

interface SearchParams {
  tab?: string;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  const adminEmail = process.env.ADMIN_EMAIL;
  const isAdmin = !!session?.user?.email && session.user.email === adminEmail;

  if (!isAdmin) {
    redirect("/admin/login");
  }

  const { tab = "overview" } = await searchParams;

  let usersData:
    | {
        id: string;
        name: string;
        email: string;
        image: string | null;
        createdAt: string;
        collectionsCount: number;
        papersCount: number;
      }[]
    | undefined;

  let libraryData:
    | {
        totalUsers: number;
        totalCollections: number;
        totalPapers: number;
        totalSharedLinks: number;
        topCollectors: { name: string; email: string; papers: number }[];
      }
    | undefined;

  let aiData:
    | {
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
    | undefined;

  let overviewData:
    | {
        totalUsers: number;
        totalCollections: number;
        totalPapers: number;
        totalSharedLinks: number;
        aiTotalCalls: number;
        aiTodayCalls: number;
        aiTotalTokens: number;
        aiCacheRate: number;
        recentUsers: { name: string; email: string; createdAt: string }[];
      }
    | undefined;

  if (tab === "overview") {
    const today = new Date().toISOString().slice(0, 10);
    const [
      totalUsersRes,
      totalColRes,
      totalPapersRes,
      totalSharesRes,
      aiTotalRes,
      aiTodayRes,
      aiTokensRes,
      aiCachedRes,
      aiCrossRes,
      recentUsersRes,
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
      db.execute(sql`SELECT name, email, created_at FROM "user" ORDER BY created_at DESC LIMIT 5`),
    ]);

    const aiTotalCalls = aiTotalRes[0]?.total ?? 0;
    const aiTodayCalls = aiTodayRes[0]?.total ?? 0;
    const aiTotalTokens = aiTokensRes[0]?.total ?? 0;
    const totalCached = (aiCachedRes[0]?.count ?? 0) + (aiCrossRes[0]?.count ?? 0);
    const totalRequests = aiTotalCalls + totalCached;
    const aiCacheRate = totalRequests > 0 ? Math.round((totalCached / totalRequests) * 100) : 0;

    overviewData = {
      totalUsers: totalUsersRes[0]?.count ?? 0,
      totalCollections: totalColRes[0]?.count ?? 0,
      totalPapers: totalPapersRes[0]?.count ?? 0,
      totalSharedLinks: totalSharesRes[0]?.count ?? 0,
      aiTotalCalls,
      aiTodayCalls,
      aiTotalTokens,
      aiCacheRate,
      recentUsers: (
        recentUsersRes as unknown as Array<{ name: string; email: string; created_at: Date }>
      ).map((r) => ({
        name: r.name,
        email: r.email,
        createdAt: new Date(r.created_at).toISOString(),
      })),
    };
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
    usersData = (
      usersQuery as unknown as Array<{
        id: string;
        name: string;
        email: string;
        image: string | null;
        created_at: Date;
        collections_count: number;
        papers_count: number;
      }>
    ).map((r) => ({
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
      topCollectors: (
        topCollectorsQuery as unknown as Array<{ name: string; email: string; papers: number }>
      ).map((r) => ({ name: r.name, email: r.email, papers: Number(r.papers) })),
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
      providerBreakdown: (
        providerQuery as unknown as Array<{ provider: string; calls: number; input_tokens: number; output_tokens: number }>
      ).map((r) => ({
        provider: r.provider,
        calls: Number(r.calls),
        inputTokens: Number(r.input_tokens),
        outputTokens: Number(r.output_tokens),
      })),
      featureBreakdown: (
        featureQuery as unknown as Array<{ feature: string; calls: number; input_tokens: number; output_tokens: number }>
      ).map((r) => ({
        feature: r.feature,
        calls: Number(r.calls),
        inputTokens: Number(r.input_tokens),
        outputTokens: Number(r.output_tokens),
      })),
      topUsers: (
        topUsersQuery as unknown as Array<{ name: string; email: string; total: number; input_tokens: number; output_tokens: number }>
      ).map((r) => ({
        name: r.name,
        email: r.email,
        total: Number(r.total),
        inputTokens: Number(r.input_tokens),
        outputTokens: Number(r.output_tokens),
      })),
    };
  }

  return (
    <AdminDashboard
      tab={tab}
      overview={overviewData}
      usersData={usersData}
      libraryData={libraryData}
      aiData={aiData}
    />
  );
}
