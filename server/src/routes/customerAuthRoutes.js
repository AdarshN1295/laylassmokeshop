// Customer sign-in by email OTP.
//
//   POST /api/auth/request-otp   { email }       -> { expiresInSeconds, otpLength }
//   POST /api/auth/verify-otp    { email, code } -> { accessToken, customer }
//   POST /api/auth/refresh       (refresh cookie)  -> { accessToken, customer }
//   POST /api/auth/logout        (refresh cookie)
//   POST /api/auth/logout-all    (bearer)
//   GET  /api/auth/me            (bearer)
//   PATCH /api/auth/me           (bearer)  name / email / marketing opt-in
//   GET  /api/auth/orders        (bearer)  the signed-in customer's own orders
//   GET    /api/auth/addresses      (bearer)  the signed-in customer's address book
//   POST   /api/auth/addresses      (bearer)  add an address
//   PUT    /api/auth/addresses/:id  (bearer)  edit an address
//   DELETE /api/auth/addresses/:id  (bearer)  remove an address
//
// Signing in creates the customer if this is a new email — there is no
// separate sign-up step.

const express = require("express");
const router = express.Router();
const { randomUUID } = require("crypto");

const pool = require("../config/db");
const { requireCustomer } = require("../middleware/requireCustomer");
const { EMAIL_RE, clean, validateShippingAddress } = require("../services/validation");
const { toPublicOrder } = require("../services/orderService");
const {
    AuthError,
    normaliseEmail,
    formatDestination,
    issueOtp,
    verifyOtp,
    findOrCreateCustomer,
    findCustomerById,
    registerLogin,
    toPublicCustomer,
    signAccessToken,
    createSession,
    findLiveSession,
    revokeSession,
    revokeAllSessions,
    readCookie,
    setRefreshCookie,
    clearRefreshCookie,
    REFRESH_COOKIE,
} = require("../services/customerAuth");

function sendError(res, error, fallback) {
    if (error instanceof AuthError) {
        return res.status(error.status).json({ success: false, message: error.message, code: error.code });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: fallback });
}

function clientIp(req) {
    return (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.ip || null;
}

function readOtpDestination(body = {}) {
    const email = normaliseEmail(body.email || body.identifier);
    if (!email) throw new AuthError(400, "Enter a valid email address", "INVALID_EMAIL");
    return { email };
}

/* ------------------------------------------------------------------ */
/* Per-IP throttle                                                     */
/* ------------------------------------------------------------------ */

// The per-destination limits in customerAuth stop one phone/email being
// hammered. This stops one machine walking through a list of destinations.
// In-memory is fine for a single process; move to Redis before running more
// than one.
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX = 30;
const hits = new Map();

setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
        if (now > entry.resetAt) hits.delete(ip);
    }
}, RATE_WINDOW_MS).unref();

function rateLimit(req, res, next) {
    const ip = clientIp(req) || "unknown";
    const now = Date.now();
    const entry = hits.get(ip);

    if (!entry || now > entry.resetAt) {
        hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
        return next();
    }

    entry.count += 1;
    if (entry.count > RATE_MAX) {
        const minutes = Math.ceil((entry.resetAt - now) / 60000);
        return res.status(429).json({
            success: false,
            message: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
            code: "RATE_LIMITED",
        });
    }
    next();
}

/* ------------------------------------------------------------------ */
/* Request a code                                                      */
/* ------------------------------------------------------------------ */

router.post("/request-otp", rateLimit, async (req, res) => {
    try {
        const destination = readOtpDestination(req.body);

        const result = await issueOtp(destination, { ip: clientIp(req) });

        res.json({
            success: true,
            message: `Code sent to ${formatDestination(destination)}`,
            channel: destination.email ? "email" : "phone",
            phone: destination.phone || null,
            email: destination.email || null,
            expiresInSeconds: result.expiresInSeconds,
            resendInSeconds: result.resendInSeconds,
            otpLength: result.otpLength,
        });
    } catch (error) {
        sendError(res, error, "Unable to send a code right now");
    }
});

/* ------------------------------------------------------------------ */
/* Verify and sign in                                                  */
/* ------------------------------------------------------------------ */

router.post("/verify-otp", rateLimit, async (req, res) => {
    try {
        const destination = readOtpDestination(req.body);

        const code = String(req.body.code || "").trim();
        if (!/^\d{4}$/.test(code)) {
            throw new AuthError(400, "Enter the 4-digit OTP code", "INVALID_CODE");
        }

        await verifyOtp(destination, code);

        const { customer, created } = await findOrCreateCustomer(destination);
        await registerLogin(customer.id);

        const { token: refreshToken } = await createSession(customer.id, {
            userAgent: req.headers["user-agent"],
            ip: clientIp(req),
        });
        setRefreshCookie(res, refreshToken);

        const fresh = await findCustomerById(customer.id);
        res.json({
            success: true,
            isNewCustomer: created,
            accessToken: signAccessToken(fresh),
            customer: toPublicCustomer(fresh),
        });
    } catch (error) {
        sendError(res, error, "Unable to sign you in right now");
    }
});

/* ------------------------------------------------------------------ */
/* Refresh — rotates the token on every call                           */
/* ------------------------------------------------------------------ */

router.post("/refresh", async (req, res) => {
    try {
        const presented = readCookie(req, REFRESH_COOKIE);
        const session = await findLiveSession(presented);

        if (!session) {
            clearRefreshCookie(res);
            throw new AuthError(401, "Please sign in again", "NO_SESSION");
        }

        const customer = await findCustomerById(session.customer_id);
        if (!customer) {
            await revokeSession(presented);
            clearRefreshCookie(res);
            throw new AuthError(401, "Please sign in again", "NO_CUSTOMER");
        }

        const rotated = await pool.query(
            "UPDATE customer_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1 AND revoked_at IS NULL",
            [require("crypto").createHash("sha256").update(presented).digest("hex")]
        );
        if (rotated.rowCount !== 1) {
            throw new AuthError(401, "Please sign in again", "SESSION_ALREADY_REFRESHED");
        }
        const { token: nextToken } = await createSession(customer.id, {
            userAgent: req.headers["user-agent"],
            ip: clientIp(req),
        });
        setRefreshCookie(res, nextToken);

        res.json({
            success: true,
            accessToken: signAccessToken(customer),
            customer: toPublicCustomer(customer),
        });
    } catch (error) {
        sendError(res, error, "Unable to refresh your session");
    }
});

/* ------------------------------------------------------------------ */
/* Sign out                                                            */
/* ------------------------------------------------------------------ */

router.post("/logout", async (req, res) => {
    try {
        await revokeSession(readCookie(req, REFRESH_COOKIE));
        clearRefreshCookie(res);
        res.json({ success: true });
    } catch (error) {
        sendError(res, error, "Unable to sign you out");
    }
});

router.post("/logout-all", requireCustomer, async (req, res) => {
    try {
        await revokeAllSessions(req.customer.id);
        await pool.query(
            "UPDATE customers SET token_version = token_version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1",
            [req.customer.id]
        );
        clearRefreshCookie(res);
        res.json({ success: true });
    } catch (error) {
        sendError(res, error, "Unable to sign out everywhere");
    }
});

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

router.get("/me", requireCustomer, (req, res) => {
    res.json({ success: true, customer: req.customer });
});

// What a first-time customer fills in after signing in — OTP may only give us
// an email address.
router.patch("/me", requireCustomer, async (req, res) => {
    try {
        const fullName = req.body.fullName === undefined ? undefined : clean(req.body.fullName);
        const email =
            req.body.email === undefined ? undefined : clean(req.body.email, 255).toLowerCase();

        if (email && !EMAIL_RE.test(email)) {
            throw new AuthError(400, "Enter a valid email address", "INVALID_EMAIL");
        }

        if (email !== undefined && email !== req.customer.email) {
            throw new AuthError(400, "Contact support to change your verified sign-in email", "EMAIL_CHANGE_REQUIRES_VERIFICATION");
        }

        const acceptsMarketing =
            req.body.acceptsMarketing === undefined ? undefined : Boolean(req.body.acceptsMarketing);

        // COALESCE keeps a field untouched when the request didn't mention it,
        // so a form that only edits the name can't blank out the email.
        await pool.query(
            `UPDATE customers
             SET full_name = COALESCE($2, full_name),
                 email = COALESCE($3, email),
                 accepts_marketing = COALESCE($4, accepts_marketing),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [
                req.customer.id,
                fullName === undefined || fullName === "" ? null : fullName,
                email === undefined || email === "" ? null : email,
                acceptsMarketing === undefined ? null : acceptsMarketing,
            ]
        );

        const result = await pool.query("SELECT * FROM customers WHERE id = $1", [req.customer.id]);
        res.json({ success: true, customer: toPublicCustomer(result.rows[0]) });
    } catch (error) {
        // customers_email_key: this address already belongs to another account.
        if (error.code === "23505" || error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "That email is already used by another account",
                code: "EMAIL_TAKEN",
            });
        }
        sendError(res, error, "Unable to save your details");
    }
});

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

// Scoped to req.customer.id from the token — there is no id in the URL to
// tamper with, so this can only ever return the signed-in customer's own
// orders.
router.get("/orders", requireCustomer, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC",
            [req.customer.id]
        );
        res.json({
            success: true,
            count: result.rows.length,
            orders: result.rows.map(toPublicOrder),
        });
    } catch (error) {
        sendError(res, error, "Unable to load your orders");
    }
});

/* ------------------------------------------------------------------ */
/* Address book                                                        */
/* ------------------------------------------------------------------ */

function toPublicAddress(row) {
    return {
        id: row.id,
        label: row.label,
        fullName: row.full_name,
        phone: row.phone,
        address1: row.address1,
        address2: row.address2,
        city: row.city,
        state: row.state,
        pincode: row.pincode,
        zipCode: row.pincode,
        country: row.country,
        isDefault: Boolean(row.is_default),
    };
}

// Every request below is scoped to req.customer.id from the token, and the
// :id in the URL is only ever used together with that — there is no way to
// read or touch another customer's address.

router.get("/addresses", requireCustomer, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM customer_addresses WHERE customer_id = $1 ORDER BY is_default DESC, created_at DESC",
            [req.customer.id]
        );
        res.json({ success: true, addresses: result.rows.map(toPublicAddress) });
    } catch (error) {
        sendError(res, error, "Unable to load your addresses");
    }
});

router.post("/addresses", requireCustomer, async (req, res) => {
    const client = await pool.connect();
    try {
        const { address, error } = validateShippingAddress(req.body);
        if (error) return res.status(400).json({ success: false, message: error });

        const label = clean(req.body.label, 60) || null;

        const existing = await client.query(
            "SELECT COUNT(*)::int AS count FROM customer_addresses WHERE customer_id = $1",
            [req.customer.id]
        );
        // The first address in the book is always the default — there's no
        // useful meaning to "not default" when it's the only one.
        const isDefault = existing.rows[0].count === 0 || req.body.isDefault === true;

        await client.query("BEGIN");
        if (isDefault) {
            await client.query(
                "UPDATE customer_addresses SET is_default = FALSE WHERE customer_id = $1",
                [req.customer.id]
            );
        }

        const id = randomUUID();
        await client.query(
            `INSERT INTO customer_addresses
                 (id, customer_id, label, full_name, phone, address1, address2, city, state, pincode, country, is_default)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
            [
                id, req.customer.id, label, address.fullName, address.phone, address.address1,
                address.address2 || null, address.city, address.state, address.pincode,
                address.country, isDefault,
            ]
        );
        await client.query("COMMIT");

        const result = await pool.query("SELECT * FROM customer_addresses WHERE id = $1", [id]);
        res.status(201).json({ success: true, address: toPublicAddress(result.rows[0]) });
    } catch (error) {
        await client.query("ROLLBACK");
        sendError(res, error, "Unable to save this address");
    } finally {
        client.release();
    }
});

router.put("/addresses/:id", requireCustomer, async (req, res) => {
    const client = await pool.connect();
    try {
        const owned = await client.query(
            "SELECT id FROM customer_addresses WHERE id = $1 AND customer_id = $2",
            [req.params.id, req.customer.id]
        );
        if (owned.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Address not found" });
        }

        const { address, error } = validateShippingAddress(req.body);
        if (error) return res.status(400).json({ success: false, message: error });

        const label = clean(req.body.label, 60) || null;
        const isDefault = req.body.isDefault === true;

        await client.query("BEGIN");
        if (isDefault) {
            await client.query(
                "UPDATE customer_addresses SET is_default = FALSE WHERE customer_id = $1",
                [req.customer.id]
            );
        }

        await client.query(
            `UPDATE customer_addresses
             SET label = $3, full_name = $4, phone = $5, address1 = $6, address2 = $7,
                 city = $8, state = $9, pincode = $10, country = $11,
                 is_default = CASE WHEN $12 THEN TRUE ELSE is_default END,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1 AND customer_id = $2`,
            [
                req.params.id, req.customer.id, label, address.fullName, address.phone,
                address.address1, address.address2 || null, address.city, address.state,
                address.pincode, address.country, isDefault,
            ]
        );
        await client.query("COMMIT");

        const result = await pool.query("SELECT * FROM customer_addresses WHERE id = $1", [req.params.id]);
        res.json({ success: true, address: toPublicAddress(result.rows[0]) });
    } catch (error) {
        await client.query("ROLLBACK");
        sendError(res, error, "Unable to update this address");
    } finally {
        client.release();
    }
});

router.delete("/addresses/:id", requireCustomer, async (req, res) => {
    const client = await pool.connect();
    try {
        const target = await client.query(
            "SELECT id, is_default FROM customer_addresses WHERE id = $1 AND customer_id = $2",
            [req.params.id, req.customer.id]
        );
        if (target.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Address not found" });
        }

        await client.query("BEGIN");
        await client.query("DELETE FROM customer_addresses WHERE id = $1", [req.params.id]);

        // Deleting the default leaves nothing marked default — promote the
        // most recently added remaining address instead of leaving the book
        // in a state where no address is the default.
        if (target.rows[0].is_default) {
            const remaining = await client.query(
                "SELECT id FROM customer_addresses WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 1",
                [req.customer.id]
            );
            if (remaining.rows.length > 0) {
                await client.query("UPDATE customer_addresses SET is_default = TRUE WHERE id = $1", [
                    remaining.rows[0].id,
                ]);
            }
        }
        await client.query("COMMIT");

        res.json({ success: true });
    } catch (error) {
        await client.query("ROLLBACK");
        sendError(res, error, "Unable to delete this address");
    } finally {
        client.release();
    }
});

module.exports = router;
