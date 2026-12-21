// Website Content — the admin "Website" tab's storage, one JSON blob per
// page section. Same shape and same reasoning as settingsRoutes.js.
//
// GET  /api/website-content                 -> { content: { "homepage": {...}, ... } }   admin-only
// GET  /api/website-content/:section        -> { content: {...} }                        public
// PUT  /api/website-content/:section        -> { content: {...} }   body: { data: {...} } admin-only
// POST /api/website-content/upload-image    -> { url }              field: "file"        admin-only
//
// The single-section GET is the storefront's read: pages are swapped over
// one at a time (see WebsiteSettingsPanel's sections) to read their content
// from here instead of hardcoded copy. Everything else stays admin-only.

const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const { validateWebsiteContent } = require("../services/websiteContentValidation");
const { requireAdmin } = require("../middleware/requireAdmin");
const uploadWebsiteContent = require("../middleware/uploadWebsiteContent");
const { publicUploadUrl } = require("../services/uploadUrl");

// Whitelisted so a typo in the admin panel can't quietly create a section
// nothing ever reads back — same reasoning as settingsRoutes.js's SECTIONS.
const SECTIONS = [
    "homepage",
    "shop-page",
    "about",
    "testimonials",
    "contact-us",
    "policies",
    "faqs",
    "utility",
    "utilities",
    "blogs",
    "product-page",
];

router.get("/:section", async (req, res) => {
    if (!SECTIONS.includes(req.params.section)) {
        return res.status(404).json({ success: false, message: "Unknown content section" });
    }

    try {
        const result = await pool.query(
            "SELECT data FROM website_content WHERE section = $1",
            [req.params.section]
        );
        // A section that's never been saved is not an error — the caller
        // (admin panel or storefront) falls back to its own defaults.
        res.json({ success: true, content: result.rows[0]?.data || {} });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load this section" });
    }
});

router.use(requireAdmin);

router.post("/upload-image", (req, res) => {
    uploadWebsiteContent.single("file")(req, res, (error) => {
        if (error) {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No file was uploaded" });
        }
        res.json({
            success: true,
            url: publicUploadUrl("website-content", req.file.filename),
        });
    });
});

router.get("/", async (req, res) => {
    try {
        const result = await pool.query("SELECT section, data FROM website_content");
        const content = Object.fromEntries(result.rows.map((row) => [row.section, row.data]));
        res.json({ success: true, content });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load website content" });
    }
});

router.put("/:section", async (req, res) => {
    if (!SECTIONS.includes(req.params.section)) {
        return res.status(404).json({ success: false, message: "Unknown content section" });
    }

    const data = req.body.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({ success: false, message: "data must be an object" });
    }

    try { validateWebsiteContent(req.params.section, data); }
    catch (error) { return res.status(400).json({ success: false, message: error.message }); }

    try {
        await pool.query(
            `INSERT INTO website_content (section, data)
             VALUES ($1, $2::jsonb)
             ON CONFLICT (section)
             DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
            [req.params.section, JSON.stringify(data)]
        );
        const result = await pool.query("SELECT data FROM website_content WHERE section = $1", [req.params.section]);
        res.json({ success: true, content: result.rows[0].data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to save this section" });
    }
});

module.exports = router;
