"use client";

import { Sparkle, SpinnerGap, Tag, X } from "@phosphor-icons/react";
import { useState } from "react";

export interface AutoTagResult {
  paperId: string;
  suggestedTags: string[];
  existingTags: string[];
}

interface AutoTagPreviewProps {
  results: AutoTagResult[];
  onConfirm: (updates: { paperId: string; tags: string[] }[]) => Promise<void>;
  onClose: () => void;
}

export function AutoTagPreview({ results, onConfirm, onClose }: AutoTagPreviewProps) {
  const [tagMap, setTagMap] = useState<Record<string, string[]>>(() => {
    const m: Record<string, string[]> = {};
    for (const r of results) {
      // Merge suggested with existing, dedup
      const merged = [...new Set([...r.existingTags, ...r.suggestedTags])];
      m[r.paperId] = merged;
    }
    return m;
  });
  const [saving, setSaving] = useState(false);

  const suggestedSet = (paperId: string): Set<string> => {
    const r = results.find((x) => x.paperId === paperId);
    return new Set(r?.suggestedTags ?? []);
  };

  const removeTag = (paperId: string, tag: string) => {
    setTagMap((prev) => ({ ...prev, [paperId]: prev[paperId].filter((t) => t !== tag) }));
  };

  const handleConfirm = async () => {
    setSaving(true);
    const updates = Object.entries(tagMap).map(([paperId, tags]) => ({ paperId, tags }));
    await onConfirm(updates);
    setSaving(false);
  };

  const totalNewTags = results.reduce((acc, r) => acc + r.suggestedTags.length, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-background shadow-2xl flex flex-col" style={{ maxHeight: "min(600px, 85vh)" }}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <Sparkle className="size-4 text-primary" weight="fill" />
            <span className="font-semibold text-sm">AI Tag Suggestions</span>
            <span className="text-xs text-muted-foreground">
              {totalNewTags} tag{totalNewTags !== 1 ? "s" : ""} for {results.length} paper{results.length !== 1 ? "s" : ""}
            </span>
          </div>
          <button type="button" onClick={onClose} className="press rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition">
            <X className="size-4" />
          </button>
        </div>

        {/* Paper list */}
        <div className="overflow-y-auto flex-1 divide-y divide-border/60">
          {results.map((r) => {
            const suggested = suggestedSet(r.paperId);
            const currentTags = tagMap[r.paperId] ?? [];
            return (
              <div key={r.paperId} className="px-5 py-3">
                <p className="text-xs font-mono text-muted-foreground mb-2">{r.paperId}</p>
                {currentTags.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No tags to apply.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {currentTags.map((tag) => {
                      const isNew = suggested.has(tag);
                      return (
                        <span
                          key={tag}
                          className={`group inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                            isNew
                              ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isNew && <Sparkle className="size-2.5" weight="fill" />}
                          {!isNew && <Tag className="size-2.5" />}
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeTag(r.paperId, tag)}
                            className="ml-0.5 opacity-50 hover:opacity-100 transition"
                          >
                            <X className="size-2.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-border shrink-0">
          <p className="text-[11px] text-muted-foreground">
            <Sparkle className="inline size-3 mr-0.5" weight="fill" /> = AI suggested · click × to remove
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={saving}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition disabled:opacity-50">
              Cancel
            </button>
            <button type="button" onClick={handleConfirm} disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition disabled:opacity-50">
              {saving && <SpinnerGap className="size-3 animate-spin" />}
              {saving ? "Applying…" : "Apply Tags"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
