"use server";

import { db } from "@/lib/db";
import { aiSummaryUsage } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export async function trackAIUsage(
  userId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  feature: string = "summary",
): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);

  const [existing] = await db
    .select()
    .from(aiSummaryUsage)
    .where(
      and(
        eq(aiSummaryUsage.userId, userId),
        eq(aiSummaryUsage.date, today),
        eq(aiSummaryUsage.model, model),
        eq(aiSummaryUsage.feature, feature),
      ),
    );

  if (existing) {
    await db
      .update(aiSummaryUsage)
      .set({
        count: existing.count + 1,
        inputTokens: existing.inputTokens + inputTokens,
        outputTokens: existing.outputTokens + outputTokens,
      })
      .where(eq(aiSummaryUsage.id, existing.id));
  } else {
    await db.insert(aiSummaryUsage).values({
      userId,
      date: today,
      model,
      feature,
      count: 1,
      inputTokens,
      outputTokens,
    });
  }
}

export async function getDailyUsage(
  userId: string,
  feature: string,
): Promise<{ used: number; inputTokens: number; outputTokens: number }> {
  const today = new Date().toISOString().slice(0, 10);

  const rows = await db
    .select()
    .from(aiSummaryUsage)
    .where(
      and(
        eq(aiSummaryUsage.userId, userId),
        eq(aiSummaryUsage.date, today),
        eq(aiSummaryUsage.feature, feature),
      ),
    );

  return {
    used: rows.reduce((acc, r) => acc + r.count, 0),
    inputTokens: rows.reduce((acc, r) => acc + r.inputTokens, 0),
    outputTokens: rows.reduce((acc, r) => acc + r.outputTokens, 0),
  };
}
