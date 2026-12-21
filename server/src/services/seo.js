// Everything search engines and link previews read from a storefront page:
// title, description, keywords, canonical link, social tags and schema.org
// data. The server writes it into the HTML it sends (crawlers for link
// previews never run JavaScript) and /api/seo hands the same data to the
// storefront when a visitor moves between pages.

const pool = require("../config/db");
const schema = require("../config/websiteContentSchema.json");
const { normalizeUploadUrl } = require("./uploadPathResolver");

const SITE_NAME = "Layla's Smoke Shop";
const DEFAULT_ORIGIN = "https://laylas.info";
const DEFAULT_IMAGE = { path: "/og-image.jpg", alt: "Layla's Smoke Shop in Columbus, Ohio" };
const POLICIES = {
    "shipping-policy": ["shipping", "Shipping Policy", "How delivery, store pickup, rates and timing work for orders from Layla's Smoke Shop in Columbus, Ohio."],
    "refund-policy": ["returns", "Returns, Refunds & Cancellations", "How to ask for a return, refund or cancellation on an order from Layla's Smoke Shop in Columbus, Ohio."],
    "privacy-policy": ["privacy", "Privacy Policy", "What information Layla's Smoke Shop collects when you use our website, and how that information is used."],
    "terms-of-service": ["terms", "Terms of Service", "The terms that apply when you browse, create an account or order from Layla's Smoke Shop online."],
    "age-verification": ["age", "Age Verification Policy", "Age requirements and identity checks for buying tobacco and vape products from Layla's Smoke Shop."],
};
const PAGES = {
    "/collections/all": {
        title: "Shop Vapes, Hookah & Tobacco", crumb: "Products", type: "CollectionPage",
        description: "Browse vapes, hookah, tobacco, rolling essentials, grinders and accessories at Layla's Smoke Shop in Columbus, Ohio. See prices and current stock.",
        keywords: "buy vapes Columbus Ohio, hookah, tobacco, rolling papers, grinders, smoke shop accessories",
    },
    "/pages/about-us": {
        title: "About Our Columbus, OH Store", crumb: "About Us", type: "AboutPage",
        description: "Meet Layla's Smoke Shop, a local, independent smoke shop in Columbus, Ohio. Read our story, what we value and how to visit the store.",
        keywords: "about Layla's Smoke Shop, local smoke shop Columbus, independent smoke shop Ohio",
    },
    "/pages/contact": {
        title: "Contact, Store Hours & Directions", crumb: "Contact", type: "ContactPage",
        description: "Contact Layla's Smoke Shop in Columbus, Ohio. Send us a message, check our store hours and get directions to the shop.",
        keywords: "Layla's Smoke Shop contact, smoke shop hours Columbus, smoke shop near Summit St, smoke shop directions",
    },
    "/blogs": {
        title: "Blog: Guides, Tips & Stories", crumb: "Blogs", type: "Blog",
        description: "Product guides, tips and stories from the team at Layla's Smoke Shop in Columbus, Ohio.",
        keywords: "smoke shop blog, vape guides, hookah tips, smoking accessories guide",
    },
    "/faq": {
        title: "FAQs: Orders, Pickup & Returns", crumb: "FAQs", type: "FAQPage",
        description: "Answers to common questions about orders, store pickup, delivery, returns and products at Layla's Smoke Shop in Columbus, Ohio.",
        keywords: "Layla's Smoke Shop FAQ, smoke shop pickup, smoke shop delivery, smoke shop returns",
    },
    "/policy": {
        title: "Store Policies", crumb: "Policies", type: "WebPage",
        description: "Read the shipping, returns, privacy, terms of service and age verification policies for Layla's Smoke Shop.",
        keywords: "Layla's Smoke Shop policies, shipping policy, return policy, age verification",
    },
};
// Several addresses open the same page; only the one on the right is indexed.
const ALIASES = {
    "/collections": "/collections/all",
    "/about": "/pages/about-us",
    "/contact": "/pages/contact",
    "/blogs/laylas-blogs": "/blogs",
};
const PRIVATE_PAGES = {
    "/cart": "Your Cart", "/wishlist": "Your Wishlist", "/checkout": "Checkout", "/checkout/payment": "Payment",
    "/login": "Sign In", "/account": "Your Account", "/product": "Product",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function parseJson(value, fallback) {
    if (value == null) return fallback;
    if (typeof value !== "string") return value;
    try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };
function plainText(value) {
    return (Array.isArray(value) ? value.join(". ") : String(value || ""))
        .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]*>/g, " ")
        .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (_, name) => {
            if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? " ";
            const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
            return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
        })
        .replace(/\s+/g, " ")
        .trim();
}

function shorten(text, limit = 155) {
    if (text.length <= limit) return text;
    return `${text.slice(0, limit - 1).replace(/\s+\S*$/, "").replace(/[\s,.;:–—-]+$/, "")}…`;
}

function isoDate(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined;
}

// published_at is a date without a time, so it must not shift by time zone.
function isoDay(value) {
    if (!value) return undefined;
    if (value instanceof Date) {
        return [value.getFullYear(), value.getMonth() + 1, value.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
    }
    return String(value).slice(0, 10);
}

function siteOrigin() {
    try {
        const url = new URL(process.env.STOREFRONT_URL);
        const placeholder = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname) || url.hostname.endsWith("your-domain.com");
        if (/^https?:$/.test(url.protocol) && !placeholder) return url.origin;
    } catch { /* Not configured: use the live domain. */ }
    return DEFAULT_ORIGIN;
}

function absolute(value) {
    const url = typeof value === "string" ? value : value?.url;
    if (!url) return null;
    if (/^https?:\/\//i.test(url)) return url;
    return url.startsWith("/") && !url.startsWith("//") ? siteOrigin() + normalizeUploadUrl(url) : null;
}

/* ------------------------------------------------------------------ */
/* Store data                                                          */
/* ------------------------------------------------------------------ */

async function savedContent(section) {
    const result = await pool.query("SELECT data FROM website_content WHERE section = $1", [section]);
    return parseJson(result.rows[0]?.data, {});
}

function contentList(section, saved, key) {
    const fallback = schema.pages[section].lists.find((list) => list.key === key).default;
    const value = saved.lists?.[key];
    if (Array.isArray(fallback)) return Array.isArray(value) ? value : fallback;
    return { ...fallback, ...value };
}

function rowTags(row) {
    const tags = parseJson(row.tags, []);
    return Array.isArray(tags) ? tags.filter((tag) => typeof tag === "string" && tag.trim()) : [];
}

function productImages(row) {
    const images = parseJson(row.images, []);
    return Array.isArray(images) ? images.map(absolute).filter(Boolean) : [];
}

const productUrl = (row) => `${siteOrigin()}/product/${encodeURIComponent(row.handle || row.id)}`;
const categoryPath = (name) => `/collections/all?category=${encodeURIComponent(name)}`;
const isInStock = (row) => ![false, 0, "0"].includes(row.available) && (row.quantity == null || Number(row.quantity) > 0);

function postalAddress(address) {
    const match = String(address).match(/^(.+),\s*([^,]+),\s*([A-Z]{2})\s+(\d{5}(?:-\d{4})?)(?:,.*)?$/);
    if (!match) return String(address);
    return { "@type": "PostalAddress", streetAddress: match[1], addressLocality: match[2], addressRegion: match[3], postalCode: match[4], addressCountry: "US" };
}

// Only states hours that are unambiguous, e.g. "Every day: 9 AM - 12 AM".
function openingHours(text) {
    const match = String(text).match(/^\s*(?:every\s*day|daily|7 days a week)\s*:?\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\s*$/i);
    if (!match) return undefined;
    const time = (hour, minute, half) => `${String((Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0)).padStart(2, "0")}:${minute || "00"}`;
    return {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: time(match[1], match[2], match[3]),
        closes: time(match[4], match[5], match[6]),
    };
}

async function storeInfo() {
    const [utility, contact] = await Promise.all([savedContent("utility"), savedContent("contact-us")]);
    // The default social links point at instagram.com itself, not at a profile.
    const profiles = contentList("contact-us", contact, "ct-store-items-3").map((row) => row?.[2]).filter((link) => {
        try {
            const url = new URL(link);
            return url.protocol === "https:" && url.pathname.length > 1;
        } catch { return false; }
    });
    return { details: contentList("utility", utility, "storeDetails"), profiles };
}

/* ------------------------------------------------------------------ */
/* Schema.org building blocks                                          */
/* ------------------------------------------------------------------ */

const organizationId = () => ({ "@id": `${siteOrigin()}/#organization` });

function businessNodes({ details, profiles }, categories) {
    const origin = siteOrigin();
    const shared = {
        name: details.name || SITE_NAME,
        url: `${origin}/`,
        logo: `${origin}/logo-512.png`,
        telephone: details.phone || undefined,
        email: details.email || undefined,
        address: postalAddress(details.address),
        sameAs: profiles.length ? profiles : undefined,
    };
    return [
        { "@type": "Organization", ...organizationId(), ...shared },
        {
            "@type": "Store",
            "@id": `${origin}/#store`,
            ...shared,
            description: "Independent smoke shop in Columbus, Ohio selling vapes, hookah, tobacco, rolling essentials and accessories.",
            image: [origin + DEFAULT_IMAGE.path],
            parentOrganization: organizationId(),
            hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(details.address)}`,
            openingHoursSpecification: openingHours(details.hours),
            currenciesAccepted: "USD",
            hasOfferCatalog: categories?.length ? {
                "@type": "OfferCatalog",
                name: "Products",
                itemListElement: categories.map((name) => ({ "@type": "OfferCatalog", name, url: origin + categoryPath(name) })),
            } : undefined,
        },
    ];
}

function websiteNode() {
    const origin = siteOrigin();
    return {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        url: `${origin}/`,
        name: SITE_NAME,
        inLanguage: "en-US",
        publisher: organizationId(),
        potentialAction: {
            "@type": "SearchAction",
            target: { "@type": "EntryPoint", urlTemplate: `${origin}/collections/all?search={search_term_string}` },
            "query-input": "required name=search_term_string",
        },
    };
}

function breadcrumbs(items) {
    return {
        "@type": "BreadcrumbList",
        itemListElement: [["Home", "/"], ...items].map(([name, path], index) => ({
            "@type": "ListItem", position: index + 1, name, item: siteOrigin() + path,
        })),
    };
}

function productList(rows, name) {
    return {
        "@type": "ItemList",
        name,
        numberOfItems: rows.length,
        itemListElement: rows.map((row, index) => ({ "@type": "ListItem", position: index + 1, name: row.title, url: productUrl(row) })),
    };
}

async function activeProducts() {
    const result = await pool.query("SELECT id, title, handle, tags FROM products WHERE status = 'active' ORDER BY created_at DESC, id");
    return result.rows.map((row) => ({ ...row, tags: rowTags(row) }));
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

const hiddenPage = (title, status = 200) => ({ status, title, description: `${title} at ${SITE_NAME}.`, noindex: true });

async function homePage() {
    const [home, store, products, { selectGridProducts }] = await Promise.all([
        savedContent("homepage"), storeInfo(), activeProducts(), import("./homepageProducts.mjs"),
    ]);
    const hidden = home.hidden || {};
    const categories = hidden.collections ? [] : contentList("homepage", home, "categories").map((row) => row?.[0]).filter(Boolean);
    const grid = hidden.arrivals ? [] : selectGridProducts(products, contentList("homepage", home, "gridProducts"));
    const origin = siteOrigin();
    const fullTitle = `${SITE_NAME} | Vape & Tobacco Shop in Columbus, OH`;
    return {
        fullTitle,
        description: "Shop vapes, hookah, tobacco, rolling essentials and accessories at Layla's Smoke Shop in Columbus, Ohio. Browse online or visit us on Summit St.",
        keywords: "smoke shop Columbus Ohio, vape shop Columbus, tobacco shop near me, hookah Columbus, rolling papers, grinders, Layla's Smoke Shop",
        canonical: "/",
        graph: [
            websiteNode(),
            ...businessNodes(store, categories),
            {
                "@type": "WebPage",
                "@id": `${origin}/#webpage`,
                url: `${origin}/`,
                name: fullTitle,
                isPartOf: { "@id": `${origin}/#website` },
                about: { "@id": `${origin}/#store` },
                primaryImageOfPage: origin + DEFAULT_IMAGE.path,
                inLanguage: "en-US",
            },
            ...(grid.length ? [productList(grid, "Featured products")] : []),
        ],
    };
}

async function collectionPage(query) {
    const base = PAGES["/collections/all"];
    const products = await activeProducts();
    const search = (query.get("search") || "").trim();
    const wanted = (query.get("category") || "").trim().toLowerCase();
    // Only real categories get a page of their own in search results.
    const category = wanted && products.flatMap((row) => row.tags.slice(0, 2)).find((tag) => tag.trim().toLowerCase() === wanted);
    if (!category) {
        return {
            ...base,
            canonical: "/collections/all",
            noindex: Boolean(search || wanted),
            graph: [
                { "@type": base.type, name: base.title, url: `${siteOrigin()}/collections/all`, mainEntity: productList(products.slice(0, 30), "Products") },
                breadcrumbs([[base.crumb, "/collections/all"]]),
            ],
        };
    }
    const path = categoryPath(category);
    const matching = products.filter((row) => row.tags.slice(0, 2).includes(category));
    return {
        title: `${category[0].toUpperCase()}${category.slice(1)} in Columbus, OH`,
        description: shorten(`Shop ${category} at ${SITE_NAME} in Columbus, Ohio. Browse our current selection, compare prices and check what is in stock today.`),
        keywords: `${category}, ${category} Columbus Ohio, buy ${category}, smoke shop Columbus`,
        canonical: path,
        noindex: Boolean(search),
        graph: [
            { "@type": "CollectionPage", name: category, url: siteOrigin() + path, mainEntity: productList(matching.slice(0, 30), category) },
            breadcrumbs([[base.crumb, "/collections/all"], [category, path]]),
        ],
    };
}

async function productPage(slug) {
    const result = await pool.query("SELECT * FROM products WHERE status = 'active' AND (handle = $1 OR id = $2)", [slug, slug]);
    const row = result.rows.find((item) => item.handle === slug) || result.rows[0];
    if (!row) return hiddenPage("Product Not Found", 404);
    const [reviews, variants] = await Promise.all([
        pool.query("SELECT COUNT(*) AS total, AVG(rating) AS average FROM reviews WHERE product_id = $1 AND status = 'approved'", [row.id]),
        pool.query("SELECT selling_price FROM product_variants WHERE product_id = $1", [row.id]),
    ]);

    const images = productImages(row);
    const category = rowTags(row)[0];
    const brand = plainText(row.vendor);
    const price = Number(row.selling_price) || 0;
    const url = productUrl(row);
    const path = url.slice(siteOrigin().length);
    const summary = plainText(parseJson(row.description, row.description)) || plainText(row.tagline);
    const buyText = `Buy ${row.title}${brand ? ` by ${brand}` : ""} at ${SITE_NAME} in Columbus, Ohio${price ? ` for $${price.toFixed(2)}` : ""}. Check current stock and pickup options.`;
    const description = shorten(summary.length >= 50 ? summary : buyText);

    const prices = variants.rows.map((variant) => Number(variant.selling_price)).filter((value) => value > 0);
    const offer = {
        url,
        priceCurrency: "USD",
        itemCondition: "https://schema.org/NewCondition",
        availability: `https://schema.org/${isInStock(row) ? "InStock" : "OutOfStock"}`,
        seller: organizationId(),
    };
    let offers;
    if (prices.length) {
        offers = { "@type": "AggregateOffer", ...offer, lowPrice: Math.min(...prices).toFixed(2), highPrice: Math.max(...prices).toFixed(2), offerCount: prices.length };
    } else if (price) {
        offers = { "@type": "Offer", ...offer, price: price.toFixed(2) };
    }
    const total = Number(reviews.rows[0]?.total) || 0;

    return {
        title: row.title,
        description,
        canonical: path,
        ogType: "product",
        keywords: [...new Set([row.title, brand, ...rowTags(row), "Columbus Ohio smoke shop"].filter(Boolean))].join(", "),
        image: images[0] && { url: images[0], alt: row.title },
        graph: [
            {
                "@type": "Product",
                "@id": `${url}#product`,
                name: row.title,
                url,
                description: summary ? shorten(summary, 5000) : description,
                image: images.length ? images : undefined,
                sku: row.sku || undefined,
                category: category || undefined,
                brand: brand ? { "@type": "Brand", name: brand } : undefined,
                offers,
                aggregateRating: total ? {
                    "@type": "AggregateRating", ratingValue: Number(Number(reviews.rows[0].average).toFixed(1)), reviewCount: total, bestRating: 5, worstRating: 1,
                } : undefined,
            },
            breadcrumbs([["Products", "/collections/all"], ...(category ? [[category, categoryPath(category)]] : []), [row.title, path]]),
        ],
    };
}

const LIVE_POSTS = "status IN ('published', 'scheduled') AND published_at <= CURRENT_DATE";

async function blogPage(slug) {
    const result = await pool.query(`SELECT * FROM blog_posts WHERE slug = $1 AND ${LIVE_POSTS}`, [slug]);
    const row = result.rows[0];
    if (!row) return hiddenPage("Article Not Found", 404);
    const path = `/blogs/${encodeURIComponent(row.slug)}`;
    const url = siteOrigin() + path;
    const image = absolute(row.cover_image);
    const description = plainText(row.meta_description) || shorten(plainText(row.excerpt) || plainText(row.content) || row.title);
    const tags = rowTags(row);
    const published = isoDay(row.published_at);
    return {
        title: row.meta_title || row.title,
        description,
        canonical: path,
        ogType: "article",
        keywords: [...new Set([...tags, row.category, "smoke shop blog"].filter(Boolean))].join(", "),
        image: image && { url: image, alt: row.cover_alt || row.title },
        extraMeta: [["article:published_time", published], ["article:modified_time", isoDate(row.updated_at)]],
        graph: [
            {
                "@type": "BlogPosting",
                headline: shorten(row.title, 110),
                description,
                url,
                mainEntityOfPage: url,
                image: [image || siteOrigin() + DEFAULT_IMAGE.path],
                datePublished: published,
                dateModified: isoDate(row.updated_at),
                author: row.author ? { "@type": "Person", name: row.author } : organizationId(),
                publisher: organizationId(),
                articleSection: row.category || undefined,
                keywords: tags.length ? tags.join(", ") : undefined,
            },
            breadcrumbs([["Blogs", "/blogs"], [row.title, path]]),
        ],
    };
}

async function policyPage(slug) {
    const policy = Object.hasOwn(POLICIES, slug) ? POLICIES[slug] : null;
    if (!policy) return hiddenPage("Policy Not Found", 404);
    const [key, name, description] = policy;
    const saved = (await savedContent("policies"))[key];
    const title = (!saved?.hidden && plainText(saved?.heading)) || name;
    const path = `/policies/${slug}`;
    return {
        title,
        description,
        canonical: path,
        noindex: Boolean(saved?.hidden),
        keywords: `${name}, ${SITE_NAME}`,
        graph: [{ "@type": "WebPage", name: title, url: siteOrigin() + path }, breadcrumbs([["Policies", "/policy"], [title, path]])],
    };
}

async function standardPage(path) {
    const page = PAGES[path];
    const main = { "@type": page.type, name: page.title, url: siteOrigin() + path };
    const extra = [];
    if (path === "/faq") {
        const faq = await savedContent("faqs");
        const questions = faq.hidden?.["section-3"] ? [] : contentList("faqs", faq, "questions").filter((item) => item?.question && item.answer);
        if (questions.length) {
            main.mainEntity = questions.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } }));
        } else {
            main["@type"] = "WebPage";
        }
    } else if (path === "/pages/contact" || path === "/pages/about-us") {
        main.mainEntity = { "@id": `${siteOrigin()}/#store` };
        extra.push(...businessNodes(await storeInfo()));
    } else if (path === "/blogs") {
        main.publisher = organizationId();
    }
    return { ...page, canonical: path, graph: [main, ...extra, breadcrumbs([[page.crumb, path]])] };
}

function resolvePage(path, query) {
    if (path === "/") return homePage();
    if (path === "/collections/all") return collectionPage(query);
    if (Object.hasOwn(PAGES, path)) return standardPage(path);
    if (Object.hasOwn(PRIVATE_PAGES, path)) return hiddenPage(PRIVATE_PAGES[path]);
    const [, section, slug, extra] = path.split("/");
    if (slug && extra === undefined) {
        if (section === "product") return productPage(slug);
        if (section === "blogs") return blogPage(slug);
        if (section === "policies" || section === "policy") return policyPage(slug);
        if (section === "orders") return hiddenPage("Your Order");
    }
    return hiddenPage("Page Not Found", 404);
}

/* ------------------------------------------------------------------ */
/* Output                                                              */
/* ------------------------------------------------------------------ */

/** Returns { status, title, tags: [{ tag, attrs, text? }] } for a site path. */
async function pageHead(requestPath, search = "") {
    let path;
    try { path = decodeURIComponent(requestPath); } catch { path = "/not-found"; }
    path = path.replace(/\/+$/, "") || "/";
    if (Object.hasOwn(ALIASES, path)) path = ALIASES[path];

    let page;
    try {
        page = await resolvePage(path, new URLSearchParams(search));
    } catch (error) {
        // A failed lookup must never take the shop down or delist a page.
        console.error("[seo] Unable to build page details:", error);
        page = { title: "Smoke Shop in Columbus, Ohio", description: PAGES["/collections/all"].description };
    }

    const origin = siteOrigin();
    const title = page.fullTitle || (page.title.includes("Layla") ? page.title : `${page.title} | ${SITE_NAME}`);
    const image = page.image || { url: origin + DEFAULT_IMAGE.path, alt: DEFAULT_IMAGE.alt, width: 1200, height: 630 };
    const tags = [];
    const meta = (kind, name, content) => {
        if (content) tags.push({ tag: "meta", attrs: { [kind]: name, content: String(content) } });
    };
    meta("name", "description", page.description);
    meta("name", "keywords", page.keywords);
    meta("name", "robots", page.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1");
    if (page.canonical && !page.noindex) tags.push({ tag: "link", attrs: { rel: "canonical", href: origin + page.canonical } });
    meta("property", "og:type", page.ogType || "website");
    meta("property", "og:site_name", SITE_NAME);
    meta("property", "og:locale", "en_US");
    meta("property", "og:title", title);
    meta("property", "og:description", page.description);
    if (page.canonical) meta("property", "og:url", origin + page.canonical);
    meta("property", "og:image", image.url);
    meta("property", "og:image:width", image.width);
    meta("property", "og:image:height", image.height);
    meta("property", "og:image:alt", image.alt);
    for (const [name, content] of page.extraMeta || []) meta("property", name, content);
    meta("name", "twitter:card", "summary_large_image");
    meta("name", "twitter:title", title);
    meta("name", "twitter:description", page.description);
    meta("name", "twitter:image", image.url);
    meta("name", "twitter:image:alt", image.alt);
    if (page.graph && !page.noindex) {
        const graph = [...page.graph];
        // Pages that refer to the shop by @id must also say who that is.
        if (!graph.some((node) => node["@type"] === "Organization")) {
            graph.push({ "@type": "Organization", ...organizationId(), name: SITE_NAME, url: `${origin}/`, logo: `${origin}/logo-512.png` });
        }
        // "<" is escaped so that no product text can close the script tag.
        const text = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
        tags.push({ tag: "script", attrs: { type: "application/ld+json" }, text });
    }
    return { status: page.status || 200, title, tags };
}

const escapeHtml = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Swaps the template's default tags (between the seo comments) for the page's own. */
function renderHead(html, head) {
    const tags = head.tags.map(({ tag, attrs, text }) => {
        const open = `<${tag} data-seo ${Object.entries(attrs).map(([name, value]) => `${name}="${escapeHtml(value)}"`).join(" ")}>`;
        return tag === "script" ? `${open}${text}</script>` : open;
    });
    const lines = ["<!--seo:start-->", `<title>${escapeHtml(head.title)}</title>`, ...tags, '<meta name="seo-ready" content="1">', "<!--seo:end-->"];
    return html.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, () => lines.join("\n    "));
}

async function sitemapXml() {
    const [products, posts, policies] = await Promise.all([
        pool.query("SELECT id, title, handle, tags, images, updated_at FROM products WHERE status = 'active' ORDER BY created_at DESC, id"),
        pool.query(`SELECT slug, updated_at FROM blog_posts WHERE ${LIVE_POSTS} ORDER BY published_at DESC`),
        savedContent("policies"),
    ]);
    const origin = siteOrigin();
    const categories = [...new Set(products.rows.map((row) => rowTags(row)[0]).filter(Boolean))];
    const entries = [
        ...["/", ...Object.keys(PAGES)].map((path) => ({ url: origin + path })),
        ...Object.entries(POLICIES).filter(([, [key]]) => !policies[key]?.hidden).map(([slug]) => ({ url: `${origin}/policies/${slug}` })),
        ...categories.map((name) => ({ url: origin + categoryPath(name) })),
        ...products.rows.map((row) => ({ url: productUrl(row), updated: isoDate(row.updated_at), images: productImages(row).slice(0, 10) })),
        ...posts.rows.map((row) => ({ url: `${origin}/blogs/${encodeURIComponent(row.slug)}`, updated: isoDate(row.updated_at) })),
    ].slice(0, 50000);
    const body = entries.map(({ url, updated, images = [] }) => [
        `  <url><loc>${escapeHtml(url)}</loc>`,
        updated ? `<lastmod>${updated}</lastmod>` : "",
        ...images.map((image) => `<image:image><image:loc>${escapeHtml(image)}</image:loc></image:image>`),
        "</url>",
    ].join(""));
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
        ...body,
        "</urlset>",
        "",
    ].join("\n");
}

// Private pages stay crawlable so that search engines can see their "noindex".
const robotsTxt = () => `User-agent: *\nAllow: /\nDisallow: /api/admin/\n\nSitemap: ${siteOrigin()}/sitemap.xml\n`;

module.exports = { pageHead, renderHead, sitemapXml, robotsTxt, openingHours, postalAddress };
