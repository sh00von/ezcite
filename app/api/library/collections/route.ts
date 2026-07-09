import { auth } from "@/lib/better-auth";
import { db } from "@/lib/db";
import { collections } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db
    .select()
    .from(collections)
    .where(eq(collections.userId, user.id));

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { id, name, description = "", color = "#6366f1", createdAt, updatedAt } = body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "Collection name is required." }, { status: 400 });
  }
  if (name.length > 100) {
    return NextResponse.json({ error: "Collection name must be 100 characters or fewer." }, { status: 400 });
  }
  if (typeof description === "string" && description.length > 500) {
    return NextResponse.json({ error: "Description must be 500 characters or fewer." }, { status: 400 });
  }

  const [row] = await db
    .insert(collections)
    .values({
      id: id ?? crypto.randomUUID(),
      userId: user.id,
      name,
      description,
      color,
      createdAt: createdAt ? new Date(createdAt) : new Date(),
      updatedAt: updatedAt ? new Date(updatedAt) : new Date(),
    })
    .returning();

  return NextResponse.json(row, { status: 201 });
}
