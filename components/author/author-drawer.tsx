"use client";

import { X, Users, Article, BookmarkSimple, MapPin } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { getAuthor, getAuthorTopWorks, type OpenAlexAuthor } from "@/lib/openalex-author";
import type { Work } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useList } from "@/components/list/list-context";
import { openAlexIdToShort } from "@/lib/openalex";

function AuthorDrawerContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const id = searchParams.get("author");

  const [author, setAuthor] = useState<OpenAlexAuthor | null>(null);
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);
  const { toggle, ids } = useList();

  useEffect(() => {
    if (!id) {
      setAuthor(null);
      setWorks([]);
      return;
    }

    setLoading(true);
    let mounted = true;

    Promise.all([
      getAuthor(id),
      getAuthorTopWorks(id, 15)
    ])
      .then(([a, w]) => {
        if (!mounted) return;
        setAuthor(a);
        setWorks(w);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  if (!id) return null;

  function close() {
    const params = new URLSearchParams(searchParams);
    params.delete("author");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[119] bg-black/20 animate-in fade-in duration-150"
        onClick={close}
      />
      <div className="fixed inset-y-0 right-0 z-[120] w-full max-w-xl bg-card shadow-2xl border-l border-border flex flex-col animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Users className="size-5 text-primary" weight="fill" />
            Author Profile
          </h2>
          <button
            onClick={close}
            className="rounded-full p-2 hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 flex flex-col gap-4 animate-pulse">
              <div className="h-8 w-3/4 bg-muted rounded-md" />
              <div className="h-4 w-1/2 bg-muted rounded-md" />
              <div className="mt-8 space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 w-full bg-muted rounded-md" />
                ))}
              </div>
            </div>
          ) : !author ? (
            <div className="p-8 text-center text-muted-foreground">
              Could not load author details.
            </div>
          ) : (
            <div className="p-6">
              <div className="mb-8">
                <h1 className="text-2xl font-black tracking-tight text-foreground mb-2">
                  {author.display_name}
                </h1>
                
                {author.last_known_institution && (
                  <div className="flex items-center gap-1.5 text-sm font-medium text-primary bg-primary/10 w-fit px-2.5 py-1 rounded-full mb-4">
                    <MapPin className="size-3.5" weight="fill" />
                    {author.last_known_institution.display_name}
                  </div>
                )}

                <div className="flex flex-wrap gap-4 mt-4">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Citations</span>
                    <span className="text-lg font-bold text-foreground">{(author.cited_by_count || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Works</span>
                    <span className="text-lg font-bold text-foreground">{(author.works_count || 0).toLocaleString()}</span>
                  </div>
                  {author.summary_stats?.h_index && (
                    <div className="flex flex-col">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">h-index</span>
                      <span className="text-lg font-bold text-foreground">{author.summary_stats.h_index}</span>
                    </div>
                  )}
                  {author.summary_stats?.i10_index && (
                    <div className="flex flex-col">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">i10-index</span>
                      <span className="text-lg font-bold text-foreground">{author.summary_stats.i10_index}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-[13px] font-bold text-foreground flex items-center gap-2 mb-2">
                  <Article className="size-4 text-muted-foreground" weight="fill" />
                  Top Cited Works
                </h3>
                
                <div className="divide-y divide-border border-y border-border">
                  {works.map((w) => {
                    const shortId = openAlexIdToShort(w.id);
                    const isSaved = ids.has(shortId);
                    const year = w.publication_year;
                    const citations = w.cited_by_count ?? 0;
                    
                    return (
                      <div key={w.id} className="py-4 flex gap-4 items-start group">
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`?v=${shortId}`}
                            onClick={() => {
                              // By using a regular Link, the URL will change to ?v=...
                              // We could close this drawer automatically, but Next.js will handle the query swap
                            }}
                            className="text-[15px] font-semibold text-foreground hover:text-primary transition-colors line-clamp-2"
                          >
                            {w.display_name || w.title}
                          </Link>
                          <div className="flex items-center gap-2 mt-1.5 text-[12px] text-muted-foreground">
                            {year && <span>{year}</span>}
                            <span>·</span>
                            <span>{citations.toLocaleString()} citations</span>
                          </div>
                        </div>
                        
                        <button
                          onClick={() => toggle(w)}
                          className={cn(
                            "shrink-0 p-2 rounded-md transition-colors",
                            isSaved
                              ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                              : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          )}
                          title={isSaved ? "Remove from library" : "Save paper"}
                        >
                          <BookmarkSimple className="size-4" weight={isSaved ? "fill" : "regular"} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function AuthorDrawer() {
  return (
    <Suspense fallback={null}>
      <AuthorDrawerContent />
    </Suspense>
  );
}
