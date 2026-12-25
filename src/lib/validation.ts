const ALLOWED_PREFIXES = ["https://", "http://", "mailto:"] as const;

export function isAllowedUrl(url: string): boolean {
  const trimmed = url.trim();
  return ALLOWED_PREFIXES.some((prefix) => trimmed.toLowerCase().startsWith(prefix));
}

export function validateLinkFields(input: {
  title?: unknown;
  url?: unknown;
  group?: unknown;
}): { ok: true; title: string; url: string; group: string } | { ok: false; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const url = typeof input.url === "string" ? input.url.trim() : "";
  const group = typeof input.group === "string" ? input.group.trim() : "";

  if (!title) {
    return { ok: false, error: "Title is required." };
  }
  if (!url) {
    return { ok: false, error: "URL is required." };
  }
  if (!isAllowedUrl(url)) {
    return { ok: false, error: "URL must start with https://, http://, or mailto:." };
  }
  if (!group) {
    return { ok: false, error: "Group is required." };
  }
  return { ok: true, title, url, group };
}

export function tapLabel(clicks: number): string {
  if (clicks === 1) return "1 tap";
  return `${clicks} taps`;
}
