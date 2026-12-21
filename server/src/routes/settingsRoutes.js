// Store settings, one JSON blob per section. Run sql/store-settings.sql once
// before using these routes.
//
// GET    /api/settings                  -> { settings: { "store-details": {...}, ... } }
// GET    /api/settings/:section         -> { settings: {...} }
// PUT    /api/settings/:section         -> { settings: {...} }   body: { data: {...} }
// POST   /api/settings/upload-branding  -> { url }               field: "file"

const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const pool = require("../config/db");
const uploadBranding = require("../middleware/uploadBranding");
const { publicUploadUrl } = require("../services/uploadUrl");
const { requireAdmin } = require("../middleware/requireAdmin");
const { UPLOAD_ROOT, UPLOAD_DIR_CONFIGURED, UPLOAD_ROOT_SOURCE, ensureUploadSubdir } = require("../config/uploadPaths");
const { uploadDirEnvValue } = require("../config/loadEnv");

// Every route below is admin-only: this is store configuration (sales tax rates,
// policy text, billing info) with no public reader — the storefront reads
// GST straight from the DB (see services/pricing.js), never through this
// HTTP route.
router.use(requireAdmin);

// Whitelisted so a typo in the admin panel can't quietly create a section
// nothing ever reads back.
const SECTIONS = [
    "store-details",
    "meta-data",
    "logo-favicon",
    "gst-settings", // Legacy section retained for existing integrations.
    "sales-tax-settings",
    "us-tax-profile",
    "checkout-rules",
    "email-notifications",
    "domains",
    "policies",
    "billing",
];

router.post("/upload-branding", (req, res) => {
    uploadBranding.single("file")(req, res, (error) => {
        if (error) {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No file was uploaded" });
        }
        res.json({
            success: true,
            url: publicUploadUrl("branding", req.file.filename),
        });
    });
});

router.get("/upload-diagnostics", (req, res) => {
    let writable = false;
    let writeError = null;

    try {
        ensureUploadSubdir();
        fs.accessSync(UPLOAD_ROOT, fs.constants.W_OK);
        writable = true;
    } catch (error) {
        writeError = error.message;
    }

    res.json({
        success: true,
        uploadDirEnvSet: UPLOAD_DIR_CONFIGURED,
        uploadDirEnvValue: uploadDirEnvValue() || null,
        escapedUploadDirEnvSet: Boolean(String(process.env["UPLOAD\\_DIR"] || "").trim()),
        escapedUploadDirEnvValue: process.env["UPLOAD\\_DIR"] ? String(process.env["UPLOAD\\_DIR"]).replace(/\\_/g, "_") : null,
        uploadRoot: UPLOAD_ROOT,
        uploadRootSource: UPLOAD_ROOT_SOURCE,
        exists: fs.existsSync(UPLOAD_ROOT),
        writable,
        writeError,
        productsPath: path.join(UPLOAD_ROOT, "products"),
        brandingPath: path.join(UPLOAD_ROOT, "branding"),
        brochurePath: path.join(UPLOAD_ROOT, "brochure"),
    });
});

router.get("/", async (req, res) => {
    try {
        const result = await pool.query("SELECT section, data FROM store_settings");
        const settings = Object.fromEntries(result.rows.map((row) => [row.section, row.data]));
        res.json({ success: true, settings });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load store settings" });
    }
});

router.get("/:section", async (req, res) => {
    if (!SECTIONS.includes(req.params.section)) {
        return res.status(404).json({ success: false, message: "Unknown settings section" });
    }

    try {
        const result = await pool.query(
            "SELECT data FROM store_settings WHERE section = $1",
            [req.params.section]
        );
        // A section that's never been saved is not an error — the admin panel
        // falls back to its own empty defaults.
        res.json({ success: true, settings: result.rows[0]?.data || {} });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load these settings" });
    }
});

router.put("/:section", async (req, res) => {
    if (!SECTIONS.includes(req.params.section)) {
        return res.status(404).json({ success: false, message: "Unknown settings section" });
    }

    const data = req.body.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({ success: false, message: "data must be an object" });
    }

    if (req.params.section === "sales-tax-settings") {
        try { require("../services/pricing").validateSalesTax(data); }
        catch (error) { return res.status(400).json({ success: false, message: error.message }); }
    }
    if(req.params.section === 'checkout-rules') {
        try { require('../services/checkoutRules').validateRules(data); }
        catch(error) { return res.status(400).json({success:false,message:error.message}); }
    }
    try {
        await pool.query(
            `INSERT INTO store_settings (section, data)
             VALUES ($1, $2::jsonb)
             ON CONFLICT (section)
             DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
            [req.params.section, JSON.stringify(data)]
        );
        const result = await pool.query("SELECT data FROM store_settings WHERE section = $1", [req.params.section]);
        res.json({ success: true, settings: result.rows[0].data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to save these settings" });
    }
});

module.exports = router;
