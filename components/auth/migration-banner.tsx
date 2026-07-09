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
  const [error, setError] = useState("");
  const [importedCount, setImportedCount] = useState(0);

  useEffect(() => {
    if (!session?.user) return;
    if (localStorage.getItem(MIGRATION_KEY)) return;

    const raw = localStorage.getItem("ezycite_library");
    if (!raw) return;
    try {
      const store = JSON.parse(raw);
      const hasData = store.collections?.some(
        (c: { papers?: unknown[] }) => (c.papers?.length ?? 0) > 0
      );
      if (hasData) setShow(true);
    } catch {
      // ignore malformed data
    }
  }, [session]);

  async function handleMigrate() {
    setLoading(true);
    setError("");
    try {
      const json = exportLibrary();
      const store = JSON.parse(json);
      const res = await fetch("/api/library/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(store),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Migration failed (${res.status}). Please try again.`);
        return;
      }

      const data = await res.json();
      localStorage.setItem(MIGRATION_KEY, "1");
      setImportedCount(data.papersImported ?? 0);
      setDone(true);
      setTimeout(() => setShow(false), 3000);
    } catch {
      setError("Network error. Please check your connection and try again.");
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
    <div className="flex items-center justify-center flex-wrap px-4 py-2.5 bg-primary text-primary-foreground text-sm gap-3">
      {done ? (
        <span>
          {importedCount > 0
            ? `${importedCount} paper${importedCount !== 1 ? "s" : ""} imported to your account!`
            : "Library imported to your account!"}
        </span>
      ) : error ? (
        <>
          <span className="text-primary-foreground/90">{error}</span>
          <button
            type="button"
            onClick={handleMigrate}
            disabled={loading}
            className="underline font-semibold disabled:opacity-60"
          >
            Retry
          </button>
          <button type="button" onClick={handleDismiss} className="opacity-70 hover:opacity-100">
            Dismiss
          </button>
        </>
      ) : (
        <>
          <span>You have saved papers locally. Import them to your account?</span>
          <button
            type="button"
            onClick={handleMigrate}
            disabled={loading}
            className="underline font-semibold disabled:opacity-60"
          >
            {loading ? "Importing…" : "Import now"}
          </button>
          <button type="button" onClick={handleDismiss} className="opacity-70 hover:opacity-100">
            Dismiss
          </button>
        </>
      )}
    </div>
  );
}
