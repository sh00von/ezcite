import { db } from "@/lib/db";
import { collections, savedPapers, sharedLinks } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { shareTokenSchema } from "@/lib/validation";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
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
    headers: { "X-Robots-Tag": "noindex" },
  });
}
