"use client";

import { Check, CopySimple, DownloadSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  formatCitation,
  generateBibTeX,
  generateCSV,
  generateRIS,
} from "@/lib/citation";
import type { SavedPaper } from "@/lib/types";

type Format = "apa" | "mla" | "chicago" | "bibtex" | "ris" | "csv";

const FORMATS: { id: Format; label: string }[] = [
  { id: "apa", label: "APA" },
  { id: "mla", label: "MLA" },
  { id: "chicago", label: "Chicago" },
  { id: "bibtex", label: "BibTeX" },
  { id: "ris", label: "RIS" },
  { id: "csv", label: "CSV" },
];

const EXT: Record<Format, string> = {
  apa: "txt",
  mla: "txt",
  chicago: "txt",
  bibtex: "bib",
  ris: "ris",
  csv: "csv",
};

export function ExportDialog({
  open,
  onClose,
  papers,
}: {
  open: boolean;
  onClose: () => void;
  papers: SavedPaper[];
}) {
  const toast = useToast();
  const [format, setFormat] = useState<Format>("apa");
  const [copied, setCopied] = useState(false);

  function build(): string {
    const works = papers.map((p) => p.work);
    if (format === "bibtex") return works.map(generateBibTeX).join("\n\n");
    if (format === "ris") return works.map(generateRIS).join("\n\n");
    if (format === "csv") return generateCSV(works);
    return works.map((w) => formatCitation(w, format)).join("\n\n");
  }

  const content = build();

  async function copy() {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    toast("Copied to clipboard", "success");
    setTimeout(() => setCopied(false), 2000);
  }

  function download() {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ezycite-${format}-${new Date().toISOString().slice(0, 10)}.${EXT[format]}`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Downloaded ${format.toUpperCase()}`, "success");
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Export library"
      description={`${papers.length} paper${papers.length !== 1 ? "s" : ""}`}
      className="max-w-lg"
    >
      {/* Format selector */}
      <div className="flex flex-wrap gap-1 rounded-lg border border-border p-0.5 mb-3">
        {FORMATS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFormat(f.id)}
            className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              format === f.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <pre className="rounded-lg bg-muted/40 p-3 text-xs text-foreground/80 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto border border-border font-mono">
        {content || "Nothing to export."}
      </pre>

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          {copied ? (
            <Check className="size-3.5 text-emerald-600" />
          ) : (
            <CopySimple className="size-3.5" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="button"
          onClick={download}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <DownloadSimple className="size-4" /> Download
        </button>
      </div>
    </Dialog>
  );
}
