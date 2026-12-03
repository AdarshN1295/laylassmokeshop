const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/requireAdmin");

// Reading published posts stays public — the storefront blog needs it.
// Everything that writes, and reading drafts/scheduled/archived posts, is
// admin-only.

function parseJsonField(value, fallback) {
    if (value == null) return fallback;
    if (Array.isArray(value) || typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

function toDateString(value) {
    if (!value) return "";
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    return String(value).slice(0, 10);
}

// Maps the snake_case columns to the camelCase shape blogApi.js/AddBlog.jsx
// already expect (they were built against a localStorage stand-in using
// these exact field names) — so the frontend needed no changes to go live.
function blogRow(row) {
    if (!row) return row;
    return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt || "",
        content: row.content || "",
        coverImage: row.cover_image || "",
        coverAlt: row.cover_alt || "",
        author: row.author || "",
        category: row.category || "",
        tags: parseJsonField(row.tags, []),
        status: row.status || "draft",
        publishedAt: toDateString(row.published_at),
        featured: Boolean(row.featured),
        readingMinutes: row.reading_minutes != null ? String(row.reading_minutes) : "",
        metaTitle: row.meta_title || "",
        metaDescription: row.meta_description || "",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

async function findBlogById(id) {
    const result = await pool.query("SELECT * FROM blog_posts WHERE id = $1", [id]);
    return blogRow(result.rows[0]);
}

async function findBlogBySlug(slug) {
    const result = await pool.query("SELECT * FROM blog_posts WHERE slug = $1", [slug]);
    return blogRow(result.rows[0]);
}

/* ------------------------------------------------------------------ */
/* Public — storefront blog                                            */
/* ------------------------------------------------------------------ */

// Only ever returns posts that are actually meant to be seen: published,
// and (for scheduled-but-now-due posts) whose publish date has arrived.
router.get("/public/list", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM blog_posts
             WHERE status IN ('published', 'scheduled') AND published_at <= CURRENT_DATE
             ORDER BY featured DESC, published_at DESC`
        );
        res.status(200).json({
            success: true,
            count: result.rows.length,
            body: result.rows.map(blogRow),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
});

router.get("/public/:slug", async (req, res) => {
    try {
        const result = await pool.query(`SELECT * FROM blog_posts WHERE slug = $1
             AND status IN ('published', 'scheduled') AND published_at <= CURRENT_DATE`, [req.params.slug]);
        if (!result.rows.length) return res.status(404).json({ success: false, message: "Post not found" });
        res.json({ success: true, body: blogRow(result.rows[0]) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load this article" });
    }
});

/* ------------------------------------------------------------------ */
/* Admin — every status, full CRUD                                     */
/* ------------------------------------------------------------------ */

router.get("/get/data", requireAdmin, async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM blog_posts ORDER BY updated_at DESC");
        res.status(200).json({
            success: true,
            count: result.rows.length,
            body: result.rows.map(blogRow),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
});

router.get("/:id", requireAdmin, async (req, res) => {
    try {
        const post = await findBlogById(req.params.id);
        if (!post) return res.status(404).json({ success: false, message: "Post not found" });
        res.status(200).json({ success: true, body: post });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
});

class BlogInputError extends Error {}
function blogInput(body) {
    const result = { ...body };
    if (body.id != null && (typeof body.id !== "string" || body.id.length > 64)) throw new BlogInputError("Enter a valid post ID");
    const limits = { title: 255, slug: 255, excerpt: 10000, content: 200000, coverImage: 2000, coverAlt: 255, author: 120, category: 120, metaTitle: 255, metaDescription: 500 };
    for (const [key, length] of Object.entries(limits)) {
        if (body[key] != null && typeof body[key] !== "string") throw new BlogInputError(`${key} must be text`);
        result[key] = String(body[key] || "").trim();
        if (result[key].length > length) throw new BlogInputError(`${key} is too long`);
    }
    if (!result.title) throw new BlogInputError("A title is required");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result.slug) || result.slug === "laylas-blogs") throw new BlogInputError("Use a unique lowercase URL slug with letters, numbers and hyphens");
    result.status = body.status || "draft";
    if (!["draft", "published", "scheduled", "archived"].includes(result.status)) throw new BlogInputError("Select a valid publication status");
    result.publishedAt = body.publishedAt || (result.status === "published" ? toDateString(new Date()) : null);
    if (result.publishedAt && (!/^\d{4}-\d{2}-\d{2}$/.test(result.publishedAt) || Number.isNaN(Date.parse(result.publishedAt)) || toDateString(new Date(result.publishedAt)) !== result.publishedAt)) throw new BlogInputError("Enter a valid publication date");
    if (result.status === "scheduled" && !result.publishedAt) throw new BlogInputError("A scheduled post needs a publication date");
    if (["published", "scheduled"].includes(result.status) && !result.content.replace(/<[^>]*>/g, "").trim()) throw new BlogInputError("Write the article content before publishing");
    result.tags = body.tags ?? [];
    if (!Array.isArray(result.tags) || result.tags.length > 50 || result.tags.some(tag => typeof tag !== "string" || tag.length > 100)) throw new BlogInputError("Tags must be a list of short text labels");
    if (result.coverImage && !/^(https?:\/\/|\/(?!\/))/.test(result.coverImage)) throw new BlogInputError("Choose a valid cover image URL");
    result.readingMinutes = body.readingMinutes ? Number(body.readingMinutes) : Math.max(1, Math.ceil(result.content.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length / 200));
    if (!Number.isInteger(result.readingMinutes) || result.readingMinutes < 1 || result.readingMinutes > 1000) throw new BlogInputError("Reading time must be between 1 and 1000 minutes");
    result.featured = body.featured === true;
    return result;
}
function blogSaveError(res, error) {
    if (error instanceof BlogInputError) return res.status(400).json({ success: false, message: error.message });
    if (error.code === "23505" || error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "That post ID or slug is already in use. Choose a different slug and retry." });
    console.error(error);
    return res.status(500).json({ success: false, message: "Unable to save this article" });
}

router.post("/add/new-blog", requireAdmin, async (req, res) => {
    try {
        const { id, title, slug, excerpt, content, coverImage, coverAlt, author, category, tags, status, publishedAt, featured, readingMinutes, metaTitle, metaDescription } = blogInput(req.body);

        if (!id) {
            return res.status(400).json({ success: false, message: "An id is required." });
        }
        if (!title || !title.trim()) {
            return res.status(400).json({ success: false, message: "A title is required." });
        }
        if (!slug || !slug.trim()) {
            return res.status(400).json({ success: false, message: "A slug is required." });
        }

        const clash = await pool.query("SELECT id FROM blog_posts WHERE slug = $1", [slug]);
        if (clash.rows.length > 0) {
            return res.status(409).json({ success: false, message: `The slug "${slug}" is already in use.` });
        }

        await pool.query(
            `INSERT INTO blog_posts
                (id, title, slug, excerpt, content, cover_image, cover_alt, author, category, tags, status, published_at, featured, reading_minutes, meta_title, meta_description)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
                id, title, slug, excerpt || null, content || null, coverImage || null, coverAlt || null,
                author || null, category || null, tags || [], status || "draft",
                publishedAt || null, Boolean(featured), readingMinutes ? Number(readingMinutes) : null,
                metaTitle || null, metaDescription || null,
            ]
        );

        const post = await findBlogById(id);
        res.status(201).json({ success: true, message: "Post created successfully", body: post });
    } catch (error) {
        return blogSaveError(res, error);
    }
});

router.put("/update/:id", requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { title, slug, excerpt, content, coverImage, coverAlt, author, category, tags, status, publishedAt, featured, readingMinutes, metaTitle, metaDescription } = blogInput(req.body);

        const existing = await findBlogById(id);
        if (!existing) return res.status(404).json({ success: false, message: "Post not found" });

        if (!title || !title.trim()) {
            return res.status(400).json({ success: false, message: "A title is required." });
        }
        if (!slug || !slug.trim()) {
            return res.status(400).json({ success: false, message: "A slug is required." });
        }

        const clash = await pool.query("SELECT id FROM blog_posts WHERE slug = $1 AND id != $2", [slug, id]);
        if (clash.rows.length > 0) {
            return res.status(409).json({ success: false, message: `The slug "${slug}" is already in use.` });
        }

        await pool.query(
            `UPDATE blog_posts
             SET title = $1, slug = $2, excerpt = $3, content = $4, cover_image = $5, cover_alt = $6,
                 author = $7, category = $8, tags = $9, status = $10, published_at = $11, featured = $12,
                 reading_minutes = $13, meta_title = $14, meta_description = $15, updated_at = CURRENT_TIMESTAMP
             WHERE id = $16`,
            [
                title, slug, excerpt || null, content || null, coverImage || null, coverAlt || null,
                author || null, category || null, tags || [], status || "draft",
                publishedAt || null, Boolean(featured), readingMinutes ? Number(readingMinutes) : null,
                metaTitle || null, metaDescription || null, id,
            ]
        );

        const post = await findBlogById(id);
        res.status(200).json({ success: true, message: "Post updated successfully", body: post });
    } catch (error) {
        return blogSaveError(res, error);
    }
});

router.delete("/delete/:id", requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const post = await findBlogById(id);
        if (!post) return res.status(404).json({ success: false, message: "Post not found" });

        await pool.query("DELETE FROM blog_posts WHERE id = $1", [id]);
        res.status(200).json({ success: true, message: "Post deleted successfully", body: post });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
});

module.exports = router;
