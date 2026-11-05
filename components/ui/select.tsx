"use client";

import { CaretDown, Check } from "@phosphor-icons/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  /** Optional muted text shown on the right of the option (e.g. a count). */
  hint?: string;
}

interface SelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  /** Classes for the trigger button. */
  className?: string;
  /** Which side the menu aligns to. */
  align?: "left" | "right";
  placeholder?: string;
}

/**
 * Lightweight popover dropdown styled like the boolean/semantic menu — no Radix.
 */
export function Select({
  value,
  options,
  onChange,
  className,
  align = "left",
  placeholder = "Select",
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-1.5 rounded-md bg-muted/40 px-3 py-1.5 text-[13px] font-medium text-foreground transition hover:bg-muted",
          className,
        )}
      >
        <span className="truncate">{current?.label ?? placeholder}</span>
        <CaretDown className="size-3.5 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className={cn(
              "absolute z-50 mt-2 min-w-[190px] rounded-xl border border-border bg-card p-1.5 shadow-overlay",
              align === "right" ? "right-0" : "left-0",
            )}
          >
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-muted"
              >
                <span
                  className={cn(
                    "text-sm text-foreground",
                    o.value === value && "font-semibold",
                  )}
                >
                  {o.label}
                  {o.hint && (
                    <span className="ml-1.5 text-[12px] font-normal text-muted-foreground tabular-nums">
                      {o.hint}
                    </span>
                  )}
                </span>
                {o.value === value && (
                  <Check className="size-4 shrink-0 text-primary" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
