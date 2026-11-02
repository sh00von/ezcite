"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { toggle } = useTheme();

  // The icon follows the `dark` class on <html> (set before hydration by
  // ThemeScript) rather than React state, so server and client markup match.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors duration-150"
    >
      <Sun weight="bold" className="size-4 hidden dark:block" />
      <Moon weight="bold" className="size-4 dark:hidden" />
    </button>
  );
}
