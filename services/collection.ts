import { db } from "@/lib/db";
import { collections, savedPapers } from "@/lib/db/schema";
import type { EvidenceFields, ReadingStatus, ScreeningStatus, Work } from "@/lib/types";
import { and, eq } from "drizzle-orm";

export async function getUserCollections(userId: string) {
  return db.select().from(collections).where(eq(collections.userId, userId));
}

export async function getCollectionWithPapers(userId: string, collectionId: string) {
  const [col] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));

  if (!col) return null;

  const papers = await db
    .select()
    .from(savedPapers)
    .where(and(eq(savedPapers.collectionId, collectionId), eq(savedPapers.userId, userId)));

  return { ...col, papers };
}

export async function createCollection(
  userId: string,
  data: {
    id?: string;
    name: string;
    description?: string;
    color?: string;
    createdAt?: string;
    updatedAt?: string;
    reviewQuestion?: string;
    reviewMode?: boolean;
  },
) {
  const [row] = await db
    .insert(collections)
    .values({
      id: data.id ?? crypto.randomUUID(),
      userId,
      name: data.name,
      description: data.description ?? "",
      color: data.color ?? "#6366f1",
      createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
      updatedAt: data.updatedAt ? new Date(data.updatedAt) : new Date(),
      reviewQuestion: data.reviewQuestion ?? "",
      reviewMode: data.reviewMode ?? false,
    })
    .returning();
  return row;
}

export async function updateCollection(
  userId: string,
  collectionId: string,
  patch: { name?: string; description?: string; color?: string; reviewQuestion?: string; reviewMode?: boolean },
) {
  const [row] = await db
    .update(collections)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
    .returning();
  return row ?? null;
}

export async function deleteCollection(userId: string, collectionId: string) {
  const [owned] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));

  if (!owned) return false;

  await db.delete(savedPapers).where(eq(savedPapers.collectionId, collectionId));
  await db.delete(collections).where(eq(collections.id, collectionId));
  return true;
}

export async function ownsCollection(userId: string, collectionId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)));
  return !!row;
}

export async function addPaperToCollection(
  userId: string,
  collectionId: string,
  work: Work,
  opts: { notes?: string; tags?: string[]; savedAt?: string } = {},
) {
  if (!(await ownsCollection(userId, collectionId))) return null;

  const shortId = work.id.replace("https://openalex.org/", "");
  const rowId = `${collectionId}:${shortId}`;

  const [existing] = await db
    .select()
    .from(savedPapers)
    .where(and(eq(savedPapers.id, rowId), eq(savedPapers.userId, userId)));

  if (existing) return existing;

  const [row] = await db
    .insert(savedPapers)
    .values({
      id: rowId,
      collectionId,
      userId,
      work,
      notes: opts.notes ?? "",
      tags: opts.tags ?? [],
      screeningStatus: "to_review",
      exclusionReason: "",
      screeningNote: "",
      evidence: {},
      readingStatus: "unread",
      savedAt: opts.savedAt ? new Date(opts.savedAt) : new Date(),
    })
    .returning();

  return row;
}

export async function removePaperFromCollection(userId: string, collectionId: string, paperId: string) {
  const rowId = `${collectionId}:${paperId}`;
  await db.delete(savedPapers).where(and(eq(savedPapers.id, rowId), eq(savedPapers.userId, userId)));
}

export async function updatePaperMetadata(
  userId: string,
  collectionId: string,
  paperId: string,
  patch: {
    notes?: string;
    tags?: string[];
    screeningStatus?: ScreeningStatus;
    exclusionReason?: string;
    screeningNote?: string;
    screenedAt?: Date | null;
    evidence?: Partial<EvidenceFields>;
    readingStatus?: ReadingStatus;
  },
) {
  const rowId = `${collectionId}:${paperId}`;
  const [row] = await db
    .update(savedPapers)
    .set(patch)
    .where(and(eq(savedPapers.id, rowId), eq(savedPapers.userId, userId)))
    .returning();
  return row ?? null;
}
