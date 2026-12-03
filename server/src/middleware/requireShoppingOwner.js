const pool = require("../config/db");
const { requireCustomer } = require("./requireCustomer");
// Anonymous UUIDs act as guest capabilities. Account containers require a valid owner token.
function requireShoppingOwner(table, param) {
    return async (req, res, next) => {
        try {
            const result = await pool.query(`SELECT customer_id, status FROM ${table} WHERE id = $1`, [req.params[param]]);
            const row = result.rows[0];
            if (!row) return res.status(404).json({ success: false, message: "Shopping list not found" });
            if (row.status !== "active") return res.status(409).json({ success: false, message: "This shopping list is no longer active" });
            if (!row.customer_id) return next();
            return requireCustomer(req, res, () => {
                if (req.customer.id !== row.customer_id) return res.status(403).json({ success: false, message: "This shopping list belongs to another account" });
                next();
            });
        } catch (error) { console.error(error); res.status(500).json({ success: false, message: "Unable to verify shopping list access" }); }
    };
}
module.exports = { requireShoppingOwner };
