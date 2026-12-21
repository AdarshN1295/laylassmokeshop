// Admin-managed discount codes: CRUD for the "Discounts" admin tab, plus
// resolveDiscount() — the DB-backed replacement for what used to be a
// hardcoded COUPONS object in services/pricing.js.
//
// Usage-limit and one-per-customer are counted off `orders.status = 'confirmed'`
// rather than a separate counter column — an order only ever reaches that
// status once it's genuinely placed (COD immediately, Razorpay once
// markOrderPaid runs), so this can't be inflated by abandoned or failed
// attempts, and there's nothing to keep in sync.

const pool = require("../config/db");
const { round2 } = require("./pricing");

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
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

function discountRow(row) {
    if (!row) return row;
    return {
        ...row,
        value: Number(row.value),
        min_subtotal: row.min_subtotal != null ? Number(row.min_subtotal) : null,
        max_subtotal: row.max_subtotal != null ? Number(row.max_subtotal) : null,
        usage_limit: row.usage_limit != null ? Number(row.usage_limit) : null,
        one_per_customer: Boolean(row.one_per_customer),
        is_active: Boolean(row.is_active),
        product_ids: parseJsonField(row.product_ids, []),
    };
}

/* ------------------------------------------------------------------ */
/* Admin CRUD                                                          */
/* ------------------------------------------------------------------ */

async function countConfirmedUsage(db, code) {
    const result = await db.query(
        "SELECT COUNT(*)::int AS count FROM orders WHERE coupon_code = $1 AND status = 'confirmed'",
        [code]
    );
    return Number(result.rows[0]?.count || 0);
}

async function listDiscounts(db = pool) {
    const result = await db.query("SELECT * FROM discounts ORDER BY created_at DESC");
    const rows = result.rows.map(discountRow);
    return Promise.all(
        rows.map(async (row) => ({ ...row, usage_count: await countConfirmedUsage(db, row.code) }))
    );
}

async function getDiscount(db, id) {
    const result = await db.query("SELECT * FROM discounts WHERE id = $1", [id]);
    const row = discountRow(result.rows[0]);
    if (!row) return null;
    return { ...row, usage_count: await countConfirmedUsage(db, row.code) };
}

function sanitizeInput(input = {}) {
    const title = String(input.title || "").trim().slice(0, 120);
    const code = String(input.code || "").trim().toUpperCase().slice(0, 40);
    const type = input.type === "percent" ? "percent" : input.type === "flat" ? "flat" : null;
    const value = Number(input.value);
    const minSubtotal = input.minSubtotal === "" || input.minSubtotal == null ? null : Number(input.minSubtotal);
    const maxSubtotal = input.maxSubtotal === "" || input.maxSubtotal == null ? null : Number(input.maxSubtotal);
    const startsAt = input.startsAt || null;
    const endsAt = input.endsAt || null;
    const usageLimit = input.usageLimit === "" || input.usageLimit == null ? null : Number(input.usageLimit);
    const onePerCustomer = input.onePerCustomer === true;
    const isActive = input.isActive !== false;
    const productIds = Array.isArray(input.productIds)
        ? input.productIds.map((id) => String(id)).filter(Boolean)
        : [];

    if (!title) throw new HttpError(400, "A title is required.");
    if (!code) throw new HttpError(400, "A code is required.");
    if (!type) throw new HttpError(400, "Type must be either \"percent\" or \"flat\".");
    if (!Number.isFinite(value) || value <= 0) throw new HttpError(400, "Value must be a positive number.");
    if (type === "percent" && value > 100) throw new HttpError(400, "A percentage discount can't exceed 100%.");
    if (minSubtotal != null && (!Number.isFinite(minSubtotal) || minSubtotal < 0)) {
        throw new HttpError(400, "Minimum order value must be a non-negative number.");
    }
    if (maxSubtotal != null && (!Number.isFinite(maxSubtotal) || maxSubtotal < 0)) {
        throw new HttpError(400, "Maximum order value must be a non-negative number.");
    }
    if (minSubtotal != null && maxSubtotal != null && minSubtotal > maxSubtotal) {
        throw new HttpError(400, "Minimum order value can't be greater than the maximum.");
    }
    if (usageLimit != null && (!Number.isInteger(usageLimit) || usageLimit < 1)) {
        throw new HttpError(400, "Usage limit must be a whole number of at least 1.");
    }
    if (startsAt && endsAt && new Date(startsAt) > new Date(endsAt)) {
        throw new HttpError(400, "The start date can't be after the end date.");
    }

    return {
        title, code, type, value, minSubtotal, maxSubtotal, startsAt, endsAt,
        usageLimit, onePerCustomer, isActive, productIds,
    };
}

async function assertCodeAvailable(db, code, excludeId) {
    const result = excludeId
        ? await db.query("SELECT id FROM discounts WHERE code = $1 AND id != $2", [code, excludeId])
        : await db.query("SELECT id FROM discounts WHERE code = $1", [code]);
    if (result.rows.length > 0) {
        throw new HttpError(409, `The code "${code}" is already in use.`);
    }
}

async function createDiscount(db, input) {
    const { randomUUID } = require("crypto");
    const clean = sanitizeInput(input);
    await assertCodeAvailable(db, clean.code);

    const id = randomUUID();
    await db.query(
        `INSERT INTO discounts (
            id, title, code, type, value, min_subtotal, max_subtotal,
            starts_at, ends_at, usage_limit, one_per_customer, product_ids, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
            id, clean.title, clean.code, clean.type, clean.value, clean.minSubtotal, clean.maxSubtotal,
            clean.startsAt, clean.endsAt, clean.usageLimit, clean.onePerCustomer,
            JSON.stringify(clean.productIds), clean.isActive,
        ]
    );

    return getDiscount(db, id);
}

async function updateDiscount(db, id, input) {
    const existing = await db.query("SELECT id FROM discounts WHERE id = $1", [id]);
    if (existing.rows.length === 0) throw new HttpError(404, "Discount not found.");

    const clean = sanitizeInput(input);
    await assertCodeAvailable(db, clean.code, id);

    await db.query(
        `UPDATE discounts
         SET title = $1, code = $2, type = $3, value = $4, min_subtotal = $5, max_subtotal = $6,
             starts_at = $7, ends_at = $8, usage_limit = $9, one_per_customer = $10,
             product_ids = $11, is_active = $12, updated_at = CURRENT_TIMESTAMP
         WHERE id = $13`,
        [
            clean.title, clean.code, clean.type, clean.value, clean.minSubtotal, clean.maxSubtotal,
            clean.startsAt, clean.endsAt, clean.usageLimit, clean.onePerCustomer,
            JSON.stringify(clean.productIds), clean.isActive, id,
        ]
    );

    return getDiscount(db, id);
}

async function deleteDiscount(db, id) {
    const existing = await db.query("SELECT id FROM discounts WHERE id = $1", [id]);
    if (existing.rows.length === 0) throw new HttpError(404, "Discount not found.");
    await db.query("DELETE FROM discounts WHERE id = $1", [id]);
}

/* ------------------------------------------------------------------ */
/* Checkout-facing resolution                                          */
/* ------------------------------------------------------------------ */

const INVALID_MESSAGE = "Invalid or expired coupon code.";

async function countCustomerUsage(db, code, { customerEmail, customerPhone }) {
    if (!customerEmail && !customerPhone) return 0;
    const result = await db.query(
        `SELECT COUNT(*)::int AS count FROM orders
         WHERE coupon_code = $1 AND status = 'confirmed'
           AND ((customer_info->>'email' = $2 AND $2 IS NOT NULL)
             OR (customer_info->>'phone' = $3 AND $3 IS NOT NULL))`,
        [code, customerEmail || null, customerPhone || null]
    );
    return Number(result.rows[0]?.count || 0);
}

/**
 * items: the same shape quoteCart already builds (product_id, line_total, ...).
 * Returns { code, discountAmount, message } — code is null whenever the
 * discount doesn't apply, in which case discountAmount is always 0.
 */
async function resolveDiscount(db, couponCode, { subtotal, items = [], customerEmail, customerPhone } = {}) {
    const code = String(couponCode || "").trim().toUpperCase();
    if (!code) return { code: null, discountAmount: 0, message: null };

    const result = await db.query("SELECT * FROM discounts WHERE code = $1", [code]);
    const discount = discountRow(result.rows[0]);

    if (!discount || !discount.is_active) {
        return { code: null, discountAmount: 0, message: INVALID_MESSAGE };
    }

    const now = new Date();
    if (discount.starts_at && now < new Date(discount.starts_at)) {
        return { code: null, discountAmount: 0, message: INVALID_MESSAGE };
    }
    if (discount.ends_at && now > new Date(discount.ends_at)) {
        return { code: null, discountAmount: 0, message: INVALID_MESSAGE };
    }

    // A product-restricted discount only counts against the subtotal of the
    // matching line items, not the whole cart.
    let base = subtotal;
    if (discount.product_ids.length > 0) {
        const idSet = new Set(discount.product_ids);
        base = round2(
            items.filter((item) => idSet.has(String(item.product_id)))
                .reduce((sum, item) => sum + Number(item.line_total), 0)
        );
        if (base <= 0) {
            return { code: null, discountAmount: 0, message: "This code doesn't apply to the items in your cart." };
        }
    }

    if (discount.min_subtotal != null && base < discount.min_subtotal) {
        return {
            code: null,
            discountAmount: 0,
            message: `This code needs a minimum order of $${discount.min_subtotal.toFixed(2)}.`,
        };
    }
    if (discount.max_subtotal != null && base > discount.max_subtotal) {
        return {
            code: null,
            discountAmount: 0,
            message: `This code only applies to orders up to $${discount.max_subtotal.toFixed(2)}.`,
        };
    }

    if (discount.usage_limit != null) {
        const used = await countConfirmedUsage(db, code);
        if (used >= discount.usage_limit) {
            return { code: null, discountAmount: 0, message: INVALID_MESSAGE };
        }
    }

    if (discount.one_per_customer && (customerEmail || customerPhone)) {
        const usedByThisCustomer = await countCustomerUsage(db, code, { customerEmail, customerPhone });
        if (usedByThisCustomer > 0) {
            return { code: null, discountAmount: 0, message: "You've already used this code." };
        }
    }

    const discountAmount =
        discount.type === "percent" ? round2((base * discount.value) / 100) : Math.min(discount.value, base);

    return { code, discountAmount, productIds: discount.product_ids, message: `Coupon applied — you saved $${discountAmount.toFixed(2)}.` };
}

module.exports = {
    HttpError,
    listDiscounts,
    getDiscount,
    createDiscount,
    updateDiscount,
    deleteDiscount,
    resolveDiscount,
};
