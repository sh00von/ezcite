import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth/get-user";
import { db } from "@/lib/db";
import { apiTokens } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { createHash, randomBytes } from "crypto";

function hashToken(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

// GET — list tokens for the signed-in user (id + label + createdAt + lastUsedAt, never raw token)
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tokens = await db
    .select({ id: apiTokens.id, label: apiTokens.label, createdAt: apiTokens.createdAt, lastUsedAt: apiTokens.lastUsedAt })
    .from(apiTokens)
    .where(eq(apiTokens.userId, user.id));

  return NextResponse.json(tokens);
}

// POST — generate a new token, return the raw value once
export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { label } = await req.json().catch(() => ({}));
  if (label !== undefined && (typeof label !== "string" || label.trim().length > 100)) {
    return NextResponse.json({ error: "Token label must be 100 characters or fewer." }, { status: 400 });
  }

  // Only allow one active token per user — revoke existing first
  await db.delete(apiTokens).where(eq(apiTokens.userId, user.id));

  const raw = `ezc_${randomBytes(32).toString("hex")}`;
  const id = raw.slice(4, 12); // first 8 chars after prefix as display id
  const hashed = hashToken(raw);

  await db.insert(apiTokens).values({
    id,
    token: hashed,
    userId: user.id,
    label: label?.trim() || "Google Docs Add-on",
  });

  return NextResponse.json({ id, raw }, { status: 201 });
}

// DELETE — revoke token by id
export async function DELETE(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await req.json();
  await db.delete(apiTokens).where(and(eq(apiTokens.id, id), eq(apiTokens.userId, user.id)));

  return new NextResponse(null, { status: 204 });
}
