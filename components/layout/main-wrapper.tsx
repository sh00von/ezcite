"use client";

import { usePathname } from "next/navigation";
import { WelcomeModal } from "@/components/welcome-modal";
import { useSidebar } from "@/components/layout/sidebar-context";
import { cn } from "@/lib/utils";

export function MainWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { collapsed } = useSidebar();

  if (pathname.startsWith("/admin")) {
    return <main className="min-h-screen bg-muted/20">{children}</main>;
  }

  return (
    <main
      className={cn(
        "min-h-screen",
        "pt-16",
        "lg:pt-0",
        collapsed ? "lg:ml-[56px]" : "lg:ml-[220px]",
        "transition-[margin-left] duration-200 ease-in-out",
      )}
    >
      {children}
      <WelcomeModal />
    </main>
  );
}
