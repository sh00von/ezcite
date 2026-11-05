"use client";

import { DownloadSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import {
  formatCitation,
  generateBibTeX,
  generateRIS,
  generateMarkdown,
} from "@/lib/citation";
import type { Work } from "@/lib/types";

const FORMATS = [
  { fmt: "bibtex", label: "BibTeX (.bib)" },
  { fmt: "ris", label: "RIS (.ris)" },
  { fmt: "markdown", label: "Markdown (.md)" },
  { fmt: "apa", label: "APA" },
  { fmt: "mla", label: "MLA" },
  { fmt: "chicago", label: "Chicago" },
] as const;

type Format = (typeof FORMATS)[number]["fmt"];

interface ExportMenuProps {
  works: Work[];
  filename?: string;
  compact?: boolean;
}

export function ExportMenu({ works, filename = "papers", compact = false }: ExportMenuProps) {
  const toast = useToast();
  const [open, setOpen] = useState(false);

  if (!works.length) return null;

  function run(format: Format) {
    let content: string;
    let ext = "txt";
    let mime = "text/plain";

    if (format === "bibtex") {
      content = works.map(generateBibTeX).join("\n\n");
      ext = "bib";
      mime = "text/x-bibtex";
    } else if (format === "ris") {
      content = works.map(generateRIS).join("\n\n");
      ext = "ris";
      mime = "application/x-research-info-systems";
    } else if (format === "markdown") {
      content = works.map(generateMarkdown).join("\n\n");
      ext = "md";
      mime = "text/markdown";
    } else {
      content = works.map((w) => formatCitation(w, format)).join("\n\n");
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
    toast(`Exported ${works.length} papers as ${format.toUpperCase()}`, "success");
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={
          compact
            ? "flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition whitespace-nowrap"
            : "flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition whitespace-nowrap"
        }
      >
        <DownloadSimple className="size-3.5" /> Export
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-border bg-card shadow-overlay">
            {FORMATS.map(({ fmt, label }) => (
              <button
                key={fmt}
                type="button"
                onClick={() => run(fmt)}
                className="flex w-full items-center px-3.5 py-2 text-left text-[13px] text-foreground hover:bg-muted transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
