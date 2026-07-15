import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import {
  getCollectionWithPapers,
  updateCollection,
  deleteCollection,
} from "@/services/collection";


type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteCtx) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const col = await getCollectionWithPapers(user.id, id);
  if (!col) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(col);
}

export async function PATCH(req: NextRequest, { params }: RouteCtx) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { name, description, color, reviewQuestion, reviewMode } = await req.json();

  const patch: { name?: string; description?: string; color?: string; reviewQuestion?: string; reviewMode?: boolean } = {};
  if (typeof name === "string") patch.name = name;
  if (typeof description === "string") patch.description = description;
  if (typeof color === "string") patch.color = color;
  if (typeof reviewQuestion === "string") patch.reviewQuestion = reviewQuestion.slice(0, 1000);
  if (typeof reviewMode === "boolean") patch.reviewMode = reviewMode;

  const row = await updateCollection(user.id, id, patch);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function DELETE(_req: NextRequest, { params }: RouteCtx) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const deleted = await deleteCollection(user.id, id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
