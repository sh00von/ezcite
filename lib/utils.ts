import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Only permit network links from metadata imported from external sources. */
export function safeExternalUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * OpenAlex returns DOIs as full URLs ("https://doi.org/10.x/y") while BibTeX
 * imports usually hold the bare form ("10.x/y"). Normalise to the bare DOI.
 */
export function bareDoi(doi?: string | null): string {
  if (!doi) return "";
  return doi.trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "");
}

/** Canonical https://doi.org/… link for a DOI in either form, or undefined. */
export function doiUrl(doi?: string | null): string | undefined {
  const bare = bareDoi(doi);
  return bare ? `https://doi.org/${bare}` : undefined;
}
