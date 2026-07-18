"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Dialog } from "@/components/ui/dialog";
import {
  MagnifyingGlass,
  Graph,
  Upload,
  Sparkle,
  Cloud,
} from "@phosphor-icons/react";

export function WelcomeModal() {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasSeen = localStorage.getItem("EzyCite:hasSeenWelcome");
    if (!hasSeen) {
      const timer = setTimeout(() => {
        setOpen(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  function handleClose() {
    setOpen(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("EzyCite:hasSeenWelcome", "true");
    }
  }

  function startResearch() {
    const query = topic.trim();
    handleClose();
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : "/search");
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      className="max-w-3xl overflow-hidden p-0 border-0 shadow-2xl"
      contentClassName="p-0"
    >
      <div className="flex flex-col md:flex-row w-full bg-background rounded-2xl overflow-hidden min-h-[400px]">
        {/* Left Side: Vibrant Abstract Splash */}
        <div className="relative hidden md:flex flex-col justify-between w-2/5 p-8 bg-primary overflow-hidden text-primary-foreground">
          {/* Abstract background shapes */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-background/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-background/10 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4" />

          <div className="relative z-10 flex items-center gap-2 font-black text-2xl tracking-tighter text-primary-foreground drop-shadow-sm">
            <Sparkle weight="fill" className="text-primary-foreground/80" />
            EzyCite
          </div>

          <div className="relative z-10 mt-auto">
            <h2 className="text-3xl font-extrabold leading-[1.1] tracking-tight mb-4 text-primary-foreground">
              Find. <br />
              Understand. <br />
              Write.
            </h2>
            <p className="text-primary-foreground/80 text-sm font-medium leading-relaxed max-w-[90%]">
              A focused workspace for building a literature review you can
              trust.
            </p>
          </div>
        </div>

        {/* Right Side: Content & Features */}
        <div className="flex-1 p-8 sm:p-10 flex flex-col justify-center">
          <div className="flex justify-between items-center mb-8">
            <Image
              src="/logo.png"
              alt="EzyCite Logo"
              width={120}
              height={32}
              className="h-8 w-auto md:hidden"
            />
            <h3 className="hidden md:block text-2xl font-bold tracking-tight text-foreground">
              Start a research project
            </h3>
          </div>

          <div className="flex flex-col gap-6 w-full text-left mb-10">
            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <MagnifyingGlass className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  1. Find your starting point
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  Search by topic, title, author, DOI, or OpenAlex ID.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <Graph className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  2. Build a reading list
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  Save the papers that matter into a named collection.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <Upload className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  3. Turn reading into writing
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  Add notes, synthesize themes, then export citations.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <Cloud className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  Your work stays organized
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  Sign in when you are ready to sync your library across
                  devices.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              startResearch();
            }}
            className="mt-auto"
          >
            <label
              htmlFor="research-topic"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              What are you researching?
            </label>
            <input
              id="research-topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="e.g. the impact of AI on education"
              className="w-full rounded-lg border border-input bg-background px-3 py-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <button
              type="submit"
              className="mt-3 w-full rounded-xl bg-primary px-4 py-3.5 text-[15px] font-bold text-primary-foreground shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-xl"
            >
              Start researching
            </button>
          </form>
          <p className="text-center text-[12px] text-muted-foreground mt-2">
            Free forever · No credit card · No paywall
          </p>
        </div>
      </div>
    </Dialog>
  );
}
