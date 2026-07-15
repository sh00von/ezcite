import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { collections, savedPapers } from "@/lib/db/schema";
import { aiGenerate, getDailyUsage, trackAIUsage } from "@/lib/ai/index";

export async function runGroundedSynthesis(userId: string, collectionId: string, paperIds?: string[]) {
  const [collection] = await db.select().from(collections).where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));
  if (!collection) return { error: "Not found", status: 404 } as const;
  const rows = await db.select().from(savedPapers).where(and(eq(savedPapers.collectionId, collectionId), eq(savedPapers.userId, userId)));
  const selected = rows.filter((row) => (!paperIds?.length || paperIds.includes(row.id.split(":").pop() ?? row.id)) && ["included", "maybe"].includes(row.screeningStatus));
  const usable = selected.filter((row) => row.evidence && typeof row.evidence === "object");
  if (usable.length < 2) return { error: "Add at least two included or maybe papers with evidence before generating a synthesis.", status: 400 } as const;
  const usage = await getDailyUsage(userId, "cross-analysis");
  if (usage.used >= 5) return { error: "Daily synthesis limit reached.", status: 429 } as const;
  const context = usable.map((row, index) => {
    const work = row.work as { display_name?: string; title?: string; authorships?: Array<{ author: { display_name: string } }>; publication_year?: number; abstract?: string; abstract_inverted_index?: Record<string, number[]> };
    const e = row.evidence as Record<string, unknown>;
    return `SOURCE ${index + 1} [${row.id.split(":").pop()}]\nTitle: ${work.display_name || work.title}\nYear: ${work.publication_year ?? "Unknown"}\nEvidence: ${JSON.stringify(e)}\n`;
  }).join("\n");
  const result = await aiGenerate(`You are a careful academic synthesis assistant. Use only the supplied sources. Write Markdown with these headings: Themes, Methodology comparison, Agreements and contradictions, Research gaps, and Sources used. Every substantive paragraph must end with source IDs in square brackets, for example [Sources: W123, W456]. Do not invent facts that are not present.\n\nResearch question: ${collection.reviewQuestion || "Not provided"}\n\n${context}`);
  await trackAIUsage(userId, result.provider, result.inputTokens, result.outputTokens, "cross-analysis");
  return { markdown: result.text, sources: usable.map((row) => row.id.split(":").pop()), status: 200 } as const;
}
