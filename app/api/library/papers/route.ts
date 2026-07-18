import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import { addPaperToCollection, removePaperFromCollection, updatePaperMetadata } from "@/services/collection";
import type { Work } from "@/lib/types";


export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { collectionId, work, notes, tags, savedAt } = await req.json();
  const row = await addPaperToCollection(user.id, collectionId, work as Work, { notes, tags, savedAt });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { collectionId, paperId } = await req.json();
  await removePaperFromCollection(user.id, collectionId, paperId);
  return new NextResponse(null, { status: 204 });
}

export async function PATCH(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { collectionId, paperId, notes, tags, readingStatus } = await req.json();
  const patch: Parameters<typeof updatePaperMetadata>[3] = {};
  if (notes !== undefined) patch.notes = notes;
  if (tags !== undefined) patch.tags = tags;
  if (readingStatus !== undefined && ["unread", "reading", "done", "cited"].includes(readingStatus)) {
    patch.readingStatus = readingStatus;
  }

  const row = await updatePaperMetadata(user.id, collectionId, paperId, patch);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}
