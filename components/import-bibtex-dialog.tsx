"use client";

import {
  CheckCircle,
  FileArrowUp,
  SpinnerGap,
  Warning,
  X,
} from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { parseBibtex, type BibtexEntry } from "@/lib/bibtex";
import { lookupByDoi, lookupByTitle } from "@/lib/openalex";
import { useList } from "@/components/list/list-context";
import type { Work } from "@/lib/types";

type EntryStatus =
  | { state: "pending" }
  | { state: "loading" }
  | { state: "found"; work: Work }
  | { state: "not_found" }
  | { state: "duplicate" };

interface ParsedRow {
  entry: BibtexEntry;
  status: EntryStatus;
}

export function ImportBibtexDialog({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: (count: number) => void;
}) {
  const { activeCollectionId, add } = useList();
  const [raw, setRaw] = useState("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [step, setStep] = useState<"input" | "preview" | "done">("input");
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setRaw((ev.target?.result as string) ?? "");
    reader.readAsText(file);
  }

  function handleParse() {
    const entries = parseBibtex(raw);
    if (!entries.length) return;
    setRows(entries.map((entry) => ({ entry, status: { state: "pending" } })));
    setStep("preview");
  }

  async function handleImport() {
    setImporting(true);
    let added = 0;

    const updated = [...rows];

    for (let i = 0; i < updated.length; i++) {
      const { entry } = updated[i];
      updated[i] = { ...updated[i], status: { state: "loading" } };
      setRows([...updated]);

      let work: Work | null = null;

      // Try DOI lookup first (most reliable)
      if (entry.doi) {
        work = await lookupByDoi(entry.doi);
      }

      // Fall back to title search if no DOI or DOI not found
      if (!work && entry.title) {
        work = await lookupByTitle(entry.title);
      }

      if (!work) {
        updated[i] = { ...updated[i], status: { state: "not_found" } };
      } else {
        const wasAdded = await add(work);
        if (wasAdded) {
          added++;
          updated[i] = { ...updated[i], status: { state: "found", work } };
        } else {
          updated[i] = { ...updated[i], status: { state: "duplicate" } };
        }
      }

      setRows([...updated]);

      // Small delay to avoid hitting rate limits
      if (i < updated.length - 1) {
        await new Promise((r) => setTimeout(r, 200));
      }
    }

    setImportedCount(added);
    setImporting(false);
    setStep("done");
    onImported(added);
  }

  const pendingCount = rows.filter(
    (r) => r.status.state === "pending" || r.status.state === "loading",
  ).length;

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div>
            <h2 className="text-[15px] font-bold text-foreground">
              Import BibTeX
            </h2>
            <p className="text-[13px] text-muted-foreground mt-0.5">
              Paste .bib content or upload a file — we&apos;ll look up each
              paper on OpenAlex and add it to your library.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* ── Step 1: input ── */}
          {step === "input" && (
            <>
              <textarea
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                placeholder={`@article{smith2023,\n  title = {Your Paper Title},\n  author = {Smith, John},\n  year = {2023},\n  doi = {10.xxxx/xxxxxx}\n}`}
                className="w-full h-52 resize-none rounded-xl border border-border bg-background px-4 py-3 text-[13px] font-mono text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-foreground/30 transition"
              />
              <div className="flex items-center gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".bib,.txt"
                  className="hidden"
                  onChange={handleFile}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground transition"
                >
                  <FileArrowUp className="size-3.5" />
                  Upload .bib file
                </button>
                <span className="text-[12px] text-muted-foreground">
                  or paste above
                </span>
              </div>
            </>
          )}

          {/* ── Step 2: preview ── */}
          {step === "preview" && (
            <div className="space-y-1">
              <p className="text-[13px] text-muted-foreground mb-3">
                Found <strong className="text-foreground">{rows.length}</strong>{" "}
                entries. Click Import to look each one up on OpenAlex.
              </p>
              {rows.map((row, idx) => (
                <EntryRow key={idx} row={row} />
              ))}
            </div>
          )}

          {/* ── Step 3: done ── */}
          {step === "done" && (
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle
                  className="size-4 text-emerald-600 shrink-0"
                  weight="fill"
                />
                <p className="text-[13px] font-medium text-emerald-700 dark:text-emerald-400">
                  Added{" "}
                  <strong>
                    {importedCount} of {rows.length}
                  </strong>{" "}
                  papers to your library.
                </p>
              </div>
              {rows.map((row, idx) => (
                <EntryRow key={idx} row={row} />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-border shrink-0">
          {step === "input" && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-[13px] text-muted-foreground hover:bg-muted transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleParse}
                disabled={!raw.trim()}
                className="rounded-lg bg-foreground px-4 py-2 text-[13px] font-semibold text-background hover:bg-foreground/90 transition disabled:opacity-40"
              >
                Parse entries
              </button>
            </>
          )}

          {step === "preview" && (
            <>
              <button
                type="button"
                onClick={() => setStep("input")}
                className="rounded-lg px-4 py-2 text-[13px] text-muted-foreground hover:bg-muted transition"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={importing || pendingCount === 0}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition disabled:opacity-50"
              >
                {importing && <SpinnerGap className="size-3.5 animate-spin" />}
                Import {rows.length} paper{rows.length !== 1 ? "s" : ""}
              </button>
            </>
          )}

          {step === "done" && (
            <button
              type="button"
              onClick={() => onImported(importedCount)}
              className="ml-auto rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition"
            >
              Done — go to Library
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function EntryRow({ row }: { row: ParsedRow }) {
  const { entry, status } = row;
  const label = entry.title || entry.key || "Untitled";

  return (
    <div className="flex items-start gap-2.5 rounded-lg px-3 py-2 hover:bg-muted/40 transition">
      <StatusIcon status={status} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-foreground line-clamp-1">
          {label}
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
          {[entry.author, entry.year, entry.doi ? `DOI: ${entry.doi}` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      {status.state === "found" && (
        <span className="shrink-0 text-[11px] text-emerald-600 font-medium mt-0.5">
          Added
        </span>
      )}
      {status.state === "duplicate" && (
        <span className="shrink-0 text-[11px] text-muted-foreground font-medium mt-0.5">
          Already saved
        </span>
      )}
      {status.state === "not_found" && (
        <span className="shrink-0 text-[11px] text-amber-600 font-medium mt-0.5">
          Not found
        </span>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: EntryStatus }) {
  if (status.state === "loading") {
    return (
      <SpinnerGap className="size-4 shrink-0 mt-0.5 text-primary animate-spin" />
    );
  }
  if (status.state === "found") {
    return (
      <CheckCircle
        className="size-4 shrink-0 mt-0.5 text-emerald-500"
        weight="fill"
      />
    );
  }
  if (status.state === "not_found") {
    return (
      <Warning
        className="size-4 shrink-0 mt-0.5 text-amber-500"
        weight="fill"
      />
    );
  }
  if (status.state === "duplicate") {
    return (
      <CheckCircle
        className="size-4 shrink-0 mt-0.5 text-muted-foreground"
        weight="fill"
      />
    );
  }
  return (
    <div className="size-4 shrink-0 mt-0.5 rounded-full border border-border" />
  );
}
