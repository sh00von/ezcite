import { db } from "@/lib/db";
import { drafts } from "@/lib/db/schema";
import type { CitationStyle, DraftTheme } from "@/lib/types";
import { and, eq } from "drizzle-orm";
import { ownsCollection } from "./collection";

export async function getDraft(userId: string, collectionId: string) {
  const [row] = await db
    .select()
    .from(drafts)
    .where(and(eq(drafts.collectionId, collectionId), eq(drafts.userId, userId)));
  return row ?? null;
}

export async function upsertDraft(
  userId: string,
  collectionId: string,
  data: { themes: DraftTheme[]; citationStyle: CitationStyle },
) {
  if (!(await ownsCollection(userId, collectionId))) return null;

  const [row] = await db
    .insert(drafts)
    .values({
      collectionId,
      userId,
      themes: data.themes,
      citationStyle: data.citationStyle,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: drafts.collectionId,
      set: {
        themes: data.themes,
        citationStyle: data.citationStyle,
        updatedAt: new Date(),
      },
    })
    .returning();
  return row;
}
