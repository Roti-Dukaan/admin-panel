import { API_BASE_URL } from "@/lib/env";

const CDN_HOST =
  /(?:cloudfront\.net|\.s3\.(?:ap-south-1|ap-south-2)\.amazonaws\.com)/i;

export function isCatalogCdnUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    return CDN_HOST.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

export function resolveCatalogImageUrl(url?: string | null): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (/^https?:\/\//.test(trimmed)) {
    if (isCatalogCdnUrl(trimmed)) return trimmed;
    // Legacy/private bucket URLs — same proxy as mobile (readable in admin without bucket ACLs).
    if (
      /(?:prod-roti-dukaan|dev-dukaan|roti-dukaan-assets)\.s3\./i.test(trimmed) ||
      trimmed.includes("/api/v1/media/image")
    ) {
      const base = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
      if (trimmed.includes("/media/image?")) return trimmed;
      return `${base}/api/v1/media/image?url=${encodeURIComponent(trimmed)}`;
    }
    return trimmed;
  }
  return `${API_BASE_URL}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}
