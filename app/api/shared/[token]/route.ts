import { db } from "@/lib/db";
import { collections, savedPapers, sharedLinks } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { shareTokenSchema } from "@/lib/validation";
import { enforceLimits, getClientIp, MINUTE } from "@/lib/rate-limit";

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  // Slows token guessing and bulk scraping of shared collections.
  const limited = await enforceLimits([
    { key: `shared_${getClientIp(req)}`, limit: 60, windowMs: MINUTE, message: "Too many requests." },
  ]);
  if (limited) return limited;

  const { token } = await params;
  if (!shareTokenSchema.safeParse(token).success)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [link] = await db
    .select()
    .from(sharedLinks)
    .where(eq(sharedLinks.id, token));

  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [col] = await db
    .select()
    .from(collections)
    .where(eq(collections.id, link.collectionId));

  if (!col) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const papers = await db
    .select({
      id: savedPapers.id,
      work: savedPapers.work,
      notes: savedPapers.notes,
      tags: savedPapers.tags,
      savedAt: savedPapers.savedAt,
      readingStatus: savedPapers.readingStatus,
    })
    .from(savedPapers)
    .where(eq(savedPapers.collectionId, link.collectionId));

  const { userId: _uid, ...publicCol } = col;
  return NextResponse.json({ ...publicCol, papers }, {
    headers: { "X-Robots-Tag": "noindex", "Cache-Control": "private, no-store" },
  });
}
