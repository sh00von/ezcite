"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { signIn, useSession } from "@/lib/auth-client";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          prompt: () => void;
          cancel: () => void;
        };
      };
    };
  }
}

export function GoogleOneTap() {
  const { data: session } = useSession();
  const pathname = usePathname();

  useEffect(() => {
    // Skip if already signed in, no client ID configured, or on admin pages
    if (session || !CLIENT_ID || pathname.startsWith("/admin")) return;

    let script: HTMLScriptElement | null = null;

    function init() {
      window.google?.accounts.id.initialize({
        client_id: CLIENT_ID!,
        callback: async (response: { credential: string }) => {
          await signIn.social({
            provider: "google",
            idToken: { token: response.credential },
            callbackURL: pathname,
          });
        },
        cancel_on_tap_outside: false,
        context: "signin",
      });
      window.google?.accounts.id.prompt();
    }

    if (window.google?.accounts) {
      // Script already loaded (e.g. navigated back)
      init();
    } else {
      script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = init;
      document.head.appendChild(script);
    }

    return () => {
      window.google?.accounts.id.cancel();
      if (script && document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, [session, pathname]);

  return null;
}
