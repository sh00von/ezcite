/**
 * Publication-year colour scale, shared by the citation graph, its legends and
 * the year dots on paper rows. Year is ordered data, so it uses one hue from
 * light (older) to strong (newer) — see --year-1…6 in globals.css, which are
 * stepped separately for light and dark mode. "Saved paper" is an identity,
 * not a year, so it gets the distinct --saved accent.
 */
const BANDS: { min: number; label: string; color: string }[] = [
  { min: 2020, label: "2020+", color: "var(--year-6)" },
  { min: 2015, label: "2015–19", color: "var(--year-5)" },
  { min: 2010, label: "2010–14", color: "var(--year-4)" },
  { min: 2000, label: "2000–09", color: "var(--year-3)" },
  { min: 1990, label: "1990–99", color: "var(--year-2)" },
  { min: 1900, label: "Pre-1990", color: "var(--year-1)" },
];

export const SAVED_COLOR = "var(--saved)";
const UNKNOWN_COLOR = "var(--year-unknown)";

export function yearColor(year: number | undefined | null): string {
  if (!year || year < 1900) return UNKNOWN_COLOR;
  return BANDS.find((b) => year >= b.min)?.color ?? UNKNOWN_COLOR;
}

export function nodeColor(year: number, isSeed: boolean): string {
  return isSeed ? SAVED_COLOR : yearColor(year);
}

/** Legend entries: saved first, then newest → oldest. */
export const YEAR_LEGEND: { label: string; color: string }[] = [
  { label: "Saved paper", color: SAVED_COLOR },
  ...BANDS.map(({ label, color }) => ({ label, color })),
];
