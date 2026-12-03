// Blog data layer — talks to /api/blog/*, backed by the blog_posts table
// (server/migrations/20260820000000_blog_posts.js). Blogs.jsx and
// AddBlog.jsx only ever call the four functions below and handle their
// loading/error states, so this is the one file a backend change to this
// feature would touch.

import api, { errorMessage } from "../lib/api";

export const BLOG_STATUSES = ["draft", "published", "scheduled", "archived"];

export const BLOG_CATEGORIES = ["Vapes", "Hookah", "Tobacco", "Accessories", "Lifestyle", "Guides", "Stories"];

export function emptyBlog() {
    return {
        id: null,
        title: "",
        slug: "",
        excerpt: "",
        content: "",
        coverImage: "",
        coverAlt: "",
        author: "",
        category: "",
        tags: [],
        status: "draft",
        publishedAt: "",
        featured: false,
        readingMinutes: "",
        metaTitle: "",
        metaDescription: "",
    };
}

export function slugify(text) {
    return String(text || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-?)+/g, "");
}

/** Words per minute is a rough industry average — good enough for a badge. */
export function estimateReadingMinutes(html) {
    const words = String(html || "").replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean);
    return Math.max(1, Math.round(words.length / 200));
}

// Same scheme as get_unique_product_id() in AddProducts.jsx — an
// 11-digit random numeric id minted client-side and sent as part of the
// create payload, rather than left for the server to assign.
function get_unique_blog_id() {
    const blog_id = String(Math.floor(Math.random() * (99999999999 - 10000000000 + 1)) + 10000000000);
    return blog_id;
}

/* ------------------------------------------------------------------ */
/* The four calls the UI makes                                         */
/* ------------------------------------------------------------------ */

export async function listBlogs() {
    const { data } = await api.get("/blog/get/data");
    return data.body;
}

export async function getBlog(id) {
    try {
        const { data } = await api.get(`/blog/${id}`);
        return data.body;
    } catch (error) {
        if (error.response?.status === 404) return null;
        throw new Error(errorMessage(error, "Couldn't load this post."));
    }
}

export async function saveBlog(blog) {
    try {
        const slug = blog.slug || slugify(blog.title);

        if (blog.id) {
            const payload = { ...blog, slug };
            const { data } = await api.put(`/blog/update/${blog.id}`, payload);
            return data.body;
        }

        // `existingId` is only ever set above (editing) — a new post always
        // mints its own id here, same as buildPayload() does for products.
        const payload = { ...blog, id: get_unique_blog_id(), slug };
        const { data } = await api.post("/blog/add/new-blog", payload);
        return data.body;
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't save this post. Please try again."));
    }
}

export async function deleteBlog(id) {
    try {
        await api.delete(`/blog/delete/${id}`);
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't delete this post. Please try again."));
    }
}
