import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import {
  getCollectionWithPapers,
  updateCollection,
  deleteCollection,
} from "@/services/collection";
import { collectionPatchSchema, idSchema } from "@/lib/validation";
import { enforceLimits, MINUTE } from "@/lib/rate-limit";

const writeLimit = (userId: string) =>
  enforceLimits([
    { key: `col_write_${userId}`, limit: 60, windowMs: MINUTE, message: "Too many changes. Slow down." },
  ]);

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteCtx) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const col = await getCollectionWithPapers(user.id, parsedId.data);
  if (!col) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(col);
}

export async function PATCH(req: NextRequest, { params }: RouteCtx) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = await writeLimit(user.id);
  if (limited) return limited;

  const { id } = await params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const parsed = collectionPatchSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid collection." },
      { status: 400 },
    );

  const row = await updateCollection(user.id, parsedId.data, parsed.data);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function DELETE(_req: NextRequest, { params }: RouteCtx) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = await writeLimit(user.id);
  if (limited) return limited;

  const { id } = await params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const deleted = await deleteCollection(user.id, parsedId.data);
  if (!deleted)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
