import { db } from "@/lib/db";
import { collections, savedPapers, sharedLinks } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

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
    .select()
    .from(savedPapers)
    .where(eq(savedPapers.collectionId, link.collectionId));

  return NextResponse.json({ ...col, papers }, {
    headers: { "X-Robots-Tag": "noindex" },
  });
}
