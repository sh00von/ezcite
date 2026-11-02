import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import {
  addPaperToCollection,
  removePaperFromCollection,
  updatePaperMetadata,
} from "@/services/collection";
import type { Work } from "@/lib/types";
import {
  paperCreateSchema,
  paperDeleteSchema,
  paperPatchSchema,
} from "@/lib/validation";
import { enforceLimits, HOUR, MINUTE } from "@/lib/rate-limit";
import { MAX_PAPERS_PER_USER, remainingQuota } from "@/services/collection";

// Generous for real use (bulk-adding from search, editing notes) but stops
// scripted floods.
const writeLimit = (userId: string) =>
  enforceLimits([
    { key: `paper_write_m_${userId}`, limit: 120, windowMs: MINUTE, message: "Too many changes. Slow down." },
    { key: `paper_write_h_${userId}`, limit: 2_000, windowMs: HOUR, message: "Too many changes this hour." },
  ]);

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await writeLimit(user.id);
  if (limited) return limited;

  const parsed = paperCreateSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid paper." },
      { status: 400 },
    );
  const { collectionId, work, notes, tags, savedAt } = parsed.data;
  if ((await remainingQuota(user.id)).papers < 1)
    return NextResponse.json(
      { error: `Library limit reached (${MAX_PAPERS_PER_USER} papers).` },
      { status: 403 },
    );
  const row = await addPaperToCollection(user.id, collectionId, work as Work, {
    notes,
    tags,
    savedAt,
  });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await writeLimit(user.id);
  if (limited) return limited;

  const parsed = paperDeleteSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid paper." },
      { status: 400 },
    );
  const { collectionId, paperId } = parsed.data;
  await removePaperFromCollection(user.id, collectionId, paperId);
  return new NextResponse(null, { status: 204 });
}

export async function PATCH(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limited = await writeLimit(user.id);
  if (limited) return limited;

  const parsed = paperPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid paper." },
      { status: 400 },
    );
  const { collectionId, paperId, ...patch } = parsed.data;

  const row = await updatePaperMetadata(user.id, collectionId, paperId, patch);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}
