import { API_BASE_URL } from "./api";

export function resolveUploadUrl(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^(?:https?:)?\/\//i.test(url) || /^(?:data|blob):/i.test(url)) return url;
  if (!url.startsWith("/uploads/")) return url;

  if (/^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return `${new URL(API_BASE_URL).origin}${url}`;
    } catch {
      return url;
    }
  }

  return url;
}
