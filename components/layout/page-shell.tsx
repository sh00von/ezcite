"use client";

import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react";

interface Crumb {
  label: string;
  href?: string;
}

interface PageShellProps {
  title: string;
  description?: string;
  breadcrumbs?: Crumb[];
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** Max content width. Defaults to 5xl. */
  width?: "3xl" | "4xl" | "5xl" | "full";
}

const WIDTHS = {
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  full: "max-w-none",
} as const;

export function PageShell({
  title,
  description,
  breadcrumbs,
  actions,
  children,
  width = "5xl",
}: PageShellProps) {
  return (
    <div className="min-h-screen">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className={`mx-auto ${WIDTHS[width]} px-6 lg:px-8`}>
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="flex items-center gap-1 pt-4 text-xs text-muted-foreground">
              {breadcrumbs.map((c, i) => (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && <CaretRight className="size-3 text-muted-foreground/50" />}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-foreground transition-colors">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-foreground/70">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}
          <div className="flex items-end justify-between gap-4 py-4">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-foreground truncate">{title}</h1>
              {description && (
                <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
              )}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          </div>
        </div>
      </header>

      {/* Content */}
      <div className={`mx-auto ${WIDTHS[width]} px-6 lg:px-8 py-6`}>{children}</div>
    </div>
  );
}
