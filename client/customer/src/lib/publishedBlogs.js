import { useEffect, useState } from "react";
import { API_BASE_URL } from "./catalog.js";
export function normalizeBlog(row) {
  return { ...row, category: row.category || "Stories", date: row.publishedAt || "", minutes: Number(row.readingMinutes) || 1,
    image: row.coverImage?.startsWith("/uploads/") && /^https?:/.test(API_BASE_URL) ? new URL(row.coverImage, API_BASE_URL).href : row.coverImage };
}
async function readBlog(path, signal) {
  let response;
  try { response = await fetch(`${API_BASE_URL}/blog/public/${path}`, { signal, cache: "no-store" }); }
  catch (error) { if (error.name === "AbortError") throw error; throw new Error("Unable to reach the store. Please try again."); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) { const error = new Error(data?.message || "Unable to load articles."); error.status = response.status; throw error; }
  return data.body;
}
export async function fetchPublishedBlogs(signal) {
  const rows = await readBlog("list", signal);
  if (!Array.isArray(rows)) throw new Error("Unable to load articles.");
  return rows.map(normalizeBlog);
}
export async function fetchPublishedBlog(slug, signal) { return normalizeBlog(await readBlog(encodeURIComponent(slug), signal)); }
export function usePublishedBlogs() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ articles: [], loading: true, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    let version = 0;
    const refresh = () => {
      const current = ++version;
      fetchPublishedBlogs(controller.signal).then(articles => { if (current === version) setState({ articles, loading: false, error: "" }); })
        .catch(error => { if (error.name !== "AbortError" && current === version) setState({ articles: [], loading: false, error: error.message }); });
    };
    refresh(); window.addEventListener("focus", refresh);
    return () => { controller.abort(); window.removeEventListener("focus", refresh); };
  }, [attempt]);
  return { ...state, retry: () => { setState({ articles: [], loading: true, error: "" }); setAttempt(value => value + 1); } };
}
export function usePublishedBlog(slug) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ slug: "", post: null, loading: true, error: "", status: null });
  useEffect(() => {
    const controller = new AbortController();
    let version = 0;
    const refresh = () => {
      const current = ++version;
      fetchPublishedBlog(slug, controller.signal).then(post => { if (current === version) setState({ slug, post, loading: false, error: "", status: 200 }); })
        .catch(error => { if (error.name !== "AbortError" && current === version) setState({ slug, post: null, loading: false, error: error.message, status: error.status }); });
    };
    refresh(); window.addEventListener("focus", refresh);
    return () => { controller.abort(); window.removeEventListener("focus", refresh); };
  }, [slug, attempt]);
  return { ...(state.slug === slug ? state : { post: null, loading: true, error: "" }), retry: () => { setState({ slug, post: null, loading: true, error: "" }); setAttempt(value => value + 1); } };
}
export function blogPath(post) { return `/blogs/${encodeURIComponent(post.slug)}`; }
