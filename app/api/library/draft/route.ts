import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import { getDraft, upsertDraft } from "@/services/draft";
import type { CitationStyle, DraftTheme } from "@/lib/types";

const STYLES = new Set(["apa", "mla", "chicago", "harvard", "ieee", "bibtex"]);

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const collectionId = req.nextUrl.searchParams.get("collectionId");
  if (!collectionId) return NextResponse.json({ error: "collectionId is required" }, { status: 400 });

  const draft = await getDraft(user.id, collectionId);
  return NextResponse.json(draft ?? { collectionId, themes: [], citationStyle: "apa" });
}

export async function PUT(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { collectionId, themes, citationStyle } = body as {
    collectionId?: string;
    themes?: DraftTheme[];
    citationStyle?: CitationStyle;
  };

  if (!collectionId) return NextResponse.json({ error: "collectionId is required" }, { status: 400 });
  if (!Array.isArray(themes)) return NextResponse.json({ error: "themes must be an array" }, { status: 400 });
  if (!citationStyle || !STYLES.has(citationStyle))
    return NextResponse.json({ error: "Invalid citation style" }, { status: 400 });

  const row = await upsertDraft(user.id, collectionId, { themes, citationStyle });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}
