"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const FOOTER_LINKS = [
  {
    heading: "Product",
    links: [
      { label: "Search", href: "/" },
      { label: "My List", href: "/list" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { label: "About", href: "/about" },
      { label: "Help", href: "/help" },
      { label: "Data Source", href: "/data-source" },
      { label: "Landmark Papers", href: "/papers-that-changed-the-world" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    fetch("/api/analytics/views")
      .then((res) => res.json())
      .then((data) => { if (typeof data.views === "number") setViews(data.views); })
      .catch(() => {});
  }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col sm:flex-row gap-10 justify-between">

          {/* Brand */}
          <div className="max-w-[200px]">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/logo.png"
                alt="EzCite"
                width={110}
                height={30}
                className="h-7 w-auto"
              />
            </Link>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
              Semantic search and citation network explorer for scholarly literature.
            </p>
            {views !== null && (
              <p className="mt-3 text-xs text-muted-foreground/60">
                {views.toLocaleString()} searches served
              </p>
            )}
          </div>

          {/* Links */}
          <div className="flex gap-12 sm:gap-16">
            {FOOTER_LINKS.map((col) => (
              <div key={col.heading}>
                <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-3">
                  {col.heading}
                </h4>
                <ul className="flex flex-col gap-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} EzCite. All rights reserved. Developed by{" "}
            <a
              href="https://shovon.bd"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors underline underline-offset-2"
            >
              Md. Minaruzzaman Shovon
            </a>
            .
          </p>
          <p className="text-xs text-muted-foreground/60">
            Data from{" "}
            <a
              href="https://openalex.org"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors underline underline-offset-2"
            >
              OpenAlex
            </a>
            {" "}— open scholarly metadata
          </p>
        </div>
      </div>
    </footer>
  );
}
