import { getUser } from "@/lib/auth/get-user";
import { db } from "@/lib/db";
import { collections, savedPapers, sharedLinks } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { shareSchema } from "@/lib/validation";
import { enforceLimits, HOUR } from "@/lib/rate-limit";

const shareLimit = (userId: string) =>
  enforceLimits([
    { key: `share_${userId}`, limit: 30, windowMs: HOUR, message: "Too many share changes. Try again later." },
  ]);

// POST /api/library/share — create a share link for a collection
export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await shareLimit(user.id);
  if (limited) return limited;

  const parsed = shareSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid collection ID." },
      { status: 400 },
    );
  const { collectionId } = parsed.data;

  const [col] = await db
    .select()
    .from(collections)
    .where(
      and(eq(collections.id, collectionId), eq(collections.userId, user.id)),
    );

  if (!col)
    return NextResponse.json(
      { error: "Collection not found" },
      { status: 404 },
    );

  // Check if a share link already exists
  const existing = await db
    .select()
    .from(sharedLinks)
    .where(eq(sharedLinks.collectionId, collectionId));

  if (existing.length > 0) {
    return NextResponse.json({ token: existing[0].id });
  }

  const token = crypto.randomUUID().replace(/-/g, "");
  await db.insert(sharedLinks).values({
    id: token,
    collectionId,
    userId: user.id,
  });

  return NextResponse.json({ token }, { status: 201 });
}

// DELETE /api/library/share — revoke a share link
export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await shareLimit(user.id);
  if (limited) return limited;

  const parsed = shareSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid collection ID." },
      { status: 400 },
    );
  const { collectionId } = parsed.data;

  await db
    .delete(sharedLinks)
    .where(
      and(
        eq(sharedLinks.collectionId, collectionId),
        eq(sharedLinks.userId, user.id),
      ),
    );

  return new NextResponse(null, { status: 204 });
}
