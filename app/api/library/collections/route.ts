import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import {
  getUserCollections,
  getUserCollectionsWithPapers,
  createCollection,
} from "@/services/collection";
import { collectionCreateSchema } from "@/lib/validation";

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
