import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiTokens, savedPapers, collections } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createHash } from "crypto";

function hashToken(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

async function getUserFromToken(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return null;
  const raw = auth.slice(7).trim();
  if (!raw.startsWith("ezc_")) return null;

  const hashed = hashToken(raw);
  const [row] = await db
    .select({ userId: apiTokens.userId, id: apiTokens.id })
    .from(apiTokens)
    .where(eq(apiTokens.token, hashed))
    .limit(1);

  if (!row) return null;

  // Update lastUsedAt in background — fire and forget
  db.update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, row.id))
    .catch(() => {});

  return row.userId;
}

// GET /api/addon/library — returns all collections + papers for the token owner
export async function GET(req: NextRequest) {
  const userId = await getUserFromToken(req);
  if (!userId) return NextResponse.json({ error: "Invalid or missing API token" }, { status: 401 });

  const [cols, papers] = await Promise.all([
    db.select().from(collections).where(eq(collections.userId, userId)),
    db.select({
      id: savedPapers.id,
      collectionId: savedPapers.collectionId,
      work: savedPapers.work,
      notes: savedPapers.notes,
      tags: savedPapers.tags,
      readingStatus: savedPapers.readingStatus,
      savedAt: savedPapers.savedAt,
    }).from(savedPapers).where(eq(savedPapers.userId, userId)),
  ]);

  const byCollection = new Map<string, typeof papers>();
  for (const p of papers) {
    const list = byCollection.get(p.collectionId);
    if (list) list.push(p);
    else byCollection.set(p.collectionId, [p]);
  }

  const result = cols.map((col) => ({
    id: col.id,
    name: col.name,
    color: col.color,
    papers: byCollection.get(col.id) ?? [],
  }));

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
