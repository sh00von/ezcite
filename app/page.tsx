"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MagnifyingGlass,
  Books,
  FolderSimple,
  Plus,
  ArrowRight,
  BookBookmark,
} from "@phosphor-icons/react";
import { getCollections, createCollection } from "@/lib/storage";
import type { Collection } from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [query, setQuery] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCollections(getCollections());
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  function handleNewCollection() {
    const name = prompt("Collection name:");
    if (!name?.trim()) return;
    createCollection(name.trim());
    setCollections(getCollections());
  }

  const recent = collections.slice(-3).reverse();
  const totalPapers = collections.reduce((s, c) => s + c.papers.length, 0);

  if (!mounted) return null;

  const isEmpty = collections.length === 0;

  return (
    <div className="flex flex-col gap-8 p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {isEmpty ? "Welcome to EzCite" : "Dashboard"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isEmpty
            ? "Search 250M+ academic papers and build your literature review."
            : `${collections.length} collection${collections.length !== 1 ? "s" : ""} · ${totalPapers} paper${totalPapers !== 1 ? "s" : ""} saved`}
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-xl">
          <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search papers, topics, authors..."
            className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Search
        </button>
      </form>

      {!isEmpty && (
        <div className="grid grid-cols-3 gap-4 max-w-xl">
          {[
            { label: "Collections", value: collections.length, icon: Books },
            { label: "Papers saved", value: totalPapers, icon: BookBookmark },
            {
              label: "Tags used",
              value: [...new Set(collections.flatMap((c) => c.papers.flatMap((p) => p.tags)))].length,
              icon: FolderSimple,
            },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-lg border border-border bg-card p-4">
              <Icon className="size-4 text-muted-foreground mb-2" />
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-foreground">
            {isEmpty ? "Get started" : "Recent Collections"}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNewCollection}
              className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <Plus className="size-3.5" />
              New Collection
            </button>
            {!isEmpty && (
              <Link
                href="/library"
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                View all <ArrowRight className="size-3" />
              </Link>
            )}
          </div>
        </div>

        {isEmpty ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center">
            <Books className="size-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">No collections yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Search for papers and save them to a collection to build your review.
            </p>
            <Link
              href="/search"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <MagnifyingGlass className="size-3.5" />
              Start searching
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 max-w-3xl">
            {recent.map((col) => (
              <Link
                key={col.id}
                href={`/library/${col.id}`}
                className="group flex flex-col gap-2 rounded-lg border border-border bg-card p-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: col.color }}
                  />
                  <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                    {col.name}
                  </span>
                </div>
                {col.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">{col.description}</p>
                )}
                <div className="flex items-center justify-between mt-auto pt-1">
                  <span className="text-xs text-muted-foreground">
                    {col.papers.length} paper{col.papers.length !== 1 ? "s" : ""}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(col.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
