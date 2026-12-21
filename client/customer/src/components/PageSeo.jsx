import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { API_BASE_URL } from "../lib/catalog.js";

// The server writes each page's title, description, canonical link and schema
// into the first HTML. This swaps them when the visitor moves to another page.
export default function PageSeo() {
  const { pathname, search } = useLocation();
  const path = pathname + search;
  const servedPath = useRef(document.querySelector('meta[name="seo-ready"]') ? path : null);
  useEffect(() => {
    if (servedPath.current === path) return;
    servedPath.current = null;
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/seo?path=${encodeURIComponent(path)}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Unable to load page details.")))
      .then((head) => {
        if (controller.signal.aborted) return;
        document.title = head.title;
        document.head.querySelectorAll("[data-seo]").forEach((element) => element.remove());
        for (const { tag, attrs, text } of head.tags) {
          const element = document.createElement(tag);
          element.setAttribute("data-seo", "");
          for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
          if (text) element.textContent = text;
          document.head.append(element);
        }
      })
      .catch(() => { /* The page still works with the previous details. */ });
    return () => controller.abort();
  }, [path]);
  return null;
}
