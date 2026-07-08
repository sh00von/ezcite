import { auth } from "@/lib/better-auth";
import { db } from "@/lib/db";
import { collections, savedPapers } from "@/lib/db/schema";
import type { LibraryStore } from "@/lib/types";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const store = (await req.json()) as LibraryStore;
  if (!Array.isArray(store.collections)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  let collectionsImported = 0;
  let papersImported = 0;

  for (const col of store.collections) {
    await db
      .insert(collections)
      .values({
        id: col.id,
        userId: user.id,
        name: col.name,
        description: col.description ?? "",
        color: col.color ?? "#6366f1",
        createdAt: col.createdAt ? new Date(col.createdAt) : new Date(),
        updatedAt: col.updatedAt ? new Date(col.updatedAt) : new Date(),
      })
      .onConflictDoNothing();

    collectionsImported++;

    for (const paper of col.papers ?? []) {
      const rowId = `${col.id}:${paper.id}`;
      await db
        .insert(savedPapers)
        .values({
          id: rowId,
          collectionId: col.id,
          userId: user.id,
          work: paper.work,
          notes: paper.notes ?? "",
          tags: paper.tags ?? [],
          savedAt: paper.savedAt ? new Date(paper.savedAt) : new Date(),
        })
        .onConflictDoNothing();

      papersImported++;
    }
  }

  return NextResponse.json({ collectionsImported, papersImported });
}
