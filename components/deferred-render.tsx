"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Defers rendering children until the wrapper scrolls near the viewport.
 * Reserves space via minHeight to avoid layout shift.
 */
export function DeferredRender({
  children,
  minHeight = 240,
  rootMargin = "400px",
  onVisible,
}: {
  children: React.ReactNode;
  minHeight?: number;
  rootMargin?: string;
  onVisible?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const onVisibleRef = useRef(onVisible);
  onVisibleRef.current = onVisible;

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      onVisibleRef.current?.();
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          onVisibleRef.current?.();
          obs.disconnect();
        }
      },
      { rootMargin },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible, rootMargin]);

  return (
    <div ref={ref} style={visible ? undefined : { minHeight }}>
      {visible ? (
        children
      ) : (
        <div className="h-full w-full rounded-xl border border-border bg-card/50 animate-pulse" style={{ minHeight }} />
      )}
    </div>
  );
}
