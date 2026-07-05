/** Parsed fields from a single BibTeX entry */
export interface BibtexEntry {
  type: string;
  key: string;
  title?: string;
  author?: string;
  year?: string;
  doi?: string;
  journal?: string;
  booktitle?: string;
  url?: string;
}

/**
 * Extract the value of a BibTeX field, handling nested braces and quotes.
 * Returns the plain string value with outer braces/quotes stripped.
 */
function extractValue(raw: string): string {
  raw = raw.trim();

  // Quoted string: "..."
  if (raw.startsWith('"') && raw.endsWith('"')) {
    return raw.slice(1, -1).trim();
  }

  // Brace-wrapped: {...} — handle nested braces
  if (raw.startsWith("{")) {
    let depth = 0;
    let end = -1;
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === "{") depth++;
      else if (raw[i] === "}") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end !== -1) return raw.slice(1, end).trim();
  }

  // Bare number (e.g. year = 2023)
  if (/^\d+$/.test(raw)) return raw;

  return raw;
}

/**
 * Parse a BibTeX string and return an array of entries.
 * Skips @string, @preamble, @comment blocks.
 */
export function parseBibtex(input: string): BibtexEntry[] {
  const entries: BibtexEntry[] = [];

  // Find balanced brace blocks
  let i = 0;
  while (i < input.length) {
    const atIdx = input.indexOf("@", i);
    if (atIdx === -1) break;

    // Read the entry type
    const typeMatch = /^@(\w+)\s*\{/i.exec(input.slice(atIdx));
    if (!typeMatch) {
      i = atIdx + 1;
      continue;
    }

    const entryType = typeMatch[1].toLowerCase();
    const braceStart = atIdx + typeMatch[0].length - 1;

    // Skip non-entry blocks
    if (["string", "preamble", "comment"].includes(entryType)) {
      i = braceStart + 1;
      continue;
    }

    // Find the matching closing brace
    let depth = 0;
    let braceEnd = -1;
    for (let j = braceStart; j < input.length; j++) {
      if (input[j] === "{") depth++;
      else if (input[j] === "}") {
        depth--;
        if (depth === 0) {
          braceEnd = j;
          break;
        }
      }
    }

    if (braceEnd === -1) break;

    const body = input.slice(braceStart + 1, braceEnd);
    i = braceEnd + 1;

    // First token before first comma is the cite key
    const commaIdx = body.indexOf(",");
    if (commaIdx === -1) continue;
    const citeKey = body.slice(0, commaIdx).trim();

    // Parse field = value pairs from the rest
    const fieldStr = body.slice(commaIdx + 1);
    const fields: Record<string, string> = {};

    // Tokenise field by field — each field: name = value ,?
    let fi = 0;
    while (fi < fieldStr.length) {
      // Skip whitespace/commas
      while (fi < fieldStr.length && /[\s,]/.test(fieldStr[fi])) fi++;
      if (fi >= fieldStr.length) break;

      // Read field name up to '='
      const eqIdx = fieldStr.indexOf("=", fi);
      if (eqIdx === -1) break;
      const fieldName = fieldStr.slice(fi, eqIdx).trim().toLowerCase();
      fi = eqIdx + 1;

      // Skip whitespace
      while (fi < fieldStr.length && fieldStr[fi] === " ") fi++;

      // Read value — could be {...}, "...", or bare token
      let valueRaw = "";
      if (fieldStr[fi] === "{") {
        let d = 0;
        let end = fi;
        for (let k = fi; k < fieldStr.length; k++) {
          if (fieldStr[k] === "{") d++;
          else if (fieldStr[k] === "}") {
            d--;
            if (d === 0) {
              end = k;
              break;
            }
          }
        }
        valueRaw = fieldStr.slice(fi, end + 1);
        fi = end + 1;
      } else if (fieldStr[fi] === '"') {
        const closeQ = fieldStr.indexOf('"', fi + 1);
        if (closeQ === -1) break;
        valueRaw = fieldStr.slice(fi, closeQ + 1);
        fi = closeQ + 1;
      } else {
        // Bare value — read until comma or end
        const commaOrEnd = fieldStr.indexOf(",", fi);
        valueRaw =
          commaOrEnd === -1
            ? fieldStr.slice(fi)
            : fieldStr.slice(fi, commaOrEnd);
        fi = commaOrEnd === -1 ? fieldStr.length : commaOrEnd;
      }

      fields[fieldName] = extractValue(valueRaw);
    }

    // Strip LaTeX noise from title/author fields
    const clean = (s?: string) =>
      s
        ?.replace(/\\[a-zA-Z]+\{([^}]*)\}/g, "$1") // \cmd{...} → content
        .replace(/[{}\\]/g, "")
        .trim();

    entries.push({
      type: entryType,
      key: citeKey,
      title: clean(fields.title),
      author: clean(fields.author),
      year: fields.year,
      doi: fields.doi?.trim().replace(/^https?:\/\/doi\.org\//i, ""),
      journal: clean(fields.journal ?? fields.booktitle),
      url: fields.url,
    });
  }

  return entries;
}
