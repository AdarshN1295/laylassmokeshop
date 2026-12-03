import policyDrafts from "../src/lib/policyDrafts.json";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import StoreHeader from "../src/components/StoreHeader.jsx";
import ProductRichText from "../src/lib/ProductRichText.jsx";
import { API_BASE_URL } from "../src/lib/catalog.js";
import { policies } from "../src/lib/policies.js";

export default function Policy() {
  const { slug } = useParams();
  const policy = policies.find(item => item.slug === slug);
  const [content, setContent] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/website-content/policies`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Unable to load policies");
        const value = typeof data.content === "string" ? JSON.parse(data.content) : data.content;
        setContent(value || {}); setError("");
      }).catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);
  const section = policy ? content[policy.key] || policyDrafts[policy.key] : null;
  const published = section && !section.hidden && typeof section.content === "string" && section.content.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  const title = policy ? section?.hidden ? policy.title : section?.heading || policy.title : slug ? "Policy not found" : "Store Policies";
  useEffect(() => { const previous = document.title; document.title = `${title} | Layla's Smoke Shop`; return () => { document.title = previous; }; }, [title]);
  return <div className="min-h-screen bg-[#050e1b] text-white [font-family:Barlow,Arial,sans-serif]"><StoreHeader /><div className="mx-auto w-[90%] max-w-[1180px] py-10 sm:py-14"><nav aria-label="Breadcrumb" className="mb-6 flex gap-3 text-xs text-[#9bb3c9]"><Link to="/">Home</Link><span>/</span><Link to="/policy">Policies</Link>{slug && <><span>/</span><span aria-current="page">{policy?.title || "Not found"}</span></>}</nav><h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{title}</h1><div className="grid items-start gap-7 md:grid-cols-[240px_1fr]"><nav aria-label="Store policies" className="flex flex-col gap-2 rounded-xl border border-solid border-[#21374b] bg-[#0b1928] p-4">{policies.map(item => <Link key={item.key} to={`/policies/${item.slug}`} aria-current={item.key === policy?.key ? "page" : undefined} className={`rounded-lg px-3 py-3 text-sm no-underline transition-colors hover:text-[#57dfd8] ${item.key === policy?.key ? "bg-[#57dfd8]/10 text-[#57dfd8]" : "text-[#a8bbce]"}`}>{item.title}</Link>)}</nav><article className="min-w-0 rounded-xl border border-solid border-[#21374b] bg-[#0b1928] p-6 text-sm leading-7 text-[#c2cfde] sm:p-8">{loading ? <p role="status">Loading policies...</p> : error ? <div role="alert"><p>{error}</p><button type="button" onClick={() => { setLoading(true); setRetry(value => value + 1); }} className="rounded border border-solid border-[#30495f] bg-transparent px-4 py-2 text-[#57dfd8]">Retry</button></div> : !slug ? <p>Select a policy to view its published details. For questions, <Link to="/pages/contact" className="text-[#57dfd8] underline">contact our team</Link>.</p> : !policy ? <p>This policy does not exist. Choose a policy from the menu.</p> : published ? <>{section.draft && <p className="mb-6 rounded-lg border border-solid border-[#805f28] bg-[#30250f] p-4 text-xs text-[#e6c67a]">Draft for store review. These details require approval before live ordering.</p>}<ProductRichText value={section.content} /></> : <p>This policy is not currently published. Please <Link to="/pages/contact" className="text-[#57dfd8] underline">contact our team</Link> for details.</p>}</article></div></div></div>;
}
