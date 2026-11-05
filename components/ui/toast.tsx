"use client";

import { CheckCircle, Info, WarningCircle, X } from "@phosphor-icons/react";
import { createContext, useCallback, useContext, useState } from "react";

type ToastVariant = "success" | "error" | "info";

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface Toast {
  id: string;
  message: string;
  variant: ToastVariant;
  action?: ToastAction;
}

interface ToastOptions {
  action?: ToastAction;
  duration?: number;
}

interface ToastCtx {
  toast: (message: string, variant?: ToastVariant, options?: ToastOptions) => void;
}

const Ctx = createContext<ToastCtx>({ toast: () => {} });

const ICONS = {
  success: CheckCircle,
  error: WarningCircle,
  info: Info,
} as const;

const COLORS = {
  success: "text-emerald-600",
  error: "text-destructive",
  info: "text-foreground",
} as const;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback(
    (message: string, variant: ToastVariant = "info", options?: ToastOptions) => {
      const id = crypto.randomUUID();
      setToasts((t) => {
        const next = [...t, { id, message, variant, action: options?.action }];
        return next.slice(-4);
      });
      setTimeout(() => {
        setToasts((t) => t.filter((x) => x.id !== id));
      }, options?.duration ?? 3200);
    },
    [],
  );

  function dismiss(id: string) {
    setToasts((t) => t.filter((x) => x.id !== id));
  }

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[200] flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => {
          const Icon = ICONS[t.variant];
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-overlay animate-in slide-in-from-bottom-2 fade-in duration-200"
            >
              <Icon
                weight="fill"
                className={`size-4 shrink-0 ${COLORS[t.variant]}`}
              />
              <span className="flex-1 text-sm text-foreground">{t.message}</span>
              {t.action && (
                <button
                  type="button"
                  onClick={() => { t.action!.onClick(); dismiss(t.id); }}
                  className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-[12px] font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="shrink-0 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  return useContext(Ctx).toast;
}
