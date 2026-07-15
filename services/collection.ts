import { db } from "@/lib/db";
import { collections, savedPapers } from "@/lib/db/schema";
import type { ReadingStatus, Work } from "@/lib/types";
import { and, eq } from "drizzle-orm";

export async function getUserCollections(userId: string) {
  return db.select().from(collections).where(eq(collections.userId, userId));
}

/** All collections + all papers for a user in exactly 2 queries (no N+1). */
export async function getUserCollectionsWithPapers(userId: string) {
  const [cols, papers] = await Promise.all([
    db.select().from(collections).where(eq(collections.userId, userId)),
    db.select().from(savedPapers).where(eq(savedPapers.userId, userId)),
  ]);

  const byCollection = new Map<string, typeof papers>();
  for (const p of papers) {
    const list = byCollection.get(p.collectionId);
    if (list) list.push(p);
    else byCollection.set(p.collectionId, [p]);
  }

  return cols.map((col) => ({
    ...col,
    papers: byCollection.get(col.id) ?? [],
  }));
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
    })
    .returning();
  return row;
}

export async function updateCollection(
  userId: string,
  collectionId: string,
  patch: { name?: string; description?: string; color?: string },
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
