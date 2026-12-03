import NewsletterForm from "./NewsletterForm.jsx";
import { useWebsiteContent, cmsText, cmsImage, cmsList, cmsHidden } from "../lib/websiteContent.js";
import { policies } from "../lib/policies.js";
import { Link } from "react-router-dom";

const currentYear = new Date().getFullYear();

export default function StoreFooter() {
  useWebsiteContent("utility");
  

  return <footer className="border-0 border-t border-solid border-[#1b2b3e] bg-[#030b13] text-[#a8bbce] [font-family:Barlow,Arial,sans-serif] [&_*]:box-border [&_a]:no-underline" hidden={cmsHidden("utility", "footer")}>
    <div className="mx-auto grid w-[90%] max-w-[1180px] gap-9 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
      <div><Link to={cmsText("utility", "footer.url-1")} aria-label="Layla's Smoke Shop home"><img src={cmsImage("utility", "header.image-5")} alt={cmsText("utility", "footer.text-3")} className="mb-4 block h-[65px] w-[145px] object-contain" /></Link><p className="m-0 max-w-[290px] text-sm leading-7">{cmsText("utility", "footer.text-4")}</p><h2 className="mb-2 mt-5 text-sm font-semibold text-white">{cmsText("utility", "footer.newsletter-title")}</h2><NewsletterForm placeholder={cmsText("utility", "footer.newsletter-placeholder")} buttonText={cmsText("utility", "footer.newsletter-button")} formClassName="flex flex-wrap gap-2" inputClassName="min-w-0 flex-1 rounded-lg border border-solid border-[#2a4058] bg-[#0b1928] px-3 py-2 text-sm text-white" buttonClassName="rounded-lg border-0 bg-[#57dfd8] px-3 py-2 text-sm font-semibold text-[#05232d] disabled:opacity-50" statusClassName="mt-2 block text-xs leading-5 text-[#a8bbce]" /></div>
      {cmsList("utility", "footer-items-3").map(([heading, links]) => <nav key={heading} aria-label={`${heading} footer links`}><h2 className="m-0 mb-5 text-sm font-semibold uppercase tracking-wide text-white">{heading}</h2><ul className="m-0 flex list-none flex-col gap-3 p-0">{links.map(([label, to]) => <li key={label}><Link to={to} className="text-sm text-[#a8bbce] transition-colors hover:text-[#57dfd8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#57dfd8]">{label}</Link></li>)}</ul></nav>)}
    </div>
    <nav aria-label="Footer policies" className="mx-auto flex w-[90%] max-w-[1180px] flex-wrap gap-x-6 gap-y-3 pb-7">{policies.map(policy => <Link key={policy.key} to={`/policies/${policy.slug}`} className="text-xs text-[#a8bbce] hover:text-[#57dfd8]">{policy.title}</Link>)}</nav>
    <div className="border-0 border-t border-solid border-[#15283a]"><div className="mx-auto flex w-[90%] max-w-[1180px] flex-wrap items-center justify-between gap-3 py-5 text-xs text-[#7890a8]"><span>{cmsText("utility", "footer.text-5")}{currentYear}{cmsText("utility", "footer.text-6")}</span><Link to={cmsText("utility", "footer.url-7")} className="text-[#a8bbce] hover:text-[#57dfd8]">{cmsText("utility", "footer.text-8")}</Link></div></div>
  </footer>;
}
