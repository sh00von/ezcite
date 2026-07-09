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

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { name, description, color } = await req.json();

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof name === "string") patch.name = name;
  if (typeof description === "string") patch.description = description;
  if (typeof color === "string") patch.color = color;

  const [row] = await db
    .update(collections)
    .set(patch)
    .where(and(eq(collections.id, id), eq(collections.userId, user.id)))
    .returning();

  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // Verify ownership before deleting anything
  const [owned] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, id), eq(collections.userId, user.id)));

  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.delete(savedPapers).where(eq(savedPapers.collectionId, id));
  await db.delete(collections).where(eq(collections.id, id));

  return new NextResponse(null, { status: 204 });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const [col] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, id), eq(collections.userId, user.id)));

  if (!col) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const papers = await db
    .select()
    .from(savedPapers)
    .where(and(eq(savedPapers.collectionId, id), eq(savedPapers.userId, user.id)));

  return NextResponse.json({ ...col, papers });
}
