import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import {
  getUserCollections,
  getUserCollectionsWithPapers,
  createCollection,
} from "@/services/collection";
import { collectionCreateSchema } from "@/lib/validation";
import { enforceLimits, HOUR, MINUTE } from "@/lib/rate-limit";
import { MAX_COLLECTIONS_PER_USER, remainingQuota } from "@/services/collection";

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (req.nextUrl.searchParams.get("include") === "papers") {
    return NextResponse.json(await getUserCollectionsWithPapers(user.id));
  }
  return NextResponse.json(await getUserCollections(user.id));
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = await enforceLimits([
    { key: `col_create_m_${user.id}`, limit: 10, windowMs: MINUTE, message: "Slow down — too many new collections." },
    { key: `col_create_h_${user.id}`, limit: 60, windowMs: HOUR, message: "Too many new collections this hour." },
  ]);
  if (limited) return limited;
  if ((await remainingQuota(user.id)).collections < 1)
    return NextResponse.json(
      { error: `Collection limit reached (${MAX_COLLECTIONS_PER_USER}).` },
      { status: 403 },
    );

  const parsed = collectionCreateSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid collection." },
      { status: 400 },
    );
  const row = await createCollection(user.id, parsed.data);
  return NextResponse.json(row, { status: 201 });
}
