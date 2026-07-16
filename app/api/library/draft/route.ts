import { getUser } from "@/lib/auth/get-user";
import { NextRequest, NextResponse } from "next/server";
import { getDraft, upsertDraft } from "@/services/draft";
import { z } from "zod";

const draftSchema = z.object({
  collectionId: z.string().min(1, "collectionId is required"),
  citationStyle: z.enum(["apa", "mla", "chicago", "harvard", "ieee", "bibtex"]),
  themes: z.array(
    z.object({
      id: z.string(),
      name: z.string().max(200),
      paperIds: z.array(z.string()),
      text: z.string().max(50000),
    }),
  ),
});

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

  const parsed = draftSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const { collectionId, themes, citationStyle } = parsed.data;

  const row = await upsertDraft(user.id, collectionId, { themes, citationStyle });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}
