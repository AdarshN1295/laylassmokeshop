import { useEffect, useSyncExternalStore } from "react";
import schema from "../../../shared/websiteContentSchema.json";
import { API_BASE_URL } from "./catalog.js";

const records = new Map();
const listeners = new Map();
const pending = new Map();
const empty = Object.freeze({ content: {}, loading: true, error: "" });
function snapshot(section) { return records.get(section) || empty; }
function notify(section, value) { records.set(section, value); listeners.get(section)?.forEach(fn => fn()); }
export async function loadWebsiteContent(section) {
  if (pending.has(section)) return pending.get(section);
  const task = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/website-content/${encodeURIComponent(section)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error("Unable to load website content.");
      const content = typeof data.content === "string" ? JSON.parse(data.content) : data.content;
      notify(section, { content: content && typeof content === "object" && !Array.isArray(content) ? content : {}, loading: false, error: "" });
    } catch (error) {
      notify(section, { ...snapshot(section), loading: false, error: error.message });
    }
  })().finally(() => pending.delete(section));
  pending.set(section, task);
  return task;
}
export function useWebsiteContent(section) {
  const state = useSyncExternalStore(fn => {
    if (!listeners.has(section)) listeners.set(section, new Set());
    listeners.get(section).add(fn);
    return () => listeners.get(section)?.delete(fn);
  }, () => snapshot(section), () => empty);
  useEffect(() => {
    loadWebsiteContent(section);
    const refresh = () => loadWebsiteContent(section);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [section]);
  return state;
}
function fieldDefault(section, key) {
  for (const group of schema.pages[section]?.groups || []) {
    const field = group.fields.find(item => item.key === key);
    if (field) return field.default;
  }
  return "";
}
export function safeWebsiteUrl(value, fallback = "") {
  if (typeof value !== "string") return fallback;
  const text = value.trim();
  if (!text) return "";
  if (/^(https?:|mailto:|tel:|#)/i.test(text) || (text.startsWith("/") && !text.startsWith("//") && !text.includes("\\"))) return text;
  return fallback;
}
export function cmsText(section, key) {
  const fields = snapshot(section).content.fields || {};
  const value = Object.hasOwn(fields, key) ? fields[key] : fieldDefault(section, key);
  const definition = schema.pages[section]?.groups.flatMap(group => group.fields).find(field => field.key === key);
  return definition?.type === "url" ? safeWebsiteUrl(value) : typeof value === "string" ? value : "";
}
export function cmsNumber(section, key) {
  const fields = snapshot(section).content.fields || {};
  const value = Object.hasOwn(fields, key) ? fields[key] : fieldDefault(section, key);
  return Number.isFinite(value) ? value : Number(fieldDefault(section, key)) || 0;
}
export function cmsImage(section, key) {
  const fields = snapshot(section).content.fields || {};
  const value = Object.hasOwn(fields, key) ? fields[key] : fieldDefault(section, key);
  return imageUrl(value);
}
function imageUrl(value) {
  let url = safeWebsiteUrl(typeof value === "string" ? value : value?.url || "");
  if (url.startsWith("/uploads/") && /^https?:/.test(API_BASE_URL)) url = new URL(url, API_BASE_URL).href;
  return url;
}
function resolveImages(value) {
  if (Array.isArray(value)) return value.map(resolveImages);
  if (value && typeof value === "object") {
    if (Object.keys(value).every(key => key === "url")) return imageUrl(value);
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, resolveImages(entry)]));
  }
  return value;
}
export function cmsListDefault(section, key) {
  return schema.pages[section]?.lists.find(item => item.key === key)?.default ?? [];
}
export function cmsList(section, key) {
  const lists = snapshot(section).content.lists || {};
  const fallback = schema.pages[section]?.lists.find(item => item.key === key)?.default;
  const value = Object.hasOwn(lists, key) ? lists[key] : fallback ?? [];
  if (Array.isArray(fallback) && !Array.isArray(value)) return resolveImages(fallback);
  if (fallback && !Array.isArray(fallback) && typeof fallback === "object" && (!value || typeof value !== "object" || Array.isArray(value))) return resolveImages(fallback);
  return resolveImages(value);
}
export function cmsHidden(section, key) { return snapshot(section).content.hidden?.[key] === true; }
