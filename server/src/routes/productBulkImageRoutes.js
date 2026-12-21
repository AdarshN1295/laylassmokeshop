// Mounted at /api/product/bulk-images, behind requireAdmin.

const express = require("express");
const multer = require("multer");
const pool = require("../config/db");
const { parseDriveLink } = require("../services/driveImage");
const {
    MAX_IMAGES_PER_PRODUCT, readImageSheet, planImages, applyProductImages,
} = require("../services/productBulkImages");

const router = express.Router();
const sheetUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
}).single("file");

// Reads the sheet and reports what would happen. Changes nothing.
router.post("/preview", (req, res) => {
    sheetUpload(req, res, async (uploadError) => {
        if (uploadError || !req.file) {
            return res.status(400).json({ success: false, message: uploadError?.message || "No file was uploaded" });
        }

        let rows;
        try {
            rows = readImageSheet(req.file.buffer);
            if (!rows.length) throw new Error("The file has no product rows");
        } catch (error) {
            return res.status(400).json({ success: false, message: error.message });
        }

        try {
            const { rows: products } = await pool.query("SELECT id, title FROM products");
            res.json({ success: true, items: planImages(rows, products) });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, message: "Unable to check the products" });
        }
    });
});

// One product per request: the admin page sends them in turn, which gives it
// real progress and keeps a long list clear of hosting request timeouts.
router.post("/apply", async (req, res) => {
    const { productId, links, mode } = req.body || {};
    if (typeof productId !== "string" || !productId || !["replace", "append"].includes(mode) ||
        !Array.isArray(links) || !links.length || links.length > MAX_IMAGES_PER_PRODUCT) {
        return res.status(400).json({ success: false, message: "Invalid image request" });
    }

    try {
        links.forEach(parseDriveLink);
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }

    try {
        res.json({ success: true, images: await applyProductImages(pool, { productId, links, mode }) });
    } catch (error) {
        if (!error.status) console.error(error);
        res.status(error.status || 500).json({
            success: false,
            message: error.status ? error.message : "Unable to save the images",
        });
    }
});

module.exports = router;
