const express = require("express");

const router = express.Router();

const fs = require("fs/promises");

const path = require("path");

const crypto = require("crypto");

const multer = require("multer");



const upload = require("../middleware/upload");

const pool = require("../config/db");

const { publicUploadUrl } = require("../services/uploadUrl");

const { processProductImage } = require("../services/imageProcessing");

const { requireAdmin } = require("../middleware/requireAdmin");

const { ensureUploadSubdir } = require("../config/uploadPaths");

const { createProductTemplateBuffer, importProductsFromWorkbook, replaceVariants } = require("../services/productExcelImport");

const { normalizeUploadUrl } = require("../services/uploadPathResolver");



const excelUpload = multer({

    storage: multer.memoryStorage(),

    limits: { fileSize: 5 * 1024 * 1024, files: 1 },

    fileFilter(req, file, cb) {

        const name = String(file.originalname || "").toLowerCase();

        const supported = /.(?:csv|xlsx|xls)$/i.test(name);

        if (!supported) {

            return cb(new Error("Upload a .csv, .xlsx, or .xls file"));

        }

        cb(null, true);

    },

});



router.post("/upload-images", requireAdmin, (req, res) => {

    upload.array("images", 10)(req, res, async (error) => {

        if (error) {

            return res.status(400).json({ success: false, message: error.message });

        }



        try {

            const productsUploadDir = ensureUploadSubdir("products");



            const urls = await Promise.all(

                (req.files || []).map(async (file) => {

                    const { buffer, extension } = await processProductImage(file.buffer, file.mimetype);

                    const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${extension}`;

                    await fs.writeFile(path.join(productsUploadDir, filename), buffer);

                    return publicUploadUrl("products", filename);

                })

            );



            res.json({ success: true, urls });

        } catch (processingError) {

            console.error(processingError);

            res.status(500).json({ success: false, message: "Unable to process the uploaded image(s)" });

        }

    });

});



router.get("/export-csv", requireAdmin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM products ORDER BY id');
        const products = result.rows;
        const variants = (await pool.query('SELECT * FROM product_variants ORDER BY product_id, position, id')).rows;
        products.sort((a,b) => String(a.id).localeCompare(String(b.id)));
        variants.sort((a,b) => Number(a.position || 0) - Number(b.position || 0) || Number(a.id) - Number(b.id));
        const { productCsv } = require('../services/productCsv');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="laylas-products.csv"');
        res.setHeader('Cache-Control', 'no-store');
        res.send(productCsv(products, variants, (result.fields || []).map(field => field.name)));
    } catch (error) { console.error(error); res.status(500).json({ success: false, message: 'Unable to export products.' }); }
});

router.get("/import-template", requireAdmin, (req, res) => {

    const format = req.query.format === "csv" ? "csv" : "xlsx";
    const buffer = createProductTemplateBuffer(format);

    res.setHeader("Content-Type", format === "csv" ? "text/csv; charset=utf-8" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    res.setHeader("Content-Disposition", 'attachment; filename="laylas-product-import-template.' + format + '"');

    res.setHeader("Content-Length", buffer.length);

    res.send(buffer);

});



router.post("/import-excel", requireAdmin, (req, res) => {

    excelUpload.single("file")(req, res, async (error) => {

        if (error) {

            return res.status(400).json({ success: false, message: error.message });

        }



        if (!req.file) {

            return res.status(400).json({ success: false, message: "No product import file was uploaded" });

        }



        try {

            const result = await importProductsFromWorkbook(pool, req.file.buffer);

            if (!result.success) {

                return res.status(400).json({

                    success: false,

                    message: "Fix the highlighted rows and upload again",

                    ...result,

                });

            }



            res.json({

                success: true,

                message: `Imported ${result.totalRows} products`,

                ...result,

            });

        } catch (importError) {

            const message = importError.message || "Unable to import products";

            const status = /workbook|sheet|rows|excel/i.test(message) ? 400 : 500;

            if (status >= 500) console.error(importError);

            res.status(status).json({

                success: false,

                message,

            });

        }

    });

});



// Admin dashboard's low-stock panel. A product opts in by having

// low_stock_alert set at all — NULL (the default) means "don't alert on

// this one", and the comparison naturally excludes it (NULL <= anything is

// unknown in SQL, so those rows never match).

router.get("/alerts/low-stock", requireAdmin, async (req, res) => {

    try {

        const result = await pool.query(

            `SELECT id, title, sku, quantity, low_stock_alert, updated_at

             FROM products

             WHERE low_stock_alert IS NOT NULL AND quantity <= low_stock_alert

             ORDER BY quantity ASC, updated_at DESC`

        );



        res.json({

            success: true,

            alerts: result.rows.map((row) => ({

                id: row.id,

                title: row.title,

                sku: row.sku,

                quantity: row.quantity,

                lowStockAlert: Number(row.low_stock_alert),

                updatedAt: row.updated_at,

            })),

        });

    } catch (error) {

        console.error(error);

        res.status(500).json({ success: false, message: "Unable to load low-stock alerts" });

    }

});



router.get("/:productId/variants", async (req, res) => {

    try {

        const result = await pool.query(

            `SELECT id, product_id, title, sku, selling_price, compare_price, quantity, available, image, position

             FROM product_variants WHERE product_id = $1 ORDER BY position, id`,

            [req.params.productId]

        );

        res.json({

            success: true,

            variants: result.rows.map((row) => ({

                ...row,

                image: normalizeUploadUrl(row.image),

            })),

        });

    } catch (error) {

        console.error(error);

        res.status(500).json({ success: false, message: "Unable to load product variants" });

    }

});



// Admin-only: this rewrites prices and stock, unlike the GET above.

router.put("/:productId/variants", requireAdmin, async (req, res) => {

    const client = await pool.connect();

    try {

        const variants = Array.isArray(req.body.variants) ? req.body.variants : null;

        if (!variants) return res.status(400).json({ success: false, message: "variants must be an array" });



        if (variants.some((variant) => !variant?.title || variant.selling_price == null ||
            !Number.isFinite(Number(variant.selling_price)) || Number(variant.selling_price) < 0)) {
            return res.status(400).json({ success: false, message: "Every variant needs a title and a valid price" });
        }

        await client.query("BEGIN");
        const product = await client.query("SELECT id FROM products WHERE id = $1 FOR UPDATE", [req.params.productId]);
        if (!product.rows.length) {
            await client.query("ROLLBACK");
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        await replaceVariants(client, req.params.productId, variants.map((variant) => ({
            ...variant,
            sku: variant.sku || null,
            compare_price: variant.compare_price ?? null,
            quantity: variant.quantity ?? null,
            available: variant.available !== false,
            image: variant.image || null,
        })));

        await client.query("COMMIT");

        const result = await pool.query(

            "SELECT * FROM product_variants WHERE product_id = $1 ORDER BY position, id",

            [req.params.productId]

        );

        res.json({

            success: true,

            variants: result.rows.map((row) => ({

                ...row,

                image: normalizeUploadUrl(row.image),

            })),

        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error(error);

        res.status(500).json({ success: false, message: error.message || "Unable to save product variants" });

    } finally {

        client.release();

    }

});



// Bulk image upload from a CSV of product names and Drive links.
router.use("/bulk-images", requireAdmin, require("./productBulkImageRoutes"));

module.exports = router;

