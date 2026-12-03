// Admin authentication primitives: password hashing, JWT access tokens,

// refresh sessions, lockout policy and the refresh cookie.

//

// Token model

// -----------

// Access token  — JWT, 15 minutes, sent as `Authorization: Bearer <token>`,

//                 held only in memory by the browser (never localStorage, so

//                 an XSS bug can't walk away with a long-lived credential).

// Refresh token — 64 random bytes, 7 days, delivered as an httpOnly cookie

//                 scoped to /api/admin/auth. Only its SHA-256 lives in the

//                 database, and it is rotated on every use.



const crypto = require("crypto");

const bcrypt = require("bcrypt");

const jwt = require("jsonwebtoken");

const { randomUUID } = require("crypto");



const pool = require("../config/db");

const mailer = require("./mailer");



const ACCESS_TOKEN_TTL = "15m";

const REFRESH_TOKEN_DAYS = 7;

const BCRYPT_ROUNDS = 12;



const MAX_FAILED_ATTEMPTS = 5;

const LOCK_MINUTES = 15;

const PASSWORD_OTP_LENGTH = 4;

const PASSWORD_OTP_TTL_MINUTES = positiveIntegerEnv("ADMIN_PASSWORD_OTP_TTL_MINUTES", 10, { min: 1, max: 60 });

const PASSWORD_OTP_MAX_ATTEMPTS = positiveIntegerEnv("ADMIN_PASSWORD_OTP_MAX_ATTEMPTS", 5, { min: 1, max: 10 });

const PASSWORD_OTP_RESEND_SECONDS = positiveIntegerEnv("ADMIN_PASSWORD_OTP_RESEND_SECONDS", 30, { min: 10, max: 300 });

const PASSWORD_OTP_MAX_PER_HOUR = positiveIntegerEnv("ADMIN_PASSWORD_OTP_MAX_PER_HOUR", 5, { min: 1, max: 20 });



const JWT_ISSUER = "laylas-api";

const JWT_AUDIENCE = "laylas-admin";



const REFRESH_COOKIE = "laylas_admin_refresh";

const REFRESH_COOKIE_PATH = "/api/admin/auth";



class AuthError extends Error {

    constructor(status, message, code) {

        super(message);

        this.status = status;

        this.code = code;

    }

}



function positiveIntegerEnv(name, fallback, { min = 1, max = 999 } = {}) {

    const value = Number(process.env[name]);

    if (!Number.isInteger(value)) return fallback;

    return Math.min(max, Math.max(min, value));

}



function requireSecret() {

    const secret = process.env.JWT_SECRET;

    // A signing key that isn't set (or is a leftover placeholder) would mean

    // anyone could mint their own admin token. Fail loudly instead.

    if (!secret || secret.length < 16) {

        throw new AuthError(500, "Server auth is misconfigured", "NO_SECRET");

    }

    return secret;

}



/* ------------------------------------------------------------------ */

/* Passwords                                                           */

/* ------------------------------------------------------------------ */



const PASSWORD_MIN = 10;



/** Returns an error string, or "" when the password is acceptable. */

function validatePasswordStrength(password) {

    const value = String(password || "");

    if (value.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;

    if (!/[a-z]/.test(value)) return "Include at least one lowercase letter.";

    if (!/[A-Z]/.test(value)) return "Include at least one uppercase letter.";

    if (!/\d/.test(value)) return "Include at least one number.";

    if (!/[^A-Za-z0-9]/.test(value)) return "Include at least one symbol.";

    if (/^\s|\s$/.test(value)) return "Remove the leading or trailing space.";

    return "";

}



function hashPassword(password) {

    return bcrypt.hash(password, BCRYPT_ROUNDS);

}



function verifyPassword(password, hash) {

    return bcrypt.compare(password, hash);

}



/* ------------------------------------------------------------------ */

/* Password change OTP                                                 */

/* ------------------------------------------------------------------ */



function generatePasswordOtp() {

    return String(crypto.randomInt(0, 10 ** PASSWORD_OTP_LENGTH)).padStart(PASSWORD_OTP_LENGTH, "0");

}



function passwordOtpKey(admin) {

    return `admin-password:${admin.id}:${String(admin.email || "").trim().toLowerCase()}`;

}



function hashPasswordOtp(admin, code) {

    return crypto

        .createHmac("sha256", requireSecret())

        .update(`${passwordOtpKey(admin)}:${code}`)

        .digest("hex");

}



function passwordOtpMatches(admin, code, storedHash) {

    const candidate = Buffer.from(hashPasswordOtp(admin, code));

    const stored = Buffer.from(String(storedHash || ""));

    if (candidate.length !== stored.length) return false;

    return crypto.timingSafeEqual(candidate, stored);

}



async function sendPasswordOtpEmail(admin, code) {

    const sent = await mailer.sendMail({

        to: admin.email,

        subject: "Your LAYLA’S admin password change code",

        html: `

            <div style="font-family:Arial,sans-serif;color:#1f1e1a;line-height:1.5">

                <p>Your LAYLA’S admin password change code is:</p>

                <p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:16px 0;color:#173a2c;">${code}</p>

                <p>This code expires in ${PASSWORD_OTP_TTL_MINUTES} minutes. If you did not request it, change your password and sign out all devices.</p>

            </div>

        `,

    });



    if (!sent) {

        throw new AuthError(500, "Unable to email a verification code right now", "EMAIL_OTP_FAILED");

    }

}



async function issuePasswordChangeOtp(admin, { ip } = {}) {

    if (!admin?.id || !admin?.email) {

        throw new AuthError(400, "This admin account needs an email address before changing password", "NO_EMAIL");

    }



    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recent = await pool.query(

        `SELECT created_at FROM admin_password_otp_codes

         WHERE admin_id = $1 AND created_at > $2

         ORDER BY created_at DESC`,

        [admin.id, oneHourAgo]

    );



    if (recent.rows.length >= PASSWORD_OTP_MAX_PER_HOUR) {

        throw new AuthError(429, "Too many password codes requested. Try again in an hour.", "OTP_RATE_LIMITED");

    }



    if (recent.rows.length > 0) {

        const elapsed = (Date.now() - new Date(recent.rows[0].created_at).getTime()) / 1000;

        if (elapsed < PASSWORD_OTP_RESEND_SECONDS) {

            throw new AuthError(

                429,

                `Please wait ${Math.ceil(PASSWORD_OTP_RESEND_SECONDS - elapsed)} seconds before asking for another code.`,

                "OTP_COOLDOWN"

            );

        }

    }



    await pool.query(

        "UPDATE admin_password_otp_codes SET consumed_at = CURRENT_TIMESTAMP WHERE admin_id = $1 AND consumed_at IS NULL",

        [admin.id]

    );



    const code = generatePasswordOtp();

    const otpId = randomUUID();

    const expiresAt = new Date(Date.now() + PASSWORD_OTP_TTL_MINUTES * 60 * 1000);



    await pool.query(

        `INSERT INTO admin_password_otp_codes (id, admin_id, email, code_hash, expires_at, ip_address)

         VALUES ($1, $2, $3, $4, $5, $6)`,

        [otpId, admin.id, String(admin.email).trim().toLowerCase(), hashPasswordOtp(admin, code), expiresAt, ip || null]

    );



    try {

        await sendPasswordOtpEmail(admin, code);

    } catch (error) {

        await pool.query("UPDATE admin_password_otp_codes SET consumed_at = CURRENT_TIMESTAMP WHERE id = $1", [otpId]);

        throw error;

    }



    return {

        expiresInSeconds: PASSWORD_OTP_TTL_MINUTES * 60,

        resendInSeconds: PASSWORD_OTP_RESEND_SECONDS,

        otpLength: PASSWORD_OTP_LENGTH,

    };

}



async function verifyPasswordChangeOtp(admin, code) {

    const result = await pool.query(

        `SELECT * FROM admin_password_otp_codes

         WHERE admin_id = $1 AND email = $2 AND consumed_at IS NULL

         ORDER BY created_at DESC LIMIT 1`,

        [admin.id, String(admin.email || "").trim().toLowerCase()]

    );



    const record = result.rows[0];

    if (!record) {

        throw new AuthError(400, "Ask for a verification code first.", "NO_CODE");

    }



    if (new Date(record.expires_at).getTime() < Date.now()) {

        throw new AuthError(410, "That code has expired. Ask for a new one.", "CODE_EXPIRED");

    }



    if (record.attempts >= PASSWORD_OTP_MAX_ATTEMPTS) {

        throw new AuthError(429, "Too many wrong attempts. Ask for a new code.", "TOO_MANY_ATTEMPTS");

    }



    if (!passwordOtpMatches(admin, String(code || ""), record.code_hash)) {

        await pool.query(

            "UPDATE admin_password_otp_codes SET attempts = attempts + 1 WHERE id = $1",

            [record.id]

        );

        const updated = await pool.query("SELECT attempts FROM admin_password_otp_codes WHERE id = $1", [record.id]);

        const left = PASSWORD_OTP_MAX_ATTEMPTS - updated.rows[0].attempts;



        if (left <= 0) {

            await pool.query(

                "UPDATE admin_password_otp_codes SET consumed_at = CURRENT_TIMESTAMP WHERE id = $1",

                [record.id]

            );

            throw new AuthError(429, "Too many wrong attempts. Ask for a new code.", "TOO_MANY_ATTEMPTS");

        }



        throw new AuthError(

            401,

            `That code isn't right. ${left} attempt${left === 1 ? "" : "s"} left.`,

            "BAD_CODE"

        );

    }



    await pool.query(

        "UPDATE admin_password_otp_codes SET consumed_at = CURRENT_TIMESTAMP WHERE id = $1",

        [record.id]

    );

}



// A real hash of a random string, computed once. Login compares against this

// when the email doesn't exist so that a missing account costs the same time

// as a wrong password — otherwise response timing leaks which emails are real.

let dummyHashPromise = null;

function dummyHash() {

    if (!dummyHashPromise) {

        dummyHashPromise = bcrypt.hash(crypto.randomBytes(24).toString("hex"), BCRYPT_ROUNDS);

    }

    return dummyHashPromise;

}



/* ------------------------------------------------------------------ */

/* Access tokens                                                       */

/* ------------------------------------------------------------------ */



function signAccessToken(admin) {

    return jwt.sign(

        {

            sub: admin.id,

            email: admin.email,

            role: admin.role,

            ver: admin.token_version, // checked on every request — see requireAdmin

        },

        requireSecret(),

        {

            expiresIn: ACCESS_TOKEN_TTL,

            issuer: JWT_ISSUER,

            audience: JWT_AUDIENCE,

        }

    );

}



function verifyAccessToken(token) {

    try {

        return jwt.verify(token, requireSecret(), {

            issuer: JWT_ISSUER,

            audience: JWT_AUDIENCE,

            algorithms: ["HS256"], // pinned: never let the token pick "none"

        });

    } catch (error) {

        if (error.name === "TokenExpiredError") {

            throw new AuthError(401, "Your session expired", "TOKEN_EXPIRED");

        }

        throw new AuthError(401, "Not authenticated", "INVALID_TOKEN");

    }

}



/* ------------------------------------------------------------------ */

/* Refresh sessions                                                    */

/* ------------------------------------------------------------------ */



function hashRefreshToken(token) {

    return crypto.createHash("sha256").update(token).digest("hex");

}



async function createSession(adminId, { userAgent, ip } = {}) {

    const token = crypto.randomBytes(48).toString("base64url");

    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);



    await pool.query(

        `INSERT INTO admin_sessions (id, admin_id, token_hash, user_agent, ip_address, expires_at)

         VALUES ($1, $2, $3, $4, $5, $6)`,

        [randomUUID(), adminId, hashRefreshToken(token), userAgent || null, ip || null, expiresAt]

    );



    return { token, expiresAt };

}



async function findLiveSession(token) {

    if (!token) return null;

    const result = await pool.query(

        `SELECT * FROM admin_sessions

         WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP`,

        [hashRefreshToken(token)]

    );

    return result.rows[0] || null;

}



async function revokeSession(token) {

    if (!token) return;

    await pool.query(

        "UPDATE admin_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1 AND revoked_at IS NULL",

        [hashRefreshToken(token)]

    );

}



async function revokeAllSessions(adminId) {

    await pool.query(

        "UPDATE admin_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE admin_id = $1 AND revoked_at IS NULL",

        [adminId]

    );

}



/**

 * Every device currently holding a live sign-in, newest first. The token hash

 * never leaves this function — the caller gets an id it can revoke by, and

 * enough context (device, IP, when) to recognise a session it doesn't expect.

 */

async function listSessions(adminId, currentToken) {

    const result = await pool.query(

        `SELECT id, token_hash, user_agent, ip_address, created_at, expires_at

         FROM admin_sessions

         WHERE admin_id = $1 AND revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP

         ORDER BY created_at DESC`,

        [adminId]

    );



    const currentHash = currentToken ? hashRefreshToken(currentToken) : null;

    return result.rows.map((row) => ({

        id: row.id,

        userAgent: row.user_agent,

        ipAddress: row.ip_address,

        createdAt: row.created_at,

        expiresAt: row.expires_at,

        current: currentHash !== null && row.token_hash === currentHash,

    }));

}



/** Scoped by admin_id so an id from somewhere else can't revoke a stranger. */

async function revokeSessionById(adminId, sessionId) {

    const result = await pool.query(

        `UPDATE admin_sessions SET revoked_at = CURRENT_TIMESTAMP

         WHERE id = $1 AND admin_id = $2 AND revoked_at IS NULL`,

        [sessionId, adminId]

    );

    return result.rowCount > 0;

}



/* ------------------------------------------------------------------ */

/* Lockout                                                             */

/* ------------------------------------------------------------------ */



function lockRemainingMinutes(admin) {

    if (!admin.locked_until) return 0;

    const remaining = new Date(admin.locked_until).getTime() - Date.now();

    return remaining > 0 ? Math.ceil(remaining / 60000) : 0;

}



async function registerFailedAttempt(admin) {

    const attempts = admin.failed_attempts + 1;

    const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;



    await pool.query(

        `UPDATE admin_users

         SET failed_attempts = $2,

             locked_until = CASE WHEN $3 THEN CURRENT_TIMESTAMP + ($4 || ' minutes')::interval ELSE locked_until END,

             updated_at = CURRENT_TIMESTAMP

         WHERE id = $1`,

        [admin.id, shouldLock ? 0 : attempts, shouldLock, String(LOCK_MINUTES)]

    );



    return { locked: shouldLock, remaining: Math.max(0, MAX_FAILED_ATTEMPTS - attempts) };

}



async function registerSuccessfulLogin(adminId, ip) {

    await pool.query(

        `UPDATE admin_users

         SET failed_attempts = 0,

             locked_until = NULL,

             last_login_at = CURRENT_TIMESTAMP,

             last_login_ip = $2,

             updated_at = CURRENT_TIMESTAMP

         WHERE id = $1`,

        [adminId, ip || null]

    );

}



/* ------------------------------------------------------------------ */

/* Cookies                                                             */

/* ------------------------------------------------------------------ */



// Hand-rolled rather than pulling in cookie-parser for one header.

function readCookie(req, name) {

    const header = req.headers.cookie;

    if (!header) return null;



    for (const part of header.split(";")) {

        const index = part.indexOf("=");

        if (index === -1) continue;

        if (part.slice(0, index).trim() === name) {

            return decodeURIComponent(part.slice(index + 1).trim());

        }

    }

    return null;

}



function refreshCookieOptions() {

    const isProduction = process.env.NODE_ENV === "production";

    return {

        httpOnly: true,                                  // unreachable from JavaScript

        secure: isProduction,                            // HTTPS only once deployed

        sameSite: isProduction ? "none" : "lax",         // "none" needs secure:true

        path: REFRESH_COOKIE_PATH,                       // sent to the auth routes only

        maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,

    };

}



function setRefreshCookie(res, token) {

    res.cookie(REFRESH_COOKIE, token, refreshCookieOptions());

}



function clearRefreshCookie(res) {

    res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions(), maxAge: undefined });

}



/* ------------------------------------------------------------------ */

/* Lookups                                                             */

/* ------------------------------------------------------------------ */



async function findAdminByEmail(email) {

    const result = await pool.query(

        "SELECT * FROM admin_users WHERE LOWER(email) = LOWER($1)",

        [String(email || "").trim()]

    );

    return result.rows[0] || null;

}



async function findAdminById(id) {

    const result = await pool.query("SELECT * FROM admin_users WHERE id = $1", [id]);

    return result.rows[0] || null;

}



/** The only shape of an admin that ever reaches the browser. */

function toPublicAdmin(admin) {

    return {

        id: admin.id,

        email: admin.email,

        fullName: admin.full_name,

        role: admin.role,

        initials: String(admin.full_name || admin.email)

            .split(/\s+/)

            .map((part) => part[0])

            .slice(0, 2)

            .join("")

            .toUpperCase(),

        lastLoginAt: admin.last_login_at,

    };

}



module.exports = {

    AuthError,

    ACCESS_TOKEN_TTL,

    MAX_FAILED_ATTEMPTS,

    LOCK_MINUTES,

    PASSWORD_OTP_TTL_MINUTES,

    PASSWORD_OTP_RESEND_SECONDS,

    REFRESH_COOKIE,

    validatePasswordStrength,

    hashPassword,

    verifyPassword,

    issuePasswordChangeOtp,

    verifyPasswordChangeOtp,

    dummyHash,

    signAccessToken,

    verifyAccessToken,

    createSession,

    findLiveSession,

    revokeSession,

    revokeAllSessions,

    listSessions,

    revokeSessionById,

    lockRemainingMinutes,

    registerFailedAttempt,

    registerSuccessfulLogin,

    readCookie,

    setRefreshCookie,

    clearRefreshCookie,

    findAdminByEmail,

    findAdminById,

    toPublicAdmin,

};

