// Customer-submitted testimonials: public submission + admin moderation.
// A review is never visible on the storefront until an admin approves it —
// see reviewRoutes.js for which endpoints are public vs requireAdmin-gated.

const { randomUUID } = require("crypto");
const { clean } = require("./validation");

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const STATUSES = ["pending", "approved", "hidden", "rejected"];

function reviewRow(row) {
    if (!row) return row;
    return { ...row, status: row.status === "rejected" ? "hidden" : row.status, rating: Number(row.rating) };
}

function sanitizeSubmission(input = {}) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new HttpError(400, "Invalid review.");
    for (const [key, limit] of [["reviewerName", 120], ["title", 150], ["message", 2000]]) {
        if (typeof input[key] !== "string" || input[key].trim().length > limit) throw new HttpError(400, `Invalid ${key}; maximum ${limit} characters.`);
    }
    const reviewerName = clean(input.reviewerName, 120);
    const title = clean(input.title, 150);
    const message = clean(input.message, 2000);
    const rating = Number(input.rating);

    if (!reviewerName) throw new HttpError(400, "Your name is required.");
    if (!title) throw new HttpError(400, "A review title is required.");
    if (message.length < 10) throw new HttpError(400, "Please write a few words about your experience.");
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new HttpError(400, "Select a star rating from 1 to 5.");
    }

    return { reviewerName, title, message, rating };
}

async function createReview(db, input) {
    const sanitized = sanitizeSubmission(input);
    const productId = input.productId;
    if (typeof productId !== "string" || !productId.trim() || productId.length > 255) throw new HttpError(400, "Choose a product to review.");
    const product = await db.query("SELECT id FROM products WHERE id = $1", [productId]);
    if (!product.rows.length) throw new HttpError(404, "Product not found.");
    const id = randomUUID();

    // Always pending, regardless of anything the request tried to set — a
    // review only ever becomes visible once an admin approves it.
    await db.query(
        `INSERT INTO reviews (id, reviewer_name, title, message, rating, status, product_id)
         VALUES ($1, $2, $3, $4, $5, 'pending', $6)`,
        [id, sanitized.reviewerName, sanitized.title, sanitized.message, sanitized.rating, productId]
    );

    const result = await db.query("SELECT * FROM reviews WHERE id = $1", [id]);
    return reviewRow(result.rows[0]);
}

async function listReviews(db, { status } = {}) {
    if (status) {
        const result = await db.query(
            "SELECT r.*, p.title AS product_title FROM reviews r LEFT JOIN products p ON p.id = r.product_id WHERE r.status = $1 ORDER BY r.created_at DESC",
            [status]
        );
        return result.rows.map(reviewRow);
    }
    const result = await db.query("SELECT r.*, p.title AS product_title FROM reviews r LEFT JOIN products p ON p.id = r.product_id ORDER BY r.created_at DESC");
    return result.rows.map(reviewRow);
}

async function listApprovedReviews(db, productId) {
    const result = await db.query(
        `SELECT id, reviewer_name, title, message, rating, product_id, created_at FROM reviews WHERE status = 'approved' ${productId ? "AND product_id = $1" : ""} ORDER BY created_at DESC`, productId ? [productId] : []
    );
    return result.rows.map(reviewRow);
}

function validateId(id) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new HttpError(400, "Invalid review reference.");
}
async function updateReviewStatus(db, id, status) {
    validateId(id);
    if (!STATUSES.includes(status)) {
        throw new HttpError(400, `Status must be one of: ${STATUSES.join(", ")}.`);
    }

    const result = await db.query(
        `UPDATE reviews SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [id, status]
    );
    if (result.rowCount === 0) throw new HttpError(404, "Review not found.");

    const updated = await db.query("SELECT * FROM reviews WHERE id = $1", [id]);
    return reviewRow(updated.rows[0]);
}

async function deleteReview(db, id) {
    validateId(id);
    const result = await db.query("DELETE FROM reviews WHERE id = $1", [id]);
    if (result.rowCount === 0) throw new HttpError(404, "Review not found.");
}

module.exports = {
    HttpError,
    createReview,
    listReviews,
    listApprovedReviews,
    updateReviewStatus,
    deleteReview,
};
