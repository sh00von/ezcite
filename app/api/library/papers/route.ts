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

  const { collectionId, paperId, notes, tags, screeningStatus, exclusionReason, screeningNote, evidence, readingStatus } = await req.json();
  const patch: Parameters<typeof updatePaperMetadata>[3] = {};
  if (notes !== undefined) patch.notes = notes;
  if (tags !== undefined) patch.tags = tags;
  if (screeningStatus !== undefined && ["to_review", "included", "maybe", "excluded"].includes(screeningStatus)) {
    patch.screeningStatus = screeningStatus;
    patch.screenedAt = new Date();
  }
  if (readingStatus !== undefined && ["unread", "reading", "done"].includes(readingStatus)) {
    patch.readingStatus = readingStatus;
  }
  if (exclusionReason !== undefined) patch.exclusionReason = typeof exclusionReason === "string" ? exclusionReason.slice(0, 500) : "";
  if (screeningNote !== undefined) patch.screeningNote = typeof screeningNote === "string" ? screeningNote.slice(0, 2000) : "";
  if (evidence !== undefined && evidence && typeof evidence === "object") {
    const relevance = evidence.relevance === null || evidence.relevance === undefined ? null : Number(evidence.relevance);
    if (relevance !== null && (!Number.isInteger(relevance) || relevance < 1 || relevance > 5)) {
      return NextResponse.json({ error: "Relevance must be between 1 and 5." }, { status: 400 });
    }
    patch.evidence = {
      researchQuestion: String(evidence.researchQuestion ?? "").slice(0, 2000),
      methodology: String(evidence.methodology ?? "").slice(0, 2000),
      sample: String(evidence.sample ?? "").slice(0, 2000),
      dataset: String(evidence.dataset ?? "").slice(0, 2000),
      mainFindings: String(evidence.mainFindings ?? "").slice(0, 3000),
      limitations: String(evidence.limitations ?? "").slice(0, 2000),
      keyQuote: String(evidence.keyQuote ?? "").slice(0, 2000),
      relevance,
      additionalNotes: String(evidence.additionalNotes ?? "").slice(0, 3000),
    };
  }

  const row = await updatePaperMetadata(user.id, collectionId, paperId, patch);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}
