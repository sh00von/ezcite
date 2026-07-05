"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChartBar,
  TreeStructure,
  Trash,
  NotePencil,
  Tag,
  X,
  Plus,
  BookmarkSimple,
  ArrowSquareOut,
  Quotes,
} from "@phosphor-icons/react";
import {
  getCollection,
  removePaperFromCollection,
  updatePaperNotes,
  updatePaperTags,
} from "@/lib/storage";
import type { Collection, SavedPaper } from "@/lib/types";
import { openAlexIdToShort } from "@/lib/openalex";

type View = "papers" | "timeline" | "topics";

export default function CollectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [collection, setCollection] = useState<Collection | null>(null);
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<View>("papers");
  const [selectedPaper, setSelectedPaper] = useState<SavedPaper | null>(null);
  const [noteText, setNoteText] = useState("");
  const [newTag, setNewTag] = useState("");

  function refresh() {
    const col = getCollection(id);
    setCollection(col ?? null);
  }

  useEffect(() => {
    setMounted(true);
    refresh();
  }, [id]);

  if (!mounted) return null;
  if (!collection) return <div className="p-8 text-sm text-muted-foreground">Collection not found.</div>;

  function openNote(paper: SavedPaper) {
    setSelectedPaper(paper);
    setNoteText(paper.notes);
  }

  function saveNote() {
    if (!selectedPaper) return;
    updatePaperNotes(id, selectedPaper.id, noteText);
    setSelectedPaper(null);
    refresh();
  }

  function addTag(paper: SavedPaper) {
    if (!newTag.trim()) return;
    const tags = [...new Set([...paper.tags, newTag.trim()])];
    updatePaperTags(id, paper.id, tags);
    setNewTag("");
    refresh();
  }

  function removeTag(paper: SavedPaper, tag: string) {
    const tags = paper.tags.filter((t) => t !== tag);
    updatePaperTags(id, paper.id, tags);
    refresh();
  }

  function removePaper(paperId: string) {
    if (!confirm("Remove this paper from the collection?")) return;
    removePaperFromCollection(id, paperId);
    refresh();
  }

  const papers = collection.papers;

  return (
    <div className="p-8">
      <Link href="/library" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-5">
        <ArrowLeft className="size-3.5" /> Back to Library
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="size-3 rounded-full" style={{ backgroundColor: collection.color }} />
            <h1 className="text-xl font-bold text-foreground">{collection.name}</h1>
          </div>
          {collection.description && (
            <p className="text-sm text-muted-foreground">{collection.description}</p>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            {papers.length} paper{papers.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* View tabs */}
      <div className="flex gap-1 mb-6 border-b border-border">
        {([
          { id: "papers", icon: BookmarkSimple, label: "Papers" },
          { id: "timeline", icon: ChartBar, label: "Timeline" },
          { id: "topics", icon: TreeStructure, label: "Topics" },
        ] as const).map(({ id: vid, icon: Icon, label }) => (
          <button
            key={vid}
            type="button"
            onClick={() => setView(vid)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              view === vid
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      {papers.length === 0 && (
        <div className="py-12 text-center text-sm text-muted-foreground">
          No papers in this collection yet.{" "}
          <Link href="/search" className="text-primary hover:underline">Search for papers</Link>
        </div>
      )}

      {/* Papers view */}
      {view === "papers" && papers.length > 0 && (
        <div className="flex flex-col gap-3 max-w-3xl">
          {papers.map((sp) => {
            const work = sp.work;
            const shortId = openAlexIdToShort(work.id);
            const isOA = work.open_access?.is_oa;
            const externalUrl = work.open_access?.oa_url || work.primary_location?.landing_page_url || (work.doi ? `https://doi.org/${work.doi}` : null);
            const authors = work.authorships?.slice(0, 2).map((a) => a.author.display_name) ?? [];

            return (
              <div key={sp.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <Link
                    href={`/paper/${shortId}`}
                    className="flex-1 text-sm font-semibold text-foreground hover:text-primary line-clamp-2 transition-colors"
                  >
                    {work.display_name || work.title}
                  </Link>
                  <div className="flex shrink-0 items-center gap-1">
                    {externalUrl && (
                      <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="rounded p-1.5 text-muted-foreground hover:text-foreground">
                        <ArrowSquareOut className="size-4" />
                      </a>
                    )}
                    <button type="button" onClick={() => openNote(sp)} className="rounded p-1.5 text-muted-foreground hover:text-foreground" title="Notes">
                      <NotePencil className="size-4" />
                    </button>
                    <button type="button" onClick={() => removePaper(sp.id)} className="rounded p-1.5 text-muted-foreground hover:text-destructive" title="Remove">
                      <Trash className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mb-3">
                  {authors.length > 0 && <span>{authors.join(", ")}</span>}
                  {work.publication_year && <span>{work.publication_year}</span>}
                  <span className="flex items-center gap-1">
                    <Quotes className="size-3" />{work.cited_by_count?.toLocaleString() ?? 0}
                  </span>
                  {isOA && <span className="text-emerald-600 font-medium">OA</span>}
                </div>

                {sp.notes && (
                  <p className="text-xs text-muted-foreground italic bg-muted/50 rounded px-2 py-1.5 mb-3">
                    {sp.notes}
                  </p>
                )}

                {/* Tags */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {sp.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                      {tag}
                      <button type="button" onClick={() => removeTag(sp, tag)} className="hover:text-destructive">
                        <X className="size-2.5" />
                      </button>
                    </span>
                  ))}
                  <div className="flex items-center gap-1">
                    <input
                      placeholder="Add tag..."
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addTag(sp)}
                      className="w-20 rounded border border-input bg-transparent px-2 py-0.5 text-[11px] outline-none focus:border-primary"
                    />
                    <button type="button" onClick={() => addTag(sp)} className="text-muted-foreground hover:text-primary">
                      <Plus className="size-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Timeline view */}
      {view === "timeline" && papers.length > 0 && (
        <TimelineView papers={papers} />
      )}

      {/* Topic cluster view */}
      {view === "topics" && papers.length > 0 && (
        <TopicsView papers={papers} />
      )}

      {/* Notes modal */}
      {selectedPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <NotePencil className="size-4 text-primary" />
                Notes
              </h2>
              <button type="button" onClick={() => setSelectedPaper(null)} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mb-3 line-clamp-1">
              {selectedPaper.work.display_name || selectedPaper.work.title}
            </p>
            <textarea
              autoFocus
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={6}
              placeholder="Write your notes about this paper..."
              className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-primary resize-none"
            />
            <div className="flex gap-2 mt-3">
              <button type="button" onClick={saveNote} className="rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                Save
              </button>
              <button type="button" onClick={() => setSelectedPaper(null)} className="rounded-lg px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TimelineView({ papers }: { papers: SavedPaper[] }) {
  const byYear = papers
    .filter((p) => p.work.publication_year)
    .reduce<Record<number, SavedPaper[]>>((acc, p) => {
      const y = p.work.publication_year;
      if (!acc[y]) acc[y] = [];
      acc[y].push(p);
      return acc;
    }, {});

  const years = Object.keys(byYear)
    .map(Number)
    .sort((a, b) => a - b);

  const maxCount = Math.max(...years.map((y) => byYear[y].length), 1);
  const maxCitations = Math.max(
    ...papers.map((p) => p.work.cited_by_count ?? 0),
    1
  );

  return (
    <div className="max-w-3xl">
      <p className="text-xs text-muted-foreground mb-6">
        Papers distributed over time. Bar height = paper count, dot size = citation count.
      </p>
      <div className="flex items-end gap-4 border-b border-border pb-4 overflow-x-auto">
        {years.map((year) => {
          const yearPapers = byYear[year];
          const heightPct = (yearPapers.length / maxCount) * 120;
          return (
            <div key={year} className="flex flex-col items-center gap-2 shrink-0 group">
              <div className="flex flex-col items-center gap-1">
                {yearPapers.map((sp) => {
                  const size = Math.max(8, Math.round((sp.work.cited_by_count ?? 0) / maxCitations * 24));
                  return (
                    <Link
                      key={sp.id}
                      href={`/paper/${openAlexIdToShort(sp.work.id)}`}
                      title={sp.work.display_name || sp.work.title}
                      className="rounded-full bg-primary/70 hover:bg-primary transition-colors block"
                      style={{ width: size, height: size }}
                    />
                  );
                })}
              </div>
              <div
                className="w-8 rounded-t bg-primary/20 group-hover:bg-primary/30 transition-colors"
                style={{ height: heightPct }}
              />
              <span className="text-[10px] text-muted-foreground -rotate-45 origin-top-right">{year}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
        <span>◉ Dot size = citations</span>
        <span>▬ Bar height = papers per year</span>
      </div>
    </div>
  );
}

function TopicsView({ papers }: { papers: SavedPaper[] }) {
  const conceptCounts: Record<string, { count: number; citations: number }> = {};

  for (const sp of papers) {
    for (const c of sp.work.concepts ?? []) {
      if (c.level > 2) continue;
      if (!conceptCounts[c.display_name]) {
        conceptCounts[c.display_name] = { count: 0, citations: 0 };
      }
      conceptCounts[c.display_name].count += 1;
      conceptCounts[c.display_name].citations += sp.work.cited_by_count ?? 0;
    }
  }

  const sorted = Object.entries(conceptCounts)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 30);

  const maxCount = Math.max(...sorted.map(([, v]) => v.count), 1);

  const tagsByCount = papers
    .flatMap((p) => p.tags)
    .reduce<Record<string, number>>((acc, t) => {
      acc[t] = (acc[t] ?? 0) + 1;
      return acc;
    }, {});

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">
          OpenAlex Concepts
        </h3>
        <div className="flex flex-wrap gap-2">
          {sorted.map(([name, { count }]) => {
            const sizePct = count / maxCount;
            const fontSize = Math.round(10 + sizePct * 14);
            const opacity = 0.4 + sizePct * 0.6;
            return (
              <span
                key={name}
                className="rounded-full border border-border bg-muted/50 px-3 py-1 font-medium text-foreground cursor-default"
                style={{ fontSize, opacity }}
                title={`${count} paper${count !== 1 ? "s" : ""}`}
              >
                {name}
              </span>
            );
          })}
        </div>
      </div>

      {Object.keys(tagsByCount).length > 0 && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1.5">
            <Tag className="size-3.5" />
            Your Tags
          </h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(tagsByCount)
              .sort((a, b) => b[1] - a[1])
              .map(([tag, count]) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                >
                  {tag}
                  {count > 1 && (
                    <span className="rounded-full bg-primary/20 px-1.5 text-[10px]">{count}</span>
                  )}
                </span>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
