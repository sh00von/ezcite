import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import { aiGenerate, reserveDailyQuota, trackAIUsage } from "@/lib/ai/index";
import { enforceLimits, getClientIp, HOUR, MINUTE } from "@/lib/rate-limit";
import { getCollectionWithPapers } from "@/services/collection";
import type { Work } from "@/lib/types";
import { autoTagSchema } from "@/lib/validation";

const MAX_CONCEPTS = 10;
/** Auto-tag batches (up to 50 papers each) per user per day. */
const DAILY_LIMIT = 20;

interface PaperInput {
  id: string;
  title: string;
  concepts: string[];
}

function buildBatchPrompt(papers: PaperInput[]): string {
  const items = papers
    .map((p) => {
      const hint =
        p.concepts.length > 0 ? ` Concepts: ${p.concepts.join(", ")}.` : "";
      return `- id: "${p.id}", title: "${p.title}".${hint}`;
    })
    .join("\n");

  return `Tag each academic paper below with up to 5 short lowercase tags (1-3 words each).
Return ONLY a JSON object mapping each id to its tags array, no markdown.
Example: {"W123": ["nlp", "transformers"], "W456": ["computer vision"]}

Papers:
${items}`;
}

function stripFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function extractConcepts(work: Work): string[] {
  return (work.concepts ?? [])
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, MAX_CONCEPTS)
    .map((c) => c.display_name)
    .filter(Boolean);
}

// POST /api/library/auto-tag
// Body: { collectionId: string, paperIds: string[] }
// Returns: { results: { paperId: string, tags: string[] }[] }
export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = autoTagSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid auto-tag request." },
      { status: 400 },
    );
  const { collectionId, paperIds } = parsed.data;

  // Every call spends AI credits: cap bursts, per-network volume and daily use.
  const limited = await enforceLimits([
    { key: `autotag_burst_${user.id}`, limit: 3, windowMs: MINUTE, message: "Slow down — try auto-tagging again in a minute." },
    { key: `autotag_ip_${getClientIp(req)}`, limit: 30, windowMs: HOUR, message: "Too many requests from your network. Try again later." },
  ]);
  if (limited) return limited;

  const collection = await getCollectionWithPapers(user.id, collectionId);
  if (!collection)
    return NextResponse.json(
      { error: "Collection not found." },
      { status: 404 },
    );

  const paperMap = new Map(
    collection.papers.map((p) => [
      p.id.includes(":") ? p.id.split(":")[1] : p.id,
      p,
    ]),
  );

  const inputs: PaperInput[] = paperIds.flatMap((paperId) => {
    const paper = paperMap.get(paperId);
    if (!paper) return [];
    const work = paper.work as Work;
    const title = work.display_name || work.title || "";
    const concepts = extractConcepts(work);
    if (!title && concepts.length === 0) return [];
    return [{ id: paperId, title, concepts }];
  });

  if (inputs.length === 0)
    return NextResponse.json({
      results: paperIds.map((id) => ({ paperId: id, tags: [] })),
    });

  if (!(await reserveDailyQuota(user.id, "auto-tag", DAILY_LIMIT)))
    return NextResponse.json(
      { error: `Daily auto-tag limit (${DAILY_LIMIT}) reached. Try again tomorrow.` },
      { status: 429 },
    );

  const prompt = buildBatchPrompt(inputs);

  let tagMap: Record<string, string[]> = {};
  try {
    const result = await aiGenerate(prompt, {
      temperature: 0.2,
      responseFormat: "json",
    });
    const cleaned = stripFences(result.text);
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;

    for (const [id, raw] of Object.entries(parsed)) {
      if (Array.isArray(raw)) {
        tagMap[id] = raw
          .filter((t): t is string => typeof t === "string")
          .map((t) => t.toLowerCase().trim())
          .filter((t) => t.length > 0 && t.length <= 40)
          .slice(0, 5);
      }
    }

    trackAIUsage(
      user.id,
      result.model,
      result.inputTokens,
      result.outputTokens,
      "auto-tag",
    ).catch(console.error);
  } catch {
    // return empty tags on AI failure
  }

  const results = paperIds.map((paperId) => ({
    paperId,
    tags: tagMap[paperId] ?? [],
  }));
  return NextResponse.json({ results });
}
