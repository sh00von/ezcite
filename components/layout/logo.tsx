import { cn } from "@/lib/utils";

export function Logo({ className, showCite = true }: { className?: string; showCite?: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={showCite ? "0 0 154 52" : "0 0 100 52"}
      fill="none"
      role="img"
      aria-label={showCite ? "EzyCite" : "Ezy"}
      className={cn("w-auto h-full", className)}
    >
      <g strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        {/* Letter 'E' uses the theme's primary color (purple/light-purple) */}
        <path d="M 33.5 13 H 18.5 V 37 H 33.5" className="stroke-primary" />
        <path d="M 18.5 25 H 30.5" className="stroke-primary" />

        {/* Letters 'z' and 'y' use the theme's foreground color (dark gray in light mode, white in dark mode) */}
        <path d="M 41.5 13 H 57.5 L 41.5 37 H 57.5" className="stroke-foreground" />
        <path d="M 65.5 13 L 73.5 29" className="stroke-foreground" />
        <path d="M 81.5 13 L 65.5 45" className="stroke-foreground" />
      </g>

      {showCite && (
        <g strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="stroke-foreground opacity-80">
          {/* Letter 'C' */}
          <path d="M 103 13 H 92 V 37 H 103" />
          
          {/* Letter 'i' */}
          <path d="M 110 23 V 37" />
          <path d="M 110 13 V 13.1" />

          {/* Letter 't' */}
          <path d="M 118 15 V 37" />
          <path d="M 114 23 H 122" />

          {/* Letter 'e' */}
          <path d="M 127 30 H 137 V 23 H 127 V 37 H 137" />
        </g>
      )}
    </svg>
  );
}
