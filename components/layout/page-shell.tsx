"use client";

import { CaretRight } from "@phosphor-icons/react";
import Link from "next/link";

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
  width?: "3xl" | "4xl" | "5xl" | "6xl" | "full";
}

const WIDTHS = {
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  full: "max-w-none",
} as const;

export function PageShell({
  title,
  description,
  breadcrumbs,
  actions,
  children,
  width = "6xl",
}: PageShellProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Page header */}
      <header className="border-b border-border/50 bg-card/50">
        <div className={`mx-auto ${WIDTHS[width]} px-4 sm:px-6`}>
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="flex items-center gap-1 pt-4 text-xs text-muted-foreground">
              {breadcrumbs.map((c, i) => (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && (
                    <CaretRight className="size-3 text-muted-foreground/40" />
                  )}
                  {c.href ? (
                    <Link
                      href={c.href}
                      className="hover:text-primary transition-colors font-medium"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-foreground/75 font-semibold">
                      {c.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
          )}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 py-4 sm:py-5">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground line-clamp-2 sm:truncate">
                {title}
              </h1>
              {description && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
            {actions && (
              <div className="flex flex-wrap shrink-0 items-center gap-2">{actions}</div>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <div className={`mx-auto ${WIDTHS[width]} px-4 sm:px-6 py-6 sm:py-8`}>{children}</div>
    </div>
  );
}
