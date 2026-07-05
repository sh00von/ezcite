"use client";

import Link from "next/link";
import Image from "next/image";
import { GithubLogo, Heart } from "@phosphor-icons/react";

import { useSidebar } from "./sidebar-context";
import { cn } from "@/lib/utils";

const FOOTER_LINKS = [
  {
    heading: "Product",
    links: [
      { label: "Search", href: "/" },
      { label: "My List", href: "/list" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "OpenAlex API", href: "https://openalex.org" },
      { label: "Documentation", href: "#" },
      { label: "Changelog", href: "#" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: "#" },
      { label: "Terms of Service", href: "#" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {/* Brand column */}
          <div className="col-span-2 sm:col-span-1">
            <Link href="/" className="flex items-center group">
              <Image
                src="/logo.png"
                alt="EzCite"
                width={110}
                height={30}
                className="h-7 w-auto"
              />
            </Link>
            <p className="mt-3 text-xs text-muted-foreground leading-relaxed max-w-[200px]">
              Open-source literature review platform powered by OpenAlex.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map((col) => (
            <div key={col.heading}>
              <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                {col.heading}
              </h4>
              <ul className="mt-3 flex flex-col gap-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border pt-6">
          <p className="text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} EzCite. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              Made with <Heart weight="fill" className="size-3 text-red-400" />{" "}
              for researchers
            </span>
            <Link
              href="https://github.com"
              target="_blank"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <GithubLogo className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
