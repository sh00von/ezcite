import { z } from "zod";

export const idSchema = z.string().trim().min(1).max(200);
export const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const tagsSchema = z
  .array(z.string().trim().min(1).max(50))
  .max(30)
  .default([]);
export const notesSchema = z.string().max(20_000).default("");

const authorSchema = z.object({
  id: z.string().max(300),
  display_name: z.string().max(500),
  orcid: z.string().max(300).optional(),
});

export const workSchema = z.object({
  id: z.string().min(1).max(300),
  title: z.string().max(2_000),
  display_name: z.string().max(2_000),
  publication_year: z.number().int().min(0).max(3_000),
  publication_date: z.string().max(30),
  abstract_inverted_index: z
    .record(z.string(), z.array(z.number().int().nonnegative()))
    .optional(),
  authorships: z
    .array(
      z.object({
        author: authorSchema,
        institutions: z.array(z.object({ display_name: z.string().max(500) })),
      }),
    )
    .max(500),
  cited_by_count: z.number().int().nonnegative().max(100_000_000),
  concepts: z
    .array(
      z.object({
        id: z.string().max(300),
        display_name: z.string().max(500),
        level: z.number().int().min(0).max(20),
        score: z.number().min(0).max(1),
      }),
    )
    .max(100),
  primary_location: z
    .object({
      source: z
        .object({
          display_name: z.string().max(500),
          type: z.string().max(100),
        })
        .optional(),
      pdf_url: z.string().max(2_000).optional(),
      landing_page_url: z.string().max(2_000).optional(),
      is_oa: z.boolean(),
    })
    .optional(),
  open_access: z.object({
    is_oa: z.boolean(),
    oa_url: z.string().max(2_000).optional(),
  }),
  doi: z.string().max(500).optional(),
  referenced_works: z.array(z.string().max(300)).max(10_000),
  related_works: z.array(z.string().max(300)).max(10_000),
  type: z.string().max(100),
});

export const collectionCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().max(500).optional(),
  color: colorSchema.optional(),
});

export const collectionPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    color: colorSchema.optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one collection field is required.",
  );

export const paperCreateSchema = z.object({
  collectionId: idSchema,
  work: workSchema,
  notes: notesSchema.optional(),
  tags: tagsSchema.optional(),
  savedAt: z.string().datetime().optional(),
});

export const paperDeleteSchema = z.object({
  collectionId: idSchema,
  paperId: idSchema,
});
export const paperPatchSchema = z
  .object({
    collectionId: idSchema,
    paperId: idSchema,
    notes: z.string().max(20_000).optional(),
    tags: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
    readingStatus: z.enum(["unread", "reading", "done", "cited"]).optional(),
  })
  .refine(
    (value) =>
      value.notes !== undefined ||
      value.tags !== undefined ||
      value.readingStatus !== undefined,
    "At least one paper field is required.",
  );

export const shareSchema = z.object({ collectionId: idSchema });
export const shareTokenSchema = z.string().regex(/^[a-f0-9]{32}$/i);
export const tokenCreateSchema = z.object({
  label: z.string().trim().min(1).max(100).optional(),
});
export const tokenDeleteSchema = z.object({ id: idSchema });

export const summaryInputSchema = z.object({
  paperId: idSchema,
  title: z.string().max(500).default(""),
  abstract: z.string().min(1).max(5_000),
  authors: z.string().max(500).default(""),
  year: z.coerce.number().int().min(0).max(3_000).default(0),
});

export const autoTagSchema = z.object({
  collectionId: idSchema,
  paperIds: z.array(idSchema).min(1).max(50),
});

export const migrationSchema = z
  .object({
    collections: z
      .array(
        z.object({
          name: z.string().max(100).default("Imported"),
          description: z.string().max(500).default(""),
          color: colorSchema.default("#6366f1"),
          createdAt: z.string().datetime().optional(),
          updatedAt: z.string().datetime().optional(),
          papers: z
            .array(
              z.object({
                id: idSchema,
                work: workSchema,
                notes: notesSchema,
                tags: tagsSchema,
                savedAt: z.string().datetime().optional(),
              }),
            )
            .max(2_000)
            .default([]),
        }),
      )
      .max(50),
  })
  .superRefine((value, ctx) => {
    const total = value.collections.reduce(
      (count, collection) => count + collection.papers.length,
      0,
    );
    if (total > 2_000)
      ctx.addIssue({
        code: "custom",
        message: "Too many papers. Maximum 2000 per import.",
      });
  });
