import { getUser } from "@/lib/auth/get-user";
import { db } from "@/lib/db";
import { collections, savedPapers } from "@/lib/db/schema";
import { NextRequest, NextResponse } from "next/server";
import { migrationSchema } from "@/lib/validation";
import { enforceLimits, HOUR } from "@/lib/rate-limit";
import { remainingQuota } from "@/services/collection";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = await enforceLimits([
    { key: `migrate_${user.id}`, limit: 5, windowMs: HOUR, message: "Too many imports. Try again later." },
  ]);
  if (limited) return limited;

  const parsed = migrationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
      { status: 400 },
    );
  const store = parsed.data;

  // Respect the per-account caps for the whole import up front.
  const quota = await remainingQuota(user.id);
  const incomingCols = store.collections.filter((c) => (c.papers?.length ?? 0) > 0);
  const incomingPapers = incomingCols.reduce((n, c) => n + (c.papers?.length ?? 0), 0);
  if (incomingCols.length > quota.collections || incomingPapers > quota.papers)
    return NextResponse.json(
      { error: "This import would exceed your library limits." },
      { status: 403 },
    );

  let collectionsImported = 0;
  let papersImported = 0;

  for (const col of store.collections.filter(
    (c) => (c.papers?.length ?? 0) > 0,
  )) {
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
      const shortId =
        typeof paper.id === "string" ? paper.id : crypto.randomUUID();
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
