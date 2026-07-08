"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Dialog } from "@/components/ui/dialog";
import { MagnifyingGlass, Graph, Upload, Sparkle, Cloud } from "@phosphor-icons/react";

export function WelcomeModal() {
  const [open, setOpen] = useState(false);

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
              Discover. <br />
              Map. <br />
              Export.
            </h2>
            <p className="text-primary-foreground/80 text-sm font-medium leading-relaxed max-w-[90%]">
              The fastest way to conduct a literature review and visualize
              citation networks.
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
              Let's get started
            </h3>
          </div>

          <div className="flex flex-col gap-6 w-full text-left mb-10">
            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <MagnifyingGlass className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  Search 250M+ Papers
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  AI-powered semantic search.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <Graph className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  Citation Networks
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  Visualize how papers connect.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <Upload className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  One-Click Exports
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  BibTeX, APA, MLA, and more.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4 transition-all">
              <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                <Cloud className="size-4" weight="bold" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-foreground mb-0.5">
                  Cloud Library
                </p>
                <p className="text-[13.5px] text-muted-foreground leading-snug">
                  Sign in to sync your library across devices.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-full rounded-xl bg-primary px-4 py-3.5 text-[15px] font-bold text-primary-foreground shadow-lg hover:shadow-xl hover:bg-primary/90 transition-all duration-200 hover:-translate-y-0.5 mt-auto"
          >
            Explore EzyCite
          </button>
          <p className="text-center text-[12px] text-muted-foreground mt-2">
            Free forever · No credit card · No paywall
          </p>
        </div>
      </div>
    </Dialog>
  );
}
