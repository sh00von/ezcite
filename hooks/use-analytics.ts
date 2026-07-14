"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

function getSessionId() {
  if (typeof window === "undefined") return null;
  let sessionId = localStorage.getItem("analytics_session_id");
  if (!sessionId) {
    sessionId =
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);
    localStorage.setItem("analytics_session_id", sessionId);
  }
  return sessionId;
}

export function trackEvent(eventType: string, metadata: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/admin")) return; // Do not track admin path events
  fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventType,
      path: window.location.pathname,
      sessionId: getSessionId(),
      metadata,
    }),
  }).catch(() => {});
}

export function useAnalytics() {
  const pathname = usePathname();
  const startTimeRef = useRef<number>(Date.now());
  const currentPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return; // Do not track admin path views
    const sessionId = getSessionId();

    // Check if this is the first page view of the session
    if (!sessionStorage.getItem("analytics_session_started")) {
      sessionStorage.setItem("analytics_session_started", "true");
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "session_start",
          path: pathname,
          sessionId,
          metadata: { referrer: document.referrer },
        }),
      }).catch(() => {});
    }

    // When the path changes, if we have a previous path, record the time spent on it
    if (currentPathRef.current && currentPathRef.current !== pathname) {
      const timeSpent = Date.now() - startTimeRef.current;

      // Send the "page_leave" or duration metric for the PREVIOUS page
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "page_leave",
          path: currentPathRef.current,
          sessionId,
          durationMs: timeSpent,
        }),
      }).catch(() => {});
    }

    // Now record the new page view
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "page_view",
        path: pathname,
        sessionId,
      }),
    }).catch(() => {});

    // Reset the timer and update the current path
    startTimeRef.current = Date.now();
    currentPathRef.current = pathname;
  }, [pathname]);

  // Track tab close
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (window.location.pathname.startsWith("/admin")) return; // Do not track admin path unload
      if (currentPathRef.current) {
        const timeSpent = Date.now() - startTimeRef.current;
        const payload = JSON.stringify({
          eventType: "page_leave",
          path: currentPathRef.current,
          sessionId: getSessionId(),
          durationMs: timeSpent,
        });

        if (navigator.sendBeacon) {
          navigator.sendBeacon("/api/analytics", payload);
        } else {
          fetch("/api/analytics", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            keepalive: true,
          }).catch(() => {});
        }
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Track button clicks
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      if (window.location.pathname.startsWith("/admin")) return; // Do not track admin clicks
      const target = e.target as HTMLElement;
      // Find closest button or link
      const clickable = target.closest("button") || target.closest("a");

      if (clickable) {
        // Collect text and properties
        const text =
          clickable.textContent?.trim()?.substring(0, 50) || undefined;
        const id = clickable.id || undefined;
        const className =
          typeof clickable.className === "string" && clickable.className
            ? clickable.className
            : undefined;
        const tagName = clickable.tagName.toLowerCase();
        // If it's a link, we might want the href
        const href = clickable.getAttribute("href") || undefined;
        // Check for custom analytics attribute
        const analyticsId =
          clickable.getAttribute("data-analytics") || undefined;

        // Determine if outbound link
        let eventType = "click";
        if (
          tagName === "a" &&
          href &&
          href.startsWith("http") &&
          !href.includes(window.location.hostname)
        ) {
          eventType = "outbound_click";
        }

        fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType,
            path: window.location.pathname,
            sessionId: getSessionId(),
            metadata: {
              element: tagName,
              analyticsId,
              text,
              id,
              className,
              href,
            },
          }),
        }).catch(() => {});
      }
    };

    document.addEventListener("click", handleGlobalClick);
    return () => document.removeEventListener("click", handleGlobalClick);
  }, []);
}
