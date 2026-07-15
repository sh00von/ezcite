"use client";

import { Copy, DownloadSimple, Image as ImageIcon } from "@phosphor-icons/react";
import { useMemo } from "react";
import { useToast } from "@/components/ui/toast";
import { buildPrismaFlow, prismaFlowSvg, prismaFlowText } from "@/lib/prisma-flow";
import type { SavedPaper } from "@/lib/types";

export function PrismaDiagram({ papers, collectionName }: { papers: SavedPaper[]; collectionName: string }) {
  const toast = useToast();
  const data = useMemo(() => buildPrismaFlow(papers), [papers]);
  const svg = useMemo(() => prismaFlowSvg(data), [data]);
  const slug = collectionName.replace(/\s+/g, "-").toLowerCase();

  function downloadSvg() {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-prisma-flow.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadPng() {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `${slug}-prisma-flow.png`;
        a.click();
        URL.revokeObjectURL(pngUrl);
      }, "image/png");
    };
    img.src = url;
  }

  async function copyText() {
    await navigator.clipboard.writeText(prismaFlowText(data, collectionName));
    toast("Flow summary copied", "success");
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold">Screening flow diagram</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            PRISMA-style flow built from your screening decisions. Exclusion reasons are grouped by exact text — keep them consistent for clean counts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={downloadSvg} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted">
            <DownloadSimple className="size-3.5" /> SVG
          </button>
          <button onClick={downloadPng} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted">
            <ImageIcon className="size-3.5" /> PNG
          </button>
          <button onClick={copyText} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted">
            <Copy className="size-3.5" /> Copy text
          </button>
        </div>
      </div>

      {data.total === 0 ? (
        <p className="py-14 text-center text-sm text-muted-foreground">Add papers to the collection to generate a flow diagram.</p>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-white p-4">
          {/* Rendered as <img> so the SVG can never execute scripts */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt="PRISMA-style screening flow diagram" />
        </div>
      )}

      {data.toReview > 0 && (
        <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
          {data.toReview} paper{data.toReview === 1 ? "" : "s"} still awaiting screening — the diagram will update as you finish.
        </p>
      )}
    </div>
  );
}
