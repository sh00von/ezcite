"use client";

import { useEffect, useState } from "react";
import {
  DownloadSimple,
  UploadSimple,
  CopySimple,
  Check,
  FileText,
  Database,
  Quotes,
} from "@phosphor-icons/react";
import { getCollections, exportLibrary, importLibrary, formatCitation, generateBibTeX, generateRIS, generateCSV } from "@/lib/storage";
import type { Collection } from "@/lib/types";
import { PageShell } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

type ExportFormat = "apa" | "mla" | "chicago" | "bibtex" | "ris" | "csv";

export default function ExportPage() {
  const toast = useToast();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [mounted, setMounted] = useState(false);
  const [format, setFormat] = useState<ExportFormat>("apa");
  const [selectedCol, setSelectedCol] = useState<string>("all");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCollections(getCollections());
  }, []);

  function getPapers() {
    if (selectedCol === "all") return collections.flatMap((c) => c.papers);
    return collections.find((c) => c.id === selectedCol)?.papers ?? [];
  }

  function getCitations() {
    const papers = getPapers();
    if (format === "bibtex") {
      return papers.map((sp) => generateBibTeX(sp.work)).join("\n\n");
    }
    if (format === "ris") {
      return papers.map((sp) => generateRIS(sp.work)).join("\n\n");
    }
    if (format === "csv") {
      return generateCSV(papers.map((sp) => sp.work));
    }
    return papers.map((sp) => formatCitation(sp.work, format)).join("\n\n");
  }

  function downloadJSON() {
    const blob = new Blob([exportLibrary()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ezcite-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Library exported", "success");
  }

  function downloadCitations() {
    const content = getCitations();
    let mimeType = "text/plain";
    let extension = "txt";
    if (format === "bibtex") {
      mimeType = "text/x-bibtex";
      extension = "bib";
    } else if (format === "ris") {
      mimeType = "application/x-research-info-systems";
      extension = "ris";
    } else if (format === "csv") {
      mimeType = "text/csv";
      extension = "csv";
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ezcite-citations-${format}-${new Date().toISOString().slice(0, 10)}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Citations downloaded", "success");
  }

  async function copyCitations() {
    await navigator.clipboard.writeText(getCitations());
    setCopied(true);
    toast("Copied to clipboard", "success");
    setTimeout(() => setCopied(false), 2000);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const ok = importLibrary(ev.target?.result as string);
      if (ok) {
        setCollections(getCollections());
        toast("Library imported successfully", "success");
      } else {
        toast("Invalid file format", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  if (!mounted) return null;

  const citations = getCitations();
  const paperCount = getPapers().length;
  const hasData = collections.length > 0;

  return (
    <PageShell
      title="Export"
      description="Back up your library or generate formatted citations"
      width="3xl"
    >
      {/* Library backup */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2.5 mb-1">
          <Database className="size-4 text-foreground" weight="duotone" />
          <h2 className="text-sm font-semibold text-foreground">Library Backup</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          Export everything (collections, papers, notes, tags) as JSON. Import it back on any device.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={downloadJSON}
            disabled={!hasData}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
          >
            <DownloadSimple className="size-4" />
            Export JSON
          </button>
          <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <UploadSimple className="size-4" />
            Import JSON
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
        </div>
      </section>

      {/* Citations */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2.5 mb-1">
          <Quotes className="size-4 text-foreground" weight="duotone" />
          <h2 className="text-sm font-semibold text-foreground">Generate Citations</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          Export formatted references from your saved papers.
        </p>

        {!hasData ? (
          <EmptyState
            icon={FileText}
            title="Nothing to cite yet"
            description="Save some papers to a collection first."
            className="py-10"
          />
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-4 mb-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Collection</label>
                <select
                  value={selectedCol}
                  onChange={(e) => setSelectedCol(e.target.value)}
                  className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-ring transition"
                >
                  <option value="all">All collections</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Format</label>
                <div className="flex flex-wrap gap-1 rounded-lg border border-border p-0.5">
                  {(["apa", "mla", "chicago", "bibtex", "ris", "csv"] as ExportFormat[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFormat(f)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                        format === f
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {f}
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
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FileText className="size-3.5" />
                    {paperCount} reference{paperCount !== 1 ? "s" : ""}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={copyCitations}
                      className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                      {copied ? <Check className="size-3.5 text-emerald-600" /> : <CopySimple className="size-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={downloadCitations}
                      className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <DownloadSimple className="size-3.5" />
                      Download
                    </button>
                  </div>
                </div>
                <pre className="rounded-lg bg-muted/40 p-4 text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap max-h-80 overflow-y-auto border border-border font-mono">
                  {citations}
                </pre>
              </>
            )}
          </>
        )}
      </section>
    </PageShell>
  );
}
