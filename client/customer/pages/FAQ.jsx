import { useWebsiteContent, cmsText, cmsList, cmsHidden } from "../src/lib/websiteContent.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useState } from "react";
import { Link } from "react-router-dom";

// Editable FAQ content. Replace with store-approved answers or an API response later.

const container = "mx-auto w-[90%] max-w-[1180px]";
function Icon({ name, className = "h-5 w-5" }) {
  const paths = {
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    chevron: "m6 9 6 6 6-6",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    menu: "M3 6h18M3 12h18M3 18h18",
    close: "M6 6l12 12M6 18 18 6",
    message: "M3 3h18v14H8l-5 4V3",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  };
  return (
    <svg
      className={`${className} shrink-0`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export default function FAQ() {
  useWebsiteContent("faqs");
  const questions = cmsList("faqs", "questions");
  const categories = ["All questions", ...new Set(questions.map(item => item.category).filter(Boolean))];

  const [category, setCategory] = useState("All questions");
  const [query, setQuery] = useState("");
  const filtered = questions.filter(
    (item) =>
      (category === "All questions" || item.category === category) &&
      `${item.question} ${item.answer}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="min-h-screen overflow-hidden bg-[#060d18] text-[#f4f6fa] [font-family:Barlow,Arial,sans-serif] [line-height:1.5] [&_*]:box-border [&_a]:no-underline [&_button]:cursor-pointer [&_button]:[font-family:inherit] [&_input]:[font-family:inherit] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#00e7e8]">
      <StoreHeader />
      <section className="border-0 border-y border-solid border-[#172436] bg-[radial-gradient(ellipse_at_15%_0%,#30244855,transparent_60%),linear-gradient(110deg,#0b1324,#061723)]" hidden={cmsHidden("faqs", "section-2")}>
        <div className={`${container} py-9 sm:py-12`}>
          <nav
            aria-label="Breadcrumb"
            className="mb-7 flex items-center gap-3 text-[12px] text-[#8fa5bc]"
          >
            <Link to={cmsText("faqs", "section-2.url-1")} className="text-[#a8bed0] hover:text-[#00e7e8]">{cmsText("faqs", "section-2.text-2")}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{cmsText("faqs", "section-2.text-3")}</span>
          </nav>
          <p className="m-0 mb-2 text-[11px] font-semibold tracking-[2px] text-[#00e7e8]">{cmsText("faqs", "section-2.text-4")}</p>
          <h1 className="m-0 text-[46px] font-bold leading-[1.05] tracking-[1px] [font-family:'Barlow_Condensed',sans-serif] sm:text-[64px]">{cmsText("faqs", "section-2.text-5")}<span className="text-[#75e7ec]">{cmsText("faqs", "section-2.text-6")}</span>
          </h1>
          <p className="m-0 mt-4 max-w-[520px] text-[15px] text-[#aebdd0]">{cmsText("faqs", "section-2.text-7")}</p>
          <label className="mt-7 flex w-full max-w-[560px] items-center gap-3 rounded-lg border border-solid border-[#2b4157] bg-[#04111e] px-4 py-3.5 focus-within:border-[#00aebd]">
            <Icon name="search" className="h-5 w-5 text-[#80a9b9]" />
            <span className="sr-only">{cmsText("faqs", "section-2.text-8")}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={cmsText("faqs", "section-2.text-9")}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] text-white outline-none placeholder:text-[#75899f]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="flex border-0 bg-transparent p-0 text-[#9cb4c7]"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            )}
          </label>
        </div>
      </section>
      <section
        className={`${container} grid gap-8 py-9 md:grid-cols-[200px_minmax(0,1fr)] md:gap-12 md:py-12`}
        aria-label="Frequently asked questions"
       hidden={cmsHidden("faqs", "section-3")}>
        <aside hidden={cmsHidden("faqs", "aside")}>
          <h2 className="m-0 mb-4 text-[11px] font-semibold tracking-[1.5px] text-[#8299b0]">{cmsText("faqs", "aside.text-1")}</h2>
          <div
            role="group"
            aria-label="Question categories"
            className="flex gap-2 overflow-x-auto pb-2 md:flex-col md:overflow-visible"
          >
            {categories.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={`flex shrink-0 items-center justify-between gap-6 rounded-md border border-solid px-3.5 py-2.5 text-left text-[13px] transition-colors motion-reduce:transition-none ${category === item ? "border-[#116775] bg-[#0b2934] font-semibold text-[#6cf0ee]" : "border-transparent bg-transparent text-[#aabbd0] hover:bg-[#0d1b2b] hover:text-white"}`}
              >
                {item}
                <span
                  className={`hidden text-[10px] md:inline ${category === item ? "text-[#76c7cc]" : "text-[#587089]"}`}
                >
                  {item === "All questions"
                    ? questions.length
                    : questions.filter((question) => question.category === item)
                        .length}
                </span>
              </button>
            ))}
          </div>
        </aside>
        <div className="min-w-0">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="m-0 text-[25px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
              {query.trim()
                ? "Search results"
                : category === "All questions"
                  ? "A few things you might be wondering"
                  : category}
            </h2>
            <span className="shrink-0 text-[11px] text-[#8299b0]" role="status">
              {filtered.length} {filtered.length === 1 ? "answer" : "answers"}
            </span>
          </div>
          {filtered.length ? (
            <div className="overflow-hidden rounded-xl border border-solid border-[#24364a] bg-[#0b1522]">
              {filtered.map((item) => (
                <details
                  name="faq-answers"
                  key={item.id}
                  className="group border-0 border-b border-solid border-[#223247] last:border-b-0"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 px-5 py-5 text-[14px] font-medium text-[#e5ebf5] hover:text-[#73ebec] sm:px-6 [&::-webkit-details-marker]:hidden">
                    <span>{item.question}</span>
                    <Icon
                      name="chevron"
                      className="h-4 w-4 text-[#7197a9] transition-transform group-open:rotate-180 group-open:text-[#00e7e8] motion-reduce:transition-none"
                    />
                  </summary>
                  <div className="px-5 pb-6 sm:px-6">
                    <p className="m-0 max-w-[730px] text-[14px] leading-relaxed text-[#9fb1c7]">
                      {item.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#2d4359] px-6 py-12 text-center">
              <Icon
                name="search"
                className="mx-auto mb-4 h-7 w-7 text-[#64b9c7]"
              />
              <h3 className="m-0 text-lg font-semibold">{cmsText("faqs", "section-3.text-1")}</h3>
              <p className="m-0 mt-2 text-[14px] text-[#9fb1c7]">{cmsText("faqs", "section-3.text-2")}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("All questions");
                }}
                className="mt-5 rounded-md border border-solid border-[#1b6a76] bg-[#0b2934] px-4 py-2 text-[12px] font-medium text-[#71eded]"
              >{cmsText("faqs", "section-3.text-3")}</button>
            </div>
          )}
          <div className="mt-7 flex flex-col items-start gap-5 rounded-xl border border-solid border-[#213f51] bg-[#071b28] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b303b] text-[#00e7e8]">
                <Icon name="message" />
              </div>
              <div>
                <h3 className="m-0 text-[16px] font-semibold">{cmsText("faqs", "section-3.text-4")}</h3>
                <p className="m-0 mt-1 text-[13px] text-[#98b1c5]">{cmsText("faqs", "section-3.text-5")}</p>
              </div>
            </div>
            <Link
              to={cmsText("faqs", "section-3.url-6")}
              className="inline-flex shrink-0 items-center justify-center gap-3 rounded-md bg-[#00e7e8] px-5 py-2.5 text-[13px] font-semibold text-[#002d36] hover:bg-[#6af5ec]"
            >{cmsText("faqs", "section-3.text-7")}<Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
