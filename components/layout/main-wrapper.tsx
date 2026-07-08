"use client";

import { usePathname } from "next/navigation";
import { WelcomeModal } from "@/components/welcome-modal";
import { MigrationBanner } from "@/components/auth/migration-banner";

export function MainWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return <main className="min-h-screen bg-muted/20">{children}</main>;
  }

  return (
    <main className="min-h-screen pt-16">
      <MigrationBanner />
      {children}
      <WelcomeModal />
    </main>
  );
}
