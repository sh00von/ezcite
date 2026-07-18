"use client";

import {
  BookmarkSimple,
  FolderPlus,
  MagnifyingGlass,
  NotePencil,
  Plus,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useList } from "@/components/list/list-context";
import { useDialogs } from "@/components/ui/prompt";
import { cn } from "@/lib/utils";

export function CollectionSidebar() {
  const {
    collections,
    activeCollectionId,
    setActiveCollectionId,
    createFolder,
  } = useList();
  const { prompt } = useDialogs();

  async function createCollection() {
    const name = await prompt({
      title: "Create a research collection",
      description:
        "Use a name that describes the question or assignment you are working on.",
      placeholder: "e.g. Climate policy literature review",
      confirmLabel: "Create collection",
    });
    if (name) await createFolder(name, "#155e9d");
  }

  const recent = collections
    .flatMap((c) => c.papers.map((paper) => ({ collection: c, paper })))
    .sort((a, b) => new Date(b.paper.savedAt).getTime() - new Date(a.paper.savedAt).getTime())
    .slice(0, 3);

  const isEmpty = collections.length === 0;
  const activeCollection = collections.find((c) => c.id === activeCollectionId);

  return (
    <aside className="hidden lg:flex w-[250px] shrink-0 flex-col self-start rounded-xl border border-border bg-card/80 p-3 shadow-sm">
      {/* Find research CTA */}
      <Link
        href="/"
        className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <MagnifyingGlass className="size-4" weight="bold" />
        Find research
      </Link>

      {/* Active collection label */}
      {activeCollection && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-2">
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: activeCollection.color }}
          />
          <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-foreground">
            {activeCollection.name}
          </span>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {activeCollection.papers.length}
          </span>
        </div>
      )}

      {/* Collections header */}
      <div className="mt-4 flex items-center justify-between px-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Collections
        </p>
        <button
          type="button"
          onClick={createCollection}
          aria-label="Create collection"
          title="Create collection"
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
        >
          <Plus className="size-3.5" weight="bold" />
        </button>
      </div>

      {/* Collection list */}
      <div className="mt-2 space-y-0.5">
        {collections.map((collection) => {
          const active = collection.id === activeCollectionId;
          const progress = collection.progress?.percent ?? 0;
          return (
            <button
              key={collection.id}
              type="button"
              onClick={() => setActiveCollectionId(collection.id)}
              className={cn(
                "w-full rounded-lg px-2.5 py-2.5 text-left transition-colors",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: collection.color }}
                />
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                  {collection.name}
                </span>
                <span className="text-[11px] tabular-nums opacity-60">
                  {collection.papers.length}
                </span>
              </span>
              {collection.papers.length > 0 && (
                <span className="mt-2 block h-1 overflow-hidden rounded-full bg-foreground/10">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${progress}%` }}
                  />
                </span>
              )}
            </button>
          );
        })}

        {/* Empty collections state */}
        {isEmpty && (
          <button
            type="button"
            onClick={createCollection}
            className="flex w-full items-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-left text-xs text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
          >
            <FolderPlus className="size-4 shrink-0" />
            Create your first collection
          </button>
        )}
      </div>

      {/* Recently saved */}
      {recent.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground mb-2">
            Recently saved
          </p>
          <div className="space-y-0.5">
            {recent.map(({ collection, paper }) => (
              <button
                key={`${collection.id}-${paper.id}`}
                type="button"
                onClick={() => setActiveCollectionId(collection.id)}
                className="flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <NotePencil className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60" />
                <span className="line-clamp-2 text-[12px] leading-snug">
                  {paper.work.display_name || paper.work.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Onboarding tip — only when empty */}
      {isEmpty && (
        <div className="mt-4 border-t border-border pt-4">
          <div className="flex items-start gap-2.5">
            <BookmarkSimple className="size-3.5 shrink-0 text-muted-foreground/50 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Save papers from search, write notes, then synthesize with AI — all in one collection.
            </p>
          </div>
          <Link
            href="/papers-that-changed-the-world"
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            Browse landmark papers →
          </Link>
        </div>
      )}
    </aside>
  );
}
