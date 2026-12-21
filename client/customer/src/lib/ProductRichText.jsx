import { API_BASE_URL } from "./catalog.js";
import { createElement } from "react";

// Rebuild only supported formatting; never insert stored HTML into the page.
const allowed = new Set(["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "h2", "h3", "blockquote", "a", "span", "hr", "img"]);
export default function ProductRichText({ value, empty = "No information available.", imageAlt = "", underTitle = false }) {
  if (Array.isArray(value)) return value.length ? <ul>{value.map((text, index) => <li key={index}>{String(text)}</li>)}</ul> : <p>{empty}</p>;
  if (!value || !String(value).replace(/<[^>]*>/g, "").trim()) return <p>{empty}</p>;
  const doc = new DOMParser().parseFromString(String(value), "text/html");
  // Directly under a page title, text that starts at h3 would skip a level.
  const promote = underTitle && !doc.querySelector("h1, h2");
  function render(node, key) {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1) return null;
    const source = node.tagName.toLowerCase();
    const promoted = promote && source === "h3";
    const tag = source === "h1" || promoted ? "h2" : source; // the page title is the only h1
    if (["script", "style", "iframe", "object", "embed", "svg", "math"].includes(tag)) return null;
    const children = Array.from(node.childNodes).map((child, index) => render(child, index));
    if (!allowed.has(tag)) return children;
    const props = { key };
    if (promoted) props.className = "text-[1.17em] font-semibold";
    if (tag === "a") {
      const href = node.getAttribute("href") || "";
      if (/^(https?:|mailto:|tel:|\/|#)/i.test(href) && !href.startsWith("//")) props.href = href;
      props.rel = "noopener noreferrer";
    }
    if (tag === "img") {
      const src = node.getAttribute("src") || "";
      if (!/^(https?:|\/uploads\/)/i.test(src) || src.startsWith("//")) return null;
      props.src = src.startsWith("/uploads/") && /^https?:/.test(API_BASE_URL) ? new URL(src, API_BASE_URL).href : src;
      props.alt = node.getAttribute("alt") || imageAlt;
      props.loading = "lazy";
      props.className = "max-w-full h-auto rounded-lg";
    }
    const align = node.style.textAlign;
    if (["left", "right", "center", "justify"].includes(align)) props.style = { textAlign: align };
    return createElement(tag, props, ...(["br", "hr", "img"].includes(tag) ? [] : children));
  }
  return <div className="whitespace-pre-line [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_p]:mb-3 [&_h2]:mb-3 [&_h3]:font-semibold">{Array.from(doc.body.childNodes).map(render)}</div>;
}
