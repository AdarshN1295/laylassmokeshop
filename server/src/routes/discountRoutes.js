const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/requireAdmin");
const {
    HttpError,
    listDiscounts,
    getDiscount,
    createDiscount,
    updateDiscount,
    deleteDiscount,
} = require("../services/discountService");

function sendError(res, error, fallbackMessage) {
    if (error instanceof HttpError) {
        return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: fallbackMessage });
}

router.get("/", requireAdmin, async (req, res) => {
    try {
        const discounts = await listDiscounts(pool);
        res.status(200).json({ success: true, count: discounts.length, discounts });
    } catch (error) {
        sendError(res, error, "Unable to load discounts");
    }
});

router.get("/:id", requireAdmin, async (req, res) => {
    try {
        const discount = await getDiscount(pool, req.params.id);
        if (!discount) return res.status(404).json({ success: false, message: "Discount not found" });
        res.status(200).json({ success: true, discount });
    } catch (error) {
        sendError(res, error, "Unable to load this discount");
    }
});

router.post("/", requireAdmin, async (req, res) => {
    try {
        const discount = await createDiscount(pool, req.body);
        res.status(201).json({ success: true, message: "Discount created", discount });
    } catch (error) {
        sendError(res, error, "Unable to create this discount");
    }
});

router.put("/:id", requireAdmin, async (req, res) => {
    try {
        const discount = await updateDiscount(pool, req.params.id, req.body);
        res.status(200).json({ success: true, message: "Discount updated", discount });
    } catch (error) {
        sendError(res, error, "Unable to update this discount");
    }
});

router.delete("/:id", requireAdmin, async (req, res) => {
    try {
        await deleteDiscount(pool, req.params.id);
        res.status(200).json({ success: true, message: "Discount deleted" });
    } catch (error) {
        sendError(res, error, "Unable to delete this discount");
    }
});

module.exports = router;
