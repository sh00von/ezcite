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
  if (store.collections.length > 50) {
    return NextResponse.json({ error: "Too many collections. Maximum 50 per import." }, { status: 400 });
  }
  const totalPapers = store.collections.reduce((n, c) => n + (c.papers?.length ?? 0), 0);
  if (totalPapers > 2000) {
    return NextResponse.json({ error: "Too many papers. Maximum 2000 per import." }, { status: 400 });
  }

  let collectionsImported = 0;
  let papersImported = 0;

  for (const col of store.collections.filter((c) => (c.papers?.length ?? 0) > 0)) {
    // Always generate a fresh server-side ID — never trust client-supplied IDs
    // on a bulk import path to prevent injecting papers into other users' collections.
    const newColId = crypto.randomUUID();

    await db.insert(collections).values({
      id: newColId,
      userId: user.id,
      name: typeof col.name === "string" ? col.name : "Imported",
      description: typeof col.description === "string" ? col.description : "",
      color: typeof col.color === "string" ? col.color : "#6366f1",
      createdAt: col.createdAt ? new Date(col.createdAt) : new Date(),
      updatedAt: col.updatedAt ? new Date(col.updatedAt) : new Date(),
    });

    collectionsImported++;

    for (const paper of col.papers ?? []) {
      const shortId = typeof paper.id === "string" ? paper.id : crypto.randomUUID();
      const rowId = `${newColId}:${shortId}`;
      await db
        .insert(savedPapers)
        .values({
          id: rowId,
          collectionId: newColId,
          userId: user.id,
          work: paper.work,
          notes: typeof paper.notes === "string" ? paper.notes : "",
          tags: Array.isArray(paper.tags) ? paper.tags : [],
          savedAt: paper.savedAt ? new Date(paper.savedAt) : new Date(),
        })
        .onConflictDoNothing();

      papersImported++;
    }
  }

  return NextResponse.json({ collectionsImported, papersImported });
}
