const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/requireAdmin");
const { normalizeUploadUrl, normalizeUploadUrls } = require("../services/uploadPathResolver");

// Reading the catalog stays public — the storefront needs it. Everything that
// writes to it is admin-only.

function parseJsonField(value, fallback) {
    if (value == null) return fallback;
    if (Array.isArray(value) || typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

function parseArrayField(value, fallback = []) {
    const parsed = parseJsonField(value, fallback);
    return Array.isArray(parsed) ? parsed : fallback;
}

function textValue(value, fieldName, maxLength) {
    if (value == null) return "";
    if (typeof value !== "string") {
        throw new Error(`${fieldName} must be text`);
    }

    const text = value.trim();
    if (text.length > maxLength) {
        throw new Error(`${fieldName} must be ${maxLength} characters or fewer`);
    }
    return text;
}

function textList(value, fieldName, maxLength) {
    const list = parseArrayField(value);
    return list
        .map((item) => textValue(item, fieldName, maxLength))
        .filter(Boolean);
}

function richTextValue(value, fieldName) {
    if (Array.isArray(value)) return textList(value, fieldName, 10000);
    return textValue(value, fieldName, 100000);
}
function richTextRow(value) {
    const parsed = parseJsonField(value, null);
    if (Array.isArray(parsed) || typeof parsed === "string") return parsed;
    return typeof value === "string" ? value : "";
}

function productContent(body) {
    const rawIngredients = parseArrayField(body.key_ingredients);
    if (rawIngredients.length > 10) {
        throw new Error("Key ingredients can contain up to 10 entries");
    }

    const keyIngredients = rawIngredients.reduce((items, ingredient) => {
        if (!ingredient || typeof ingredient !== "object" || Array.isArray(ingredient)) {
            throw new Error("Each key ingredient needs a title and image");
        }

        const title = textValue(ingredient.title, "Key ingredient title", 100);
        const image = textValue(ingredient.image, "Key ingredient image", 1000);
        if (!title && !image) return items;
        if (!title || !image) {
            throw new Error("Each key ingredient needs both a title and image");
        }
        items.push({ title, image });
        return items;
    }, []);

    const rawFaqs = parseArrayField(body.faqs);
    const faqs = rawFaqs.reduce((items, faq) => {
        if (!faq || typeof faq !== "object" || Array.isArray(faq)) {
            throw new Error("Each FAQ needs a question and answer");
        }

        const question = textValue(faq.question, "FAQ question", 100);
        const answer = textValue(faq.answer, "FAQ answer", 500);
        if (!question && !answer) return items;
        if (!question || !answer) {
            throw new Error("Each FAQ needs both a question and answer");
        }
        items.push({ question, answer });
        return items;
    }, []);

    return {
        whyThisDuo: textValue(body.why_this_duo, "Why this duo", 500),
        benefits: richTextValue(body.benefits, "Benefits"),
        howToUse: richTextValue(body.how_to_use, "How to use"),
        specifications: textValue(body.specifications, "Specifications", 100000),
        imageText: textValue(body.image_text, "Image text", 120),
        productFlag: textValue(body.product_flag, "Product flag", 40),
        keyIngredients,
        shelfLife: textList(body.shelf_life, "Shelf life item", 100),
        faqs,
    };
}

function productRow(row) {
    if (!row) return row;
    return {
        ...row,
        tags: parseJsonField(row.tags, []),
        images: normalizeUploadUrls(parseJsonField(row.images, [])),
        why_this_duo: row.why_this_duo || "",
        benefits: richTextRow(row.benefits),
        how_to_use: richTextRow(row.how_to_use),
        specifications: row.specifications || "",
        image_text: row.image_text || "",
        product_flag: row.product_flag || "",
        key_ingredients: parseArrayField(row.key_ingredients)
            .filter((ingredient) => ingredient && typeof ingredient === "object" && !Array.isArray(ingredient))
            .map((ingredient) => ({
                title: typeof ingredient.title === "string" ? ingredient.title : "",
                image: normalizeUploadUrl(ingredient.image || ""),
            })),
        shelf_life: parseArrayField(row.shelf_life),
        faqs: parseArrayField(row.faqs),
    };
}

async function findProduct(id) {
    const result = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
    return productRow(result.rows[0]);
}

router.get('/product/admin/data', requireAdmin, async(req,res)=>{
    try { const result=await pool.query('SELECT * FROM products ORDER BY created_at DESC, id'); res.json({success:true,count:result.rows.length,body:result.rows.map(productRow)}); }
    catch(error){console.error(error);res.status(500).json({success:false,message:'Unable to load products'});}
});
router.get("/product/get/data", async (req, res)=>{
    try{
        const result = await pool.query(`SELECT p.*, COALESCE(r.review_count,0) AS reviews, COALESCE(r.average_rating,0) AS rating
            FROM products p LEFT JOIN (SELECT product_id, COUNT(*) AS review_count, AVG(rating) AS average_rating FROM reviews WHERE status='approved' GROUP BY product_id) r ON r.product_id=p.id WHERE p.status='active' ORDER BY p.created_at DESC, p.id`);
        res.status(200).json({
            success: true,
            count: result.rows.length,
            body: result.rows.map(productRow),
        })
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
})
router.post("/product/get/order-details", async (req, res)=>{
    try{
        const { id } = req.body
        const result = await pool.query("SELECT * FROM products WHERE id = $1 AND status = 'active'", [id]);
        res.status(200).json({
            success: true,
            count: result.rows.length,
            body: result.rows.map(productRow),
        })
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
})
router.post("/product/add/new-product", requireAdmin, async (req, res)=>{
    try{
        const { id, title, tagline, description, handle, vendor, selling_price, compare_price, quantity, available, status, tags, low_stock_alert, sku, images } = req.body;
        const content = productContent(req.body);
        await pool.query(
            `INSERT INTO products
                (id, title, tagline, description, handle, vendor, selling_price, compare_price, quantity, available, status, tags, low_stock_alert, sku, images, why_this_duo, benefits, how_to_use, key_ingredients, shelf_life, faqs, specifications, image_text, product_flag)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)`,
            [
                id, title, tagline, description, handle, vendor, selling_price, compare_price, quantity, available, status,
                JSON.stringify(parseArrayField(tags)), low_stock_alert, sku, JSON.stringify(parseArrayField(images)),
                content.whyThisDuo, JSON.stringify(content.benefits), JSON.stringify(content.howToUse),
                JSON.stringify(content.keyIngredients), JSON.stringify(content.shelfLife), JSON.stringify(content.faqs), content.specifications, content.imageText, content.productFlag,
            ]);
        const product = await findProduct(id);
        res.status(201).json({
            success: true,
            message: "Product added successfully",
            data: product
        });
    } catch (error) {
        console.error(error);
        if (error.message && /must be|needs|can contain/.test(error.message)) {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
})

router.put("/product/update/:id", requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            title,
            tagline,
            description,
            handle,
            vendor,
            selling_price,
            compare_price,
            quantity,
            available,
            status,
            tags,
            low_stock_alert,
            sku,
            images,
        } = req.body;
        const existing = await findProduct(id);
        if (!existing) return res.status(404).json({ success: false, message: "Product not found" });
        // Keep historical content that is no longer exposed by the simplified form.
        const content = productContent({ ...existing, ...req.body });

        await pool.query(
            `UPDATE products
             SET title = $1,
                 tagline = $2,
                 description = $3,
                 handle = $4,
                 vendor = $5,
                 selling_price = $6,
                 compare_price = $7,
                 quantity = $8,
                 available = $9,
                 status = $10,
                 tags = $11,
                 low_stock_alert = $12,
                 sku = $13,
                 images = $14,
                 why_this_duo = $15,
                 benefits = $16,
                 how_to_use = $17,
                 key_ingredients = $18,
                 shelf_life = $19,
                 faqs = $20,
                 specifications = $21,
                 image_text = $22,
                 product_flag = $23
             WHERE id = $24`,
            [
                title,
                tagline,
                description,
                handle,
                vendor,
                selling_price,
                compare_price,
                quantity,
                available,
                status,
                JSON.stringify(parseArrayField(tags)),
                low_stock_alert,
                sku,
                JSON.stringify(parseArrayField(images)),
                content.whyThisDuo,
                JSON.stringify(content.benefits),
                JSON.stringify(content.howToUse),
                JSON.stringify(content.keyIngredients),
                JSON.stringify(content.shelfLife),
                JSON.stringify(content.faqs),
                content.specifications,
                content.imageText,
                content.productFlag,
                id,
            ]
        );

        const product = await findProduct(id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully",
            data: product,
        });
    } catch (error) {
        console.error(error);
        if (error.message && /must be|needs|can contain/.test(error.message)) {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
});

router.delete("/product/delete-selected", requireAdmin, async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? [...new Set(req.body.ids)] : [];
    if (!ids.length || ids.length > 5000 || ids.some((id) => typeof id !== "string" || !id)) {
        return res.status(400).json({ success: false, message: "Select between 1 and 5000 products to delete" });
    }

    try {
        const placeholders = ids.map((_, index) => `$${index + 1}`).join(", ");
        const result = await pool.query(`DELETE FROM products WHERE id IN (${placeholders})`, ids);
        res.status(200).json({ success: true, message: "Selected products deleted", deleted: result.rowCount });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to delete the selected products" });
    }
});

// Removes the whole catalog, whatever its status. Variants and reviews go with
// it (ON DELETE CASCADE); orders keep their own item snapshot. The typed
// confirmation is checked here too, so a stray request can't empty the store.
router.delete("/product/delete-all", requireAdmin, async (req, res) => {
    if (req.body?.confirm !== "DELETE") {
        return res.status(400).json({ success: false, message: "Type DELETE to confirm deleting all products" });
    }

    try {
        const result = await pool.query("DELETE FROM products");
        console.warn(`Admin ${req.admin.id} deleted all products (${result.rowCount})`);
        res.status(200).json({ success: true, message: "All products deleted", deleted: result.rowCount });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to delete all products" });
    }
});

router.delete("/product/delete/:id", requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const product = await findProduct(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        await pool.query("DELETE FROM products WHERE id = $1", [id]);

        res.status(200).json({
            success: true,
            message: "Product deleted successfully",
            data: product,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
});

module.exports = router;
