"use client";

export function MainWrapper({ children }: { children: React.ReactNode }) {
  return <main className="min-h-screen pt-14">{children}</main>;
}
