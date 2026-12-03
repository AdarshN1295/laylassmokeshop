import { useWebsiteContent, cmsText, cmsImage, cmsList, cmsHidden } from "../lib/websiteContent.js";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import { useShopping } from "../lib/useShopping.js";
import { syncShopping } from "../lib/shoppingStore.js";



function Icon({ path }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
}
export default function StoreHeader({ overlay = false }) {
  const navigate = useNavigate();
  const searchDialog = useRef(null);
  const [productQuery, setProductQuery] = useState('');
  useWebsiteContent("utility");
  const links = cmsList("utility", "links");
  const categories = cmsList("utility", "categories");

  const { count: cartCount, saved, error: shoppingError } = useShopping();
  const [open, setOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(0);
  const [categorySearch, setCategorySearch] = useState("");
  const header = useRef(null);
  const categoryButton = useRef(null);
  const menuButton = useRef(null);
  function closeMenus() { setOpen(false); setCategoriesOpen(false); }
  useEffect(() => {
    function dismiss(event) { if (!header.current?.contains(event.target)) closeMenus(); }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  const searchIcon = <Icon path="m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0" />;
  return (
    <><dialog ref={searchDialog} aria-label="Search products" onClick={event => { if(event.target === searchDialog.current) searchDialog.current.close(); }} className="w-[92vw] max-w-lg rounded-2xl border border-[#30495f] bg-[#081b2a] p-5 text-white backdrop:bg-black/70"><form onSubmit={event => { event.preventDefault(); const query=productQuery.trim(); if(!query)return; searchDialog.current.close(); navigate(`/collections/all?search=${encodeURIComponent(query)}`); }}><div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-xl">Search products</h2><button type="button" aria-label="Close search" onClick={() => searchDialog.current.close()}>Close</button></div><label htmlFor="store-product-search">Product, brand, category or SKU</label><input autoFocus id="store-product-search" type="search" required maxLength={200} value={productQuery} onChange={event => setProductQuery(event.target.value)} className="my-3 block w-full min-w-0 rounded-lg border border-[#30495f] bg-[#061725] p-3 text-white"/><button type="submit" className="rounded-lg bg-[#57dfd8] px-5 py-3 text-[#05232d]">Search</button></form></dialog><div className="flex min-h-8 items-center justify-center gap-3 bg-[#031722] px-4 py-2 text-center text-[11px] text-[#bfd1e0] [font-family:Barlow,Arial,sans-serif]"><span>{cmsText("utility", "header.text-1")}</span><Link to={cmsText("utility", "header.url-2")} className="text-[#57dfd8] no-underline hover:underline">{cmsText("utility", "header.text-3")}</Link></div><header ref={header} onMouseLeave={() => { if (window.matchMedia("(min-width: 1280px)").matches) setCategoriesOpen(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setCategoriesOpen(false); }} onKeyDown={event => { if (event.key === "Escape") { if (categoriesOpen) { setCategoriesOpen(false); categoryButton.current?.focus(); } else { setOpen(false); menuButton.current?.focus(); } } }} className={`relative z-30 border-0 bg-transparent text-[#e3eaf5] [font-family:Barlow,Arial,sans-serif] [&_*]:box-border [&_a]:no-underline ${overlay ? "-mb-[86px]" : ""}`} hidden={cmsHidden("utility", "header")}>
      <div className="mx-auto flex min-h-[86px] w-[90%] max-w-[1280px] items-center justify-between gap-2 py-3 sm:gap-5">
        <Link to={cmsText("utility", "header.url-4")} aria-label="Layla's Smoke Shop home"><img src={cmsImage("utility", "header.image-5")} alt={cmsText("utility", "header.text-6")} className="block h-11 w-[82px] object-contain sm:h-[55px] sm:w-[125px]" /></Link>
        <nav id="store-navigation" aria-label="Main navigation" className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-125px)] overflow-y-auto overscroll-contain flex-col gap-1 rounded-b-xl border border-solid border-[#263e54] bg-[#070d18] p-4 shadow-xl xl:static xl:max-h-none xl:overflow-visible xl:flex xl:flex-row xl:items-center xl:gap-5 xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none`}>
          {links.map(([label, to]) => to === "/collections" ? (
            <div key={label} onMouseEnter={() => { if (window.matchMedia("(min-width: 1280px)").matches) setCategoriesOpen(true); }}>
              <button ref={categoryButton} type="button" aria-expanded={categoriesOpen} aria-controls="category-mega-menu" onClick={() => setCategoriesOpen(!categoriesOpen)} className={`flex items-center gap-2 border-0 border-b-2 border-solid bg-transparent px-2 py-2 text-sm font-semibold uppercase focus-visible:outline-2 focus-visible:outline-[#00e7e8] ${categoriesOpen ? "border-[#00edbb] text-white" : "border-transparent text-[#c6d5e5] hover:text-[#00e7e8]"}`}>{cmsText("utility", "header.text-7")}<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" className={categoriesOpen ? "rotate-180" : ""} aria-hidden="true"><path d="m3 4.5 3 3 3-3" /></svg>
              </button>
              <div id="category-mega-menu" inert={!categoriesOpen} aria-hidden={!categoriesOpen} className={`${categoriesOpen ? "visible max-h-[65vh] translate-y-0 opacity-100 xl:max-h-[75vh]" : "invisible max-h-0 -translate-y-2 overflow-hidden opacity-0"} overflow-y-auto rounded-2xl border border-solid border-white/10 bg-[#091321]/95 shadow-[0_24px_80px_#0008] backdrop-blur-xl transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none xl:absolute xl:inset-x-[5%] xl:top-full xl:mx-auto xl:max-w-[1120px]`}>
                <div className="flex flex-col xl:flex-row">
                  <div className="flex gap-2 overflow-x-auto border-0 border-b border-solid border-white/10 p-4 xl:w-64 xl:shrink-0 xl:flex-col xl:border-b-0 xl:border-r xl:p-5" role="group" aria-label="Category groups">
                    {categories.map(([heading, items], index) => <button key={heading} type="button" aria-pressed={activeCategory === index && !categorySearch} onMouseEnter={() => { setActiveCategory(index); setCategorySearch(""); }} onFocus={() => { setActiveCategory(index); setCategorySearch(""); }} onClick={() => { setActiveCategory(index); setCategorySearch(""); }} className={`flex shrink-0 items-center justify-between gap-4 rounded-xl border-0 px-4 py-3 text-left text-sm transition-colors ${activeCategory === index && !categorySearch ? "bg-[#00e7e8]/10 text-[#67f3e8]" : "bg-transparent text-[#9caec4] hover:bg-white/5 hover:text-white"}`}><span>{heading}</span><span className="text-xs opacity-50">{items.length}</span></button>)}
                  </div>
                  <div className="min-w-0 flex-1 p-5 xl:p-8">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                      <div><p className="m-0 mb-1 text-[10px] uppercase tracking-[0.22em] text-[#57dfd8]">{cmsText("utility", "header.text-8")}</p><h2 className="m-0 text-2xl font-semibold text-white">{categorySearch ? "Search categories" : (categories[activeCategory] || ["Categories", []])[0]}</h2></div>
                      <input type="search" aria-label="Search categories" placeholder={cmsText("utility", "header.text-9")} value={categorySearch} onChange={event => setCategorySearch(event.target.value)} className="w-full rounded-lg border border-solid border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-[#57dfd8] sm:w-52" />
                    </div>
                    <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                      {(categorySearch ? categories.flatMap(([, items]) => items).filter(item => item.toLowerCase().includes(categorySearch.toLowerCase())) : (categories[activeCategory] || ["Categories", []])[1]).map(item => <Link key={item} to={`/collections/all?category=${encodeURIComponent(item)}`} onClick={closeMenus} className="group relative flex min-h-12 items-center justify-between gap-4 py-3 text-sm text-[#aebed0] transition-colors duration-200 hover:text-[#57dfd8] focus-visible:text-[#57dfd8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#57dfd8] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-[#57dfd8]/60 after:transition-transform after:duration-300 hover:after:scale-x-100 focus-visible:after:scale-x-100 motion-reduce:after:transition-none"><span className="transition-transform duration-200 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none">{item}</span><span aria-hidden="true" className="-translate-x-2 text-[#57dfd8] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transform-none">{cmsText("utility", "header.text-10")}</span></Link>)}
                    </div>
                    {categorySearch && !categories.some(([, items]) => items.some(item => item.toLowerCase().includes(categorySearch.toLowerCase()))) && <p role="status" className="text-sm text-[#9caec4]">{cmsText("utility", "header.text-11")}</p>}
                    <Link to={cmsText("utility", "header.url-12")} onClick={closeMenus} className="mt-6 inline-flex text-xs font-semibold text-[#57dfd8] hover:text-white">{cmsText("utility", "header.text-13")}</Link>
                  </div>
                </div>
              </div>
            </div>
          ) : <NavLink key={label} to={to} end onMouseEnter={() => setCategoriesOpen(false)} onClick={closeMenus} className={({ isActive }) => `flex items-center gap-1 rounded px-2 py-2 text-sm font-semibold uppercase hover:text-[#00e7e8] focus-visible:outline-2 focus-visible:outline-[#00e7e8] ${isActive ? "text-[#00e7e8]" : "text-[#c6d5e5]"}`}>{label}</NavLink>)}
        </nav>
        <div className="store-header-actions flex items-center gap-0 sm:gap-3">
          <Link to="/wishlist" aria-label={`Wishlist, ${saved.length} saved products`} className="relative text-inherit"><Icon path="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8" />{saved.length > 0 && <span className="absolute -right-2 -top-2 text-[10px] text-[#57dfd8]">{saved.length}</span>}</Link>
          <button type="button" onClick={() => { closeMenus(); searchDialog.current.showModal(); }} aria-label="Search products" className="border-0 bg-transparent p-0 text-inherit">{searchIcon}</button>
          <Link to="/account" aria-label="My account" className="text-inherit"><Icon path="M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0" /></Link>
          <Link to="/cart" aria-label="Cart" className="relative text-inherit"><Icon path="M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01" />{cartCount > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-[#00e7e8] px-1 text-[10px] text-[#03212b]">{cartCount}</span>}</Link>
          <button ref={menuButton} type="button" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="store-navigation" onClick={() => { setOpen(!open); setCategoriesOpen(false); }}  className="border-0 bg-transparent p-0 text-inherit xl:hidden"><Icon path={open ? "M6 6l12 12M6 18 18 6" : "M3 6h18M3 12h18M3 18h18"} /></button>
        </div>
      </div>
      {shoppingError && <div role="alert" className="absolute inset-x-0 top-full bg-[#381d2a] px-5 py-3 text-sm text-[#ffb2c1]">{shoppingError} <button onClick={() => syncShopping().catch(() => {})} className="ml-3 border-0 bg-transparent text-white underline">{cmsText("utility", "header.text-15")}</button></div>}
    </header></>
  );
}
