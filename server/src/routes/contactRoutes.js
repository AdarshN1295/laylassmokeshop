const express = require("express");
const { randomUUID } = require("crypto");
const pool = require("../config/db");
const { requireAdmin } = require("../middleware/requireAdmin");
const { validateQuery, notifyContactQuery } = require("../services/contactQueries");
const router = express.Router();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const hits = new Map();
setInterval(() => { for (const [ip, value] of hits) if (value.until < Date.now()) hits.delete(ip); }, 900000).unref();
function throttle(req, res, next) {
    const ip = req.ip || "unknown";
    let entry = hits.get(ip);
    if (!entry || entry.until < Date.now()) { entry = { count: 0, until: Date.now() + 900000 }; hits.set(ip, entry); }
    if (++entry.count > 20) return res.status(429).json({ success: false, message: "Too many messages. Please try again later." });
    next();
}
router.post("/", throttle, async (req, res) => {
    let data;
    const id = req.body.submissionId || randomUUID();
    try {
        if (typeof id !== "string" || !UUID.test(id)) throw new Error("Invalid message reference. Please reload and try again.");
        data = validateQuery(req.body);
    } catch (error) { return res.status(400).json({ success: false, message: error.message }); }
    try {
        const existing = (await pool.query("SELECT * FROM contact_queries WHERE id = $1", [id])).rows[0];
        if (existing && Object.keys(data).some(key => existing[key] !== data[key])) return res.status(409).json({ success: false, message: "This reference belongs to a different message. Please submit again with a new reference." });
        await pool.query(`INSERT INTO contact_queries (id, name, email, subject, message, consent)
            VALUES ($1, $2, $3, $4, $5, TRUE) ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id`, [id, data.name, data.email, data.subject, data.message]);
        const stored = (await pool.query("SELECT * FROM contact_queries WHERE id = $1", [id])).rows[0];
        if (Object.keys(data).some(key => stored[key] !== data[key])) return res.status(409).json({ success: false, message: "This reference belongs to a different message. Please submit again with a new reference." });
        // Storage is the durable result. Notification errors never discard a query.
        try { await notifyContactQuery(id); } catch (error) { console.error("Contact notification bookkeeping failed:", error.message); }
        res.status(existing ? 200 : 201).json({ success: true, id, message: "Thank you. Your message has been received and our team will get back to you." });
    } catch (error) {
        console.error("Unable to save contact query:", error.message);
        res.status(500).json({ success: false, message: "Unable to submit your message. Please try again." });
    }
});
router.use(requireAdmin);
router.get("/", async (req, res) => {
    try {
        const page = Math.max(1, Math.min(1000000, parseInt(req.query.page, 10) || 1));
        const limit = 50;
        const search = `%${String(req.query.q || "").trim().toLowerCase().slice(0, 160).replace(/[!%_]/g, value => `!${value}`)}%`;
        const where = "WHERE LOWER(name) LIKE $1 ESCAPE '!' OR LOWER(email) LIKE $1 ESCAPE '!' OR LOWER(subject) LIKE $1 ESCAPE '!'";
        const total = Number((await pool.query(`SELECT COUNT(*) AS total FROM contact_queries ${where}`, [search])).rows[0].total);
        const rows = await pool.query(`SELECT id, name, email, subject, created_at, viewed_at, email_status FROM contact_queries ${where}
            ORDER BY created_at DESC, id LIMIT $2 OFFSET $3`, [search, limit, (page - 1) * limit]);
        res.json({ success: true, queries: rows.rows, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
    } catch (error) { console.error(error); res.status(500).json({ success: false, message: "Unable to load contact queries" }); }
});
router.param("id", (req, res, next, id) => {
    if (!UUID.test(id)) return res.status(400).json({ success: false, message: "Invalid query reference" });
    next();
});
router.get("/:id", async (req, res) => {
    try {
        await pool.query("UPDATE contact_queries SET viewed_at = COALESCE(viewed_at, CURRENT_TIMESTAMP) WHERE id = $1", [req.params.id]);
        const query = (await pool.query("SELECT * FROM contact_queries WHERE id = $1", [req.params.id])).rows[0];
        if (!query) return res.status(404).json({ success: false, message: "Query not found" });
        res.json({ success: true, query });
    } catch (error) { console.error(error); res.status(500).json({ success: false, message: "Unable to load this query" }); }
});
router.post("/:id/retry-email", async (req, res) => {
    try {
        const query = await notifyContactQuery(req.params.id, true);
        if (!query) return res.status(404).json({ success: false, message: "Query not found" });
        res.json({ success: true, query, message: query.email_status === "sent" ? "Email notification sent." : "The query is saved. Email is not delivered yet; check the store mailbox configuration." });
    } catch (error) { console.error(error); res.status(500).json({ success: false, message: "Unable to retry this notification" }); }
});
router.delete("/:id", async (req, res) => {
    try {
        const result = await pool.query("DELETE FROM contact_queries WHERE id = $1", [req.params.id]);
        if (!result.rowCount) return res.status(404).json({ success: false, message: "Query not found" });
        res.json({ success: true });
    } catch (error) { console.error(error); res.status(500).json({ success: false, message: "Unable to delete this query" }); }
});
module.exports = router;
