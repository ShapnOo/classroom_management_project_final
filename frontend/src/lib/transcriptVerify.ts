/**
 * Extracts a normalized transcript verification code (SC-<ROLL>-<SIG>)
 * from either a raw verification number or a full scanned verification URL.
 */
export function extractTranscriptCode(rawValue: string): string {
  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return "";

  const urlMatch = trimmed.match(/\/verify\/transcript\/([^/?#]+)/i);
  if (urlMatch?.[1]) {
    try {
      return decodeURIComponent(urlMatch[1]).trim().toUpperCase();
    } catch {
      return urlMatch[1].trim().toUpperCase();
    }
  }

  return trimmed.toUpperCase();
}

export function isValidTranscriptCodeFormat(code: string): boolean {
  const normalized = extractTranscriptCode(code);
  const parts = normalized.split("-");
  return parts.length >= 3 && parts[0] === "SC" && parts[parts.length - 1].length >= 6;
}
