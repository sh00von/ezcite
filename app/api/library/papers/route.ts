import { auth } from "@/lib/better-auth";
import { db } from "@/lib/db";
import { collections, savedPapers } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

async function assertOwnsCollection(userId: string, collectionId: string) {
  const [owned] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));
  return !!owned;
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { collectionId, work, notes = "", tags = [], savedAt } = body;

  if (!(await assertOwnsCollection(user.id, collectionId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const shortId = (work.id as string).replace("https://openalex.org/", "");
  const rowId = `${collectionId}:${shortId}`;

  const existing = await db
    .select()
    .from(savedPapers)
    .where(and(eq(savedPapers.id, rowId), eq(savedPapers.userId, user.id)));

  if (existing.length > 0) return NextResponse.json(existing[0]);

  const [row] = await db
    .insert(savedPapers)
    .values({
      id: rowId,
      collectionId,
      userId: user.id,
      work,
      notes,
      tags,
      savedAt: savedAt ? new Date(savedAt) : new Date(),
    })
    .returning();

  return NextResponse.json(row, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { collectionId, paperId } = await req.json();
  const rowId = `${collectionId}:${paperId}`;

  await db
    .delete(savedPapers)
    .where(and(eq(savedPapers.id, rowId), eq(savedPapers.userId, user.id)));

  return new NextResponse(null, { status: 204 });
}

export async function PATCH(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { collectionId, paperId, notes, tags } = await req.json();
  const rowId = `${collectionId}:${paperId}`;

  const patch: Record<string, unknown> = {};
  if (notes !== undefined) patch.notes = notes;
  if (tags !== undefined) patch.tags = tags;

  const [row] = await db
    .update(savedPapers)
    .set(patch)
    .where(and(eq(savedPapers.id, rowId), eq(savedPapers.userId, user.id)))
    .returning();

  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}
