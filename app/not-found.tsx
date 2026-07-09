"use client";

import { House, MagnifyingGlass } from "@phosphor-icons/react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <p className="text-8xl font-black tracking-tighter text-primary/10 select-none mb-2">
          404
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          The page you&apos;re looking for doesn&apos;t exist or may have been
          moved. Try searching for papers instead.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition"
          >
            <House className="size-4" />
            Go home
          </Link>
          <Link
            href="/?focus=search"
            className="flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted transition"
          >
            <MagnifyingGlass className="size-4" />
            Search papers
          </Link>
        </div>
      </div>
    </div>
  );
}
