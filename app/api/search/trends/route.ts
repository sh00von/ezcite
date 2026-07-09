import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/better-auth";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const PROXY = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const YEARS = Array.from({ length: 11 }, (_, i) => 2015 + i); // 2015-2025
const MAX_QUERY_LENGTH = 200;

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

async function oaGet(path: string, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${PROXY}/api/openalex/${path}?${qs}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`OpenAlex error ${res.status}`);
  return res.json();
}

export async function GET(req: NextRequest) {
  // Must be signed in
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Per-user rate limit: 10 trend lookups per hour
  const userLimit = await rateLimit(`trends_user_${session.user.id}`, 10, 60 * 60 * 1000);
  if (!userLimit.success) {
    return NextResponse.json(
      { error: "Too many trend requests. Try again in an hour." },
      { status: 429 },
    );
  }

  // IP rate limit: 20 requests per hour (covers shared/VPN IPs)
  const ip = getClientIp(req);
  const ipLimit = await rateLimit(`trends_ip_${ip}`, 20, 60 * 60 * 1000);
  if (!ipLimit.success) {
    return NextResponse.json(
      { error: "Too many requests from your network. Try again later." },
      { status: 429 },
    );
  }

  // Input validation
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ error: "q is required" }, { status: 400 });
  if (q.length > MAX_QUERY_LENGTH) {
    return NextResponse.json({ error: "Query too long." }, { status: 400 });
  }

  try {
    // Step 1: sample 100 papers to find top topics (replaces deprecated `concepts`)
    const sample = await oaGet("works", {
      search: q,
      select: "topics",
      per_page: "100",
      filter: "type:article",
    });

    const works: { topics?: { id: string; display_name: string; score: number }[] }[] =
      sample.results ?? [];

    // Tally topic frequency — use the topic directly (equivalent to concept level 2)
    const tally = new Map<string, { name: string; count: number }>();
    for (const work of works) {
      for (const t of work.topics ?? []) {
        const prev = tally.get(t.id);
        tally.set(t.id, { name: t.display_name, count: (prev?.count ?? 0) + 1 });
      }
    }

    const top5 = [...tally.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5);

    if (!top5.length) {
      return NextResponse.json({ concepts: [] });
    }

    // Step 2: group_by=publication_year per topic + totals for normalization
    // Normalize against papers matching the QUERY per year (not all OpenAlex)
    const [totalsByYear, ...conceptGroups] = await Promise.all([
      oaGet("works", {
        search: q,
        filter: `publication_year:>2014,publication_year:<2026,type:article`,
        group_by: "publication_year",
      }),
      ...top5.map(([id]) =>
        oaGet("works", {
          filter: `topics.id:${id},publication_year:>2014,publication_year:<2026,type:article`,
          group_by: "publication_year",
        }),
      ),
    ]);

    const totalMap = new Map<number, number>();
    for (const g of totalsByYear.group_by ?? []) {
      const yr = Number(g.key);
      if (yr >= 2015 && yr <= 2025) totalMap.set(yr, g.count);
    }

    const concepts: ConceptTrend[] = top5.map(([id, meta], i) => {
      const countMap = new Map<number, number>();
      for (const g of conceptGroups[i]?.group_by ?? []) {
        const yr = Number(g.key);
        if (yr >= 2015 && yr <= 2025) countMap.set(yr, g.count);
      }

      const data: ConceptTrendPoint[] = YEARS.map((year) => {
        const count = countMap.get(year) ?? 0;
        const total = totalMap.get(year) ?? 1;
        return {
          year,
          count,
          normalized: Math.round((count / total) * 10000) / 100,
        };
      });

      return { id, name: meta.name, data };
    });

    return NextResponse.json({ concepts });
  } catch {
    return NextResponse.json({ error: "Failed to fetch trend data." }, { status: 502 });
  }
}
