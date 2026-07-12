"use client";

import { usePathname } from "next/navigation";
import { WelcomeModal } from "@/components/welcome-modal";
import { MigrationBanner } from "@/components/auth/migration-banner";
import { useSidebar } from "@/components/layout/sidebar-context";
import { cn } from "@/lib/utils";

const W_EXPANDED = 220;
const W_COLLAPSED = 56;

export function MainWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { collapsed } = useSidebar();

  if (pathname.startsWith("/admin")) {
    return <main className="min-h-screen bg-muted/20">{children}</main>;
  }

  return (
    <main
      style={{ marginLeft: undefined }}
      className={cn(
        "min-h-screen",
        // Mobile: push down below the top navbar
        "pt-16",
        // Desktop: remove top-padding, shift right for sidebar width
        "lg:pt-0",
        collapsed ? "lg:ml-[56px]" : "lg:ml-[220px]",
        "transition-[margin-left] duration-200 ease-in-out",
      )}
    >
      <MigrationBanner />
      {children}
      <WelcomeModal />
    </main>
  );
}
