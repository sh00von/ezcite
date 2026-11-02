"use client";

import { WarningCircle } from "@phosphor-icons/react";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { Dialog } from "./dialog";

interface PromptOptions {
  title: string;
  description?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
}

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
}

interface DialogCtx {
  prompt: (opts: PromptOptions) => Promise<string | null>;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const Ctx = createContext<DialogCtx>({
  prompt: async () => null,
  confirm: async () => false,
});

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [promptState, setPromptState] = useState<PromptOptions | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const [value, setValue] = useState("");
  const promptResolve = useRef<(v: string | null) => void>(() => {});
  const confirmResolve = useRef<(v: boolean) => void>(() => {});

  const prompt = useCallback((opts: PromptOptions) => {
    setValue(opts.defaultValue ?? "");
    setPromptState(opts);
    return new Promise<string | null>((resolve) => {
      promptResolve.current = resolve;
    });
  }, []);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setConfirmState(opts);
    return new Promise<boolean>((resolve) => {
      confirmResolve.current = resolve;
    });
  }, []);

  function resolvePrompt(v: string | null) {
    promptResolve.current(v);
    setPromptState(null);
  }

  function resolveConfirm(v: boolean) {
    confirmResolve.current(v);
    setConfirmState(null);
  }

  return (
    <Ctx.Provider value={{ prompt, confirm }}>
      {children}

      {/* Prompt dialog */}
      <Dialog
        open={!!promptState}
        onClose={() => resolvePrompt(null)}
        title={promptState?.title}
        description={promptState?.description}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) resolvePrompt(value.trim());
          }}
        >
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={promptState?.placeholder}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 transition"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => resolvePrompt(null)}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!value.trim()}
              className="rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              {promptState?.confirmLabel ?? "Create"}
            </button>
          </div>
        </form>
      </Dialog>

      {/* Confirm dialog */}
      <Dialog open={!!confirmState} onClose={() => resolveConfirm(false)}>
        <div className="flex gap-3">
          {confirmState?.destructive && (
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-destructive/10">
              <WarningCircle
                weight="fill"
                className="size-5 text-destructive"
              />
            </div>
          )}
          <div className="flex-1">
            <h2 className="text-base font-semibold text-foreground">
              {confirmState?.title}
            </h2>
            {confirmState?.description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {confirmState.description}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => resolveConfirm(false)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => resolveConfirm(true)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  confirmState?.destructive
                    ? "bg-destructive text-background hover:bg-destructive/90"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
                }`}
              >
                {confirmState?.confirmLabel ?? "Confirm"}
              </button>
            </div>
          </div>
        </div>
      </Dialog>
    </Ctx.Provider>
  );
}

export function useDialogs() {
  return useContext(Ctx);
}
