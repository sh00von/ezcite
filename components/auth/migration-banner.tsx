"use client";

import { useSession } from "@/lib/auth-client";
import { exportLibrary } from "@/lib/storage";
import { useEffect, useState } from "react";

const MIGRATION_KEY = "ezycite_migrated";

export function MigrationBanner() {
  const { data: session } = useSession();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!session) return;
    if (localStorage.getItem(MIGRATION_KEY)) return;

    // Check if there's any local data worth migrating
    const raw = localStorage.getItem("ezycite_library");
    if (!raw) return;
    try {
      const store = JSON.parse(raw);
      const hasData = store.collections?.some(
        (c: { papers?: unknown[] }) => (c.papers?.length ?? 0) > 0
      );
      if (hasData) setShow(true);
    } catch {
      // ignore
    }
  }, [session]);

  async function handleMigrate() {
    setLoading(true);
    try {
      const json = exportLibrary();
      const store = JSON.parse(json);
      await fetch("/api/library/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(store),
      });
      localStorage.setItem(MIGRATION_KEY, "1");
      setDone(true);
      setTimeout(() => setShow(false), 2000);
    } finally {
      setLoading(false);
    }
  }

  function handleDismiss() {
    localStorage.setItem(MIGRATION_KEY, "1");
    setShow(false);
  }

  if (!show) return null;

  return (
    <div className="flex items-center justify-center px-4 py-2.5 bg-primary text-primary-foreground text-sm gap-3">
      {done ? (
        <span>Library imported to your account!</span>
      ) : (
        <>
          <span>You have saved papers locally. Import them to your account?</span>
          <button
            onClick={handleMigrate}
            disabled={loading}
            className="underline font-semibold disabled:opacity-60"
          >
            {loading ? "Importing…" : "Import now"}
          </button>
          <button onClick={handleDismiss} className="opacity-70 hover:opacity-100">
            Dismiss
          </button>
        </>
      )}
    </div>
  );
}
