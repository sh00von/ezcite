"use client";

import { usePathname } from "next/navigation";
import { WelcomeModal } from "@/components/welcome-modal";

export function MainWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return <main className="min-h-screen bg-muted/20">{children}</main>;
  }

  return (
    <main className="min-h-screen pt-14">
      {children}
      <WelcomeModal />
    </main>
  );
}
