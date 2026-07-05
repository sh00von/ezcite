"use client";

import { useEffect, useState } from "react";
import {
  Export,
  DownloadSimple,
  Upload,
  CopySimple,
  Check,
  FileText,
} from "@phosphor-icons/react";
import { getCollections, exportLibrary, importLibrary, formatCitation } from "@/lib/storage";
import type { Collection } from "@/lib/types";

type CiteStyle = "apa" | "mla" | "chicago";

export default function ExportPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [mounted, setMounted] = useState(false);
  const [citeStyle, setCiteStyle] = useState<CiteStyle>("apa");
  const [selectedCol, setSelectedCol] = useState<string>("all");
  const [copied, setCopied] = useState(false);
  const [importStatus, setImportStatus] = useState<"idle" | "ok" | "err">("idle");

  useEffect(() => {
    setMounted(true);
    setCollections(getCollections());
  }, []);

  function getPapers() {
    if (selectedCol === "all") return collections.flatMap((c) => c.papers);
    return collections.find((c) => c.id === selectedCol)?.papers ?? [];
  }

  function getCitations() {
    return getPapers()
      .map((sp) => formatCitation(sp.work, citeStyle))
      .join("\n\n");
  }

  function downloadJSON() {
    const blob = new Blob([exportLibrary()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ezcite-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadCitations() {
    const text = getCitations();
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ezcite-citations-${citeStyle}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyCitations() {
    await navigator.clipboard.writeText(getCitations());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const ok = importLibrary(ev.target?.result as string);
      setImportStatus(ok ? "ok" : "err");
      if (ok) setCollections(getCollections());
      setTimeout(() => setImportStatus("idle"), 3000);
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const citations = getCitations();
  const paperCount = getPapers().length;

  if (!mounted) return null;

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Export className="size-6 text-primary" />
          Export
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Export your library as JSON or generate formatted citations.
        </p>
      </div>

      {/* Library backup */}
      <section className="mb-8 rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold mb-1">Library Backup</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Export your entire library (collections, papers, notes, tags) as a JSON file. Import it back on any device.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={downloadJSON}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <DownloadSimple className="size-4" />
            Download JSON
          </button>
          <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <Upload className="size-4" />
            Import JSON
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
        </div>
        {importStatus === "ok" && (
          <p className="mt-2 text-xs text-emerald-600 font-medium">Library imported successfully.</p>
        )}
        {importStatus === "err" && (
          <p className="mt-2 text-xs text-destructive">Invalid file format.</p>
        )}
      </section>

      {/* Citations */}
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold mb-1">Generate Citations</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Export formatted references from your saved papers.
        </p>

        <div className="flex flex-wrap gap-3 mb-4">
          {/* Collection selector */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Collection</label>
            <select
              value={selectedCol}
              onChange={(e) => setSelectedCol(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
            >
              <option value="all">All collections</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Citation style */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Citation style</label>
            <div className="flex gap-1">
              {(["apa", "mla", "chicago"] as CiteStyle[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setCiteStyle(s)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors uppercase ${
                    citeStyle === s
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {paperCount === 0 ? (
          <div className="rounded-lg bg-muted/50 p-6 text-center text-xs text-muted-foreground">
            No papers in the selected collection.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <FileText className="size-3.5" />
                {paperCount} paper{paperCount !== 1 ? "s" : ""}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyCitations}
                  className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  {copied ? <Check className="size-3.5 text-emerald-600" /> : <CopySimple className="size-3.5" />}
                  {copied ? "Copied!" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={downloadCitations}
                  className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <DownloadSimple className="size-3.5" />
                  Download
                </button>
              </div>
            </div>
            <pre className="rounded-lg bg-muted/50 p-4 text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap max-h-80 overflow-y-auto border border-border font-mono">
              {citations}
            </pre>
          </>
        )}
      </section>
    </div>
  );
}
