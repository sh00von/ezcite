import { cn } from "@/lib/utils";

export function Logo({ className, showCite = true }: { className?: string; showCite?: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={showCite ? "0 0 170 52" : "0 0 92 52"}
      fill="none"
      role="img"
      aria-label={showCite ? "EzyCite" : "Ezy"}
      className={cn("w-auto h-full", className)}
    >
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* ─── "Ezy" Section (Heavy Stroke Width: 8, ALL in theme's primary purple) ─── */}
        <g strokeWidth="8" className="stroke-primary">
          {/* Letter 'E' — custom rounded-back geometric style */}
          <path d="M 32 12 H 24 A 13 13 0 0 0 24 38 H 32" />
          <path d="M 24 25 H 30" />

          {/* Letter 'z' — modern sharp geometry */}
          <path d="M 38 22 H 50 L 38 38 H 50" />

          {/* Letter 'y' — custom descender sweep */}
          <path d="M 56 22 L 61 32" />
          <path d="M 68 22 L 58 42 A 5 5 0 0 1 50 44" />
        </g>

        {/* ─── "Cite" Section (Lighter Stroke Width: 6, in contrast color) ─── */}
        {showCite && (
          <g strokeWidth="6" className="stroke-foreground opacity-85">
            {/* Letter 'C' — matching the rounded geometry of the 'E' (shifted right by 10px) */}
            <path d="M 102 12 H 94 A 13 13 0 0 0 94 38 H 102" />
            
            {/* Letter 'i' — clean stem and matching dot (shifted right by 10px) */}
            <path d="M 110 22 V 38" />
            <path d="M 110 12 V 12.1" />

            {/* Letter 't' — sharp minimalist line (shifted right by 10px) */}
            <path d="M 120 14 V 38" />
            <path d="M 116 22 H 124" />

            {/* Letter 'e' — custom geometric loop (shifted right by 10px) */}
            <path d="M 138 30 H 148 A 8 8 0 0 0 140 22 H 138 A 8 8 0 0 0 138 38 H 148" />
          </g>
        )}
      </g>
    </svg>
  );
}
