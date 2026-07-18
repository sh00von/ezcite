import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import {
  getCollectionWithPapers,
  updateCollection,
  deleteCollection,
} from "@/services/collection";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;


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
  const { name, description, color } = await req.json();

  const patch: { name?: string; description?: string; color?: string } = {};
  if (typeof name === "string") {
    if (!name.trim() || name.length > 100)
      return NextResponse.json({ error: "Collection name must be 1-100 characters." }, { status: 400 });
    patch.name = name.trim();
  }
  if (typeof description === "string") {
    if (description.length > 500)
      return NextResponse.json({ error: "Description must be 500 characters or fewer." }, { status: 400 });
    patch.description = description;
  }
  if (typeof color === "string") {
    if (!HEX_COLOR.test(color))
      return NextResponse.json({ error: "Collection color must be a six-digit hex color." }, { status: 400 });
    patch.color = color;
  }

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
