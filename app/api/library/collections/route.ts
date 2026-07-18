import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import { getUserCollections, getUserCollectionsWithPapers, createCollection } from "@/services/collection";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;


export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (req.nextUrl.searchParams.get("include") === "papers") {
    return NextResponse.json(await getUserCollectionsWithPapers(user.id));
  }
  return NextResponse.json(await getUserCollections(user.id));
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { id, name, description, color, createdAt, updatedAt } = body;

  if (!name || typeof name !== "string" || name.trim().length === 0)
    return NextResponse.json({ error: "Collection name is required." }, { status: 400 });
  if (name.length > 100)
    return NextResponse.json({ error: "Collection name must be 100 characters or fewer." }, { status: 400 });
  if (typeof description === "string" && description.length > 500)
    return NextResponse.json({ error: "Description must be 500 characters or fewer." }, { status: 400 });
  if (color !== undefined && (typeof color !== "string" || !HEX_COLOR.test(color)))
    return NextResponse.json({ error: "Collection color must be a six-digit hex color." }, { status: 400 });

  const row = await createCollection(user.id, { id, name, description, color, createdAt, updatedAt });
  return NextResponse.json(row, { status: 201 });
}
