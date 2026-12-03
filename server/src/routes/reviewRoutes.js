const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/requireAdmin");
const {
    HttpError,
    createReview,
    listReviews,
    listApprovedReviews,
    updateReviewStatus,
    deleteReview,
} = require("../services/reviewService");

function sendError(res, error, fallbackMessage) {
    if (error instanceof HttpError) {
        return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: fallbackMessage });
}

// Public — submit a review. No auth: anyone browsing the storefront can
// write one. Always lands as "pending" — see reviewService.createReview.
const hits = new Map();
setInterval(() => { for (const [ip, value] of hits) if (value.until < Date.now()) hits.delete(ip); }, 900000).unref();
function throttle(req, res, next) {
    let entry = hits.get(req.ip);
    if (!entry || entry.until < Date.now()) { entry = { count: 0, until: Date.now() + 900000 }; hits.set(req.ip, entry); }
    if (++entry.count > 20) return res.status(429).json({ success: false, message: "Too many reviews. Please try again later." });
    next();
}
router.post("/", throttle, async (req, res) => {
    try {
        const review = await createReview(pool, req.body);
        res.status(201).json({
            success: true,
            message: "Thanks for your review — it'll appear once approved.",
            review,
        });
    } catch (error) {
        sendError(res, error, "Unable to submit this review");
    }
});

// Public — only ever the approved ones, for ReviewCards.jsx.
router.get("/public/list", async (req, res) => {
    try {
        const productId = req.query.productId;
        if (productId !== undefined && (typeof productId !== "string" || !productId.trim() || productId.length > 255)) return res.status(400).json({ success: false, message: "Invalid product reference." });
        const reviews = await listApprovedReviews(pool, productId);
        res.status(200).json({ success: true, count: reviews.length, reviews });
    } catch (error) {
        sendError(res, error, "Unable to load reviews");
    }
});

// Admin — every status, for the moderation tab.
router.get("/", requireAdmin, async (req, res) => {
    try {
        const reviews = await listReviews(pool, { status: req.query.status });
        res.status(200).json({ success: true, count: reviews.length, reviews });
    } catch (error) {
        sendError(res, error, "Unable to load reviews");
    }
});

router.patch("/:id/status", requireAdmin, async (req, res) => {
    try {
        const review = await updateReviewStatus(pool, req.params.id, req.body.status);
        res.status(200).json({ success: true, review });
    } catch (error) {
        sendError(res, error, "Unable to update this review");
    }
});

router.delete("/:id", requireAdmin, async (req, res) => {
    try {
        await deleteReview(pool, req.params.id);
        res.status(200).json({ success: true, message: "Review deleted" });
    } catch (error) {
        sendError(res, error, "Unable to delete this review");
    }
});

module.exports = router;
