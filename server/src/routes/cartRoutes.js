const express = require("express");
const { randomUUID } = require("crypto");
const router = express.Router();
const pool = require("../config/db");
const { requireCustomer } = require("../middleware/requireCustomer");
const { requireAdmin } = require("../middleware/requireAdmin");
const { normalizeUploadUrls } = require("../services/uploadPathResolver");
const { saveCartContactFields } = require("../services/cartContact");
const { sanitizeDraftContact } = require("../services/validation");

function parseQuantity(value) {
    const quantity = Number(value);
    return Number.isInteger(quantity) && quantity > 0 ? quantity : null;
}

// 0 means "no variant chosen" (see migrations/20260822000000_cart_item_variants.js) —
// absent/undefined/0/"0" all resolve to that, anything else must be a
// positive integer variant id or the request is rejected.
function parseVariantId(value) {
    if (value === undefined || value === null || value === "") return 0;
    const variantId = Number(value);
    return Number.isInteger(variantId) && variantId >= 0 ? variantId : null;
}

function parseJsonField(value, fallback) {
    if (value == null) return fallback;
    if (Array.isArray(value) || typeof value === "object") return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

// A variant's own price/image win over the base product's whenever one was
// picked — `pv.id` is only ever joined in when variant_id is non-zero (see
// parseVariantId). `title` stays the product's own name; `variant_title` is
// kept as its own field so the frontend can show "Product Name" plus a
// separate "Size: Large" line rather than losing the product name entirely.
function cartItemRow(row) {
    if (!row) return row;
    const variantImages = row.variant_image ? [row.variant_image] : null;
    return {
        ...row,
        selling_price: row.variant_selling_price ?? row.selling_price,
        compare_price: row.variant_id > 0 ? (row.variant_compare_price ?? null) : row.compare_price,
        images: normalizeUploadUrls(variantImages || parseJsonField(row.images, [])),
    };
}

async function getCartWithItems(cartId) {
    const cartResult = await pool.query(
        `SELECT id, status, email, phone, full_name, accepts_marketing, shipping_address, created_at, updated_at
         FROM carts WHERE id = $1`,
        [cartId]
    );

    if (cartResult.rows.length === 0) return null;

    const cartRow = {
        ...cartResult.rows[0],
        shipping_address: parseJsonField(cartResult.rows[0].shipping_address, null),
    };

    const itemsResult = await pool.query(
        `SELECT
            ci.product_id,
            ci.variant_id,
            ci.quantity,
            p.title,
            p.handle,
            p.selling_price,
            p.compare_price,
            p.images,
            p.status,
            p.quantity AS stock_quantity,
            p.available,
            pv.title AS variant_title,
            pv.selling_price AS variant_selling_price,
            pv.compare_price AS variant_compare_price,
            pv.image AS variant_image,
            pv.available AS variant_available
         FROM cart_items ci
         JOIN products p ON p.id::text = ci.product_id
         LEFT JOIN product_variants pv ON pv.id = ci.variant_id AND ci.variant_id != 0
         WHERE ci.cart_id = $1
         ORDER BY ci.created_at ASC`,
        [cartId]
    );

    return { ...cartRow, items: itemsResult.rows.map(cartItemRow) };
}

// Create an anonymous cart. Save the returned `cart.id` in localStorage.
router.post("/", async (req, res) => {
    try {
        const id = randomUUID();
        await pool.query("INSERT INTO carts (id) VALUES ($1)", [id]);
        const cart = await getCartWithItems(id);

        res.status(201).json({ success: true, cart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to create cart" });
    }
});

// Admin listing for anonymous carts. Only carts still in progress — a cart
// that already converted into a paid order is excluded, otherwise a real
// customer's completed purchase could get mislabeled "abandoned" here.
router.get("/admin/list", requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                c.id,
                c.email,
                c.phone,
                c.full_name,
                c.created_at,
                c.updated_at,
                COALESCE(SUM(ci.quantity), 0)::integer AS item_count,
                COALESCE(SUM(ci.quantity * COALESCE(pv.selling_price, p.selling_price)), 0) AS cart_value,
                CASE
                    WHEN COALESCE(SUM(ci.quantity), 0) = 0 THEN 'empty'
                    WHEN c.updated_at < CURRENT_TIMESTAMP - INTERVAL '24 hours' THEN 'abandoned'
                    ELSE 'active'
                END AS cart_status
             FROM carts c
             LEFT JOIN cart_items ci ON ci.cart_id = c.id
             LEFT JOIN products p ON p.id::text = ci.product_id
             LEFT JOIN product_variants pv ON pv.id = ci.variant_id AND ci.variant_id != 0
             WHERE c.status = 'active'
             GROUP BY c.id, c.email, c.phone, c.full_name, c.created_at, c.updated_at
             ORDER BY c.updated_at DESC`
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            carts: result.rows,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load carts" });
    }
});

// Admin detail view for one cart — full contact info + the items they had
// in cart, for the "View" popup on the abandoned-carts list. Separate from
// the public GET /:cartId below, which is used by a shopper's own browser
// and shouldn't be the thing an admin screen relies on for someone else's
// contact details.
router.get("/admin/:cartId", requireAdmin, async (req, res) => {
    try {
        const cart = await getCartWithItems(req.params.cartId);
        if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

        res.status(200).json({ success: true, cart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load this cart" });
    }
});

router.delete("/admin/:cartId", requireAdmin, async (req, res) => {
    try {
        const existing = await pool.query("SELECT id FROM carts WHERE id = $1", [req.params.cartId]);

        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Cart not found" });
        }

        await pool.query("DELETE FROM carts WHERE id = $1", [req.params.cartId]);

        res.status(200).json({
            success: true,
            message: "Cart deleted successfully",
            cartId: req.params.cartId,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to delete cart" });
    }
});

/* ------------------------------------------------------------------ */
/* Account-linked carts                                                */
/* ------------------------------------------------------------------ */

/** The signed-in customer's active cart, created on first use. */
async function findOrCreateCustomerCart(client, customerId) {
    await client.query("SELECT id FROM customers WHERE id = $1 FOR UPDATE", [customerId]);
    const existing = await client.query(
        "SELECT id FROM carts WHERE active_customer_id = $1 AND status = 'active'",
        [customerId]
    );
    if (existing.rows.length > 0) return existing.rows[0].id;

    const id = randomUUID();
    try {
        await client.query(
            "INSERT INTO carts (id, customer_id, active_customer_id) VALUES ($1, $2, $3)",
            [id, customerId, customerId]
        );
        return id;
    } catch (error) {
        // Two browser requests can both find no active cart and race to create
        // one. The unique key chooses the winner; the loser reads that cart.
        if (!['ER_DUP_ENTRY', '23505'].includes(error.code)) throw error;

        const concurrent = await client.query(
            "SELECT id FROM carts WHERE active_customer_id = $1 AND status = 'active'",
            [customerId]
        );
        if (concurrent.rows.length > 0) return concurrent.rows[0].id;
        throw error;
    }
}

// GET /api/cart/mine — the cart that follows the account rather than the
// browser, so it's still there on another device.
router.get("/mine", requireCustomer, async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const id = await findOrCreateCustomerCart(client, req.customer.id);
        await client.query("COMMIT");
        res.json({ success: true, cart: await getCartWithItems(id) });
    } catch (error) {
        console.error(error);
        await client.query("ROLLBACK");
        res.status(500).json({ success: false, message: "Unable to load your cart" });
    } finally {
        client.release();
    }
});

// POST /api/cart/claim { cartId } — called right after sign-in, so a cart
// filled as a guest survives logging in.
router.post("/claim", requireCustomer, async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const targetId = await findOrCreateCustomerCart(client, req.customer.id);
        const sourceId = req.body.cartId || null;

        if (sourceId && sourceId !== targetId) {
            const source = await client.query(
                "SELECT id FROM carts WHERE id = $1 AND customer_id IS NULL AND status = 'active' FOR UPDATE",
                [sourceId]
            );

            if (source.rows.length > 0) {
                // GREATEST, not a sum: signing in twice with 2 in the guest
                // cart should leave 2, not 4. Taking the larger of the two
                // also means nothing a shopper deliberately added is lost.
                await client.query(
                    `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity, created_at, updated_at)
                     SELECT $1, source.product_id, source.variant_id, source.quantity, source.created_at, source.updated_at
                     FROM cart_items AS source WHERE source.cart_id = $2
                     ON CONFLICT (cart_id, product_id, variant_id)
                     DO UPDATE SET quantity = GREATEST(cart_items.quantity, EXCLUDED.quantity),
                                   updated_at = CURRENT_TIMESTAMP`,
                    [targetId, sourceId]
                );
                await client.query("DELETE FROM carts WHERE id = $1", [sourceId]);
            }
        }

        await client.query("COMMIT");
        res.json({ success: true, cart: await getCartWithItems(targetId) });
    } catch (error) {
        try { await client.query("ROLLBACK"); } catch { /* connection already gone */ }
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to link your cart" });
    } finally {
        client.release();
    }
});

router.use("/:cartId", require("../middleware/requireShoppingOwner").requireShoppingOwner("carts", "cartId"));

router.get("/:cartId", async (req, res) => {
    try {
        const cart = await getCartWithItems(req.params.cartId);
        if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

        res.status(200).json({ success: true, cart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load cart" });
    }
});

// Draft-save for abandoned-cart leads: called as the customer types on the
// checkout form, well before "Place Order"/"Pay Securely". No auth — same
// guest-friendly pattern as the item routes below. Fields are sanitized but
// never required, and saveCartContactFields never overwrites a value already
// captured with a blank one.
router.patch("/:cartId/contact", async (req, res) => {
    try {
        const existing = await pool.query("SELECT id FROM carts WHERE id = $1", [req.params.cartId]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Cart not found" });
        }

        await saveCartContactFields(pool, req.params.cartId, sanitizeDraftContact(req.body));

        const cart = await getCartWithItems(req.params.cartId);
        res.status(200).json({ success: true, cart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to save contact details" });
    }
});

router.post("/:cartId/items", async (req, res) => {
    const client = await pool.connect();
    try {
        const { productId, quantity = 1, variantId } = req.body;
        const validQuantity = parseQuantity(quantity);
        const validVariantId = parseVariantId(variantId);
        if (!productId || !validQuantity || validVariantId === null) {
            return res.status(400).json({ success: false, message: "productId and a positive integer quantity are required" });
        }

        await client.query("BEGIN");
        const cartResult = await client.query(
            "SELECT id FROM carts WHERE id = $1 AND status = 'active' FOR UPDATE",
            [req.params.cartId]
        );
        if (cartResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ success: false, message: "Active cart not found" });
        }

        const productResult = await client.query(
            "SELECT id, quantity, available FROM products WHERE id::text = $1 AND status = 'active'",
            [String(productId)]
        );
        if (productResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ success: false, message: "Active product not found" });
        }

        // A variant id has to actually belong to this product — otherwise the
        // cart could end up pricing one product's line off another's variant.
        if (validVariantId > 0) {
            const variantResult = await client.query(
                "SELECT id FROM product_variants WHERE id = $1 AND product_id = $2 AND available = TRUE",
                [validVariantId, String(productId)]
            );
            if (variantResult.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({ success: false, message: "Selected variant not found for this product" });
            }
        }

        const currentStock = productResult.rows[0];
        const totals = await client.query("SELECT COALESCE(SUM(quantity), 0) AS quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2", [req.params.cartId, String(productId)]);
        if (!currentStock.available || (currentStock.quantity != null && Number(totals.rows[0].quantity) + validQuantity > Number(currentStock.quantity))) {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "The requested quantity is not available in stock" });
        }

        const itemResult = await client.query(
            "SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2 AND variant_id = $3 FOR UPDATE",
            [req.params.cartId, String(productId), validVariantId]
        );
        if (itemResult.rows.length > 0) {
            await client.query(
                `UPDATE cart_items
                 SET quantity = quantity + $4, updated_at = CURRENT_TIMESTAMP
                 WHERE cart_id = $1 AND product_id = $2 AND variant_id = $3`,
                [req.params.cartId, String(productId), validVariantId, validQuantity]
            );
        } else {
            await client.query(
                "INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES ($1, $2, $3, $4)",
                [req.params.cartId, String(productId), validVariantId, validQuantity]
            );
        }
        await client.query("UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE id = $1", [req.params.cartId]);
        await client.query("COMMIT");

        const cart = await getCartWithItems(req.params.cartId);
        res.status(200).json({ success: true, cart });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to add item to cart" });
    } finally {
        client.release();
    }
});

router.patch("/:cartId/items/:productId", async (req, res) => {
    try {
        const validQuantity = parseQuantity(req.body.quantity);
        const validVariantId = parseVariantId(req.body.variantId);
        if (!validQuantity || validVariantId === null) {
            return res.status(400).json({ success: false, message: "A positive integer quantity is required" });
        }

        const existing = await pool.query(
            "SELECT cart_id FROM cart_items WHERE cart_id = $1 AND product_id = $2 AND variant_id = $3",
            [req.params.cartId, req.params.productId, validVariantId]
        );
        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Cart item not found" });
        }

        const stock = await pool.query(
            `SELECT p.quantity, p.available, p.status,
                    (SELECT COALESCE(SUM(ci.quantity), 0) FROM cart_items ci WHERE ci.cart_id = $1 AND ci.product_id = $2 AND ci.variant_id != $3) AS other_quantity
             FROM products p WHERE p.id = $2`, [req.params.cartId, req.params.productId, validVariantId]
        );
        const product = stock.rows[0];
        if (!product || product.status !== "active" || !product.available || (product.quantity != null && Number(product.other_quantity) + validQuantity > Number(product.quantity))) {
            return res.status(409).json({ success: false, message: "The requested quantity is not available in stock" });
        }

        await pool.query(
            `UPDATE cart_items
             SET quantity = $1, updated_at = CURRENT_TIMESTAMP
             WHERE cart_id = $2 AND product_id = $3 AND variant_id = $4`,
            [validQuantity, req.params.cartId, req.params.productId, validVariantId]
        );

        await pool.query("UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE id = $1", [req.params.cartId]);
        const cart = await getCartWithItems(req.params.cartId);
        res.status(200).json({ success: true, cart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to update cart item" });
    }
});

router.delete("/:cartId/items/:productId", async (req, res) => {
    try {
        const validVariantId = parseVariantId(req.query.variantId);
        if (validVariantId === null) {
            return res.status(400).json({ success: false, message: "Invalid variantId" });
        }

        const existing = await pool.query(
            "SELECT cart_id FROM cart_items WHERE cart_id = $1 AND product_id = $2 AND variant_id = $3",
            [req.params.cartId, req.params.productId, validVariantId]
        );
        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Cart item not found" });
        }

        await pool.query(
            "DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2 AND variant_id = $3",
            [req.params.cartId, req.params.productId, validVariantId]
        );

        await pool.query("UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE id = $1", [req.params.cartId]);
        const cart = await getCartWithItems(req.params.cartId);
        res.status(200).json({ success: true, cart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to remove cart item" });
    }
});

module.exports = router;
