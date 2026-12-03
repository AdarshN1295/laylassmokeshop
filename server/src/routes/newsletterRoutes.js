// Newsletter signup, plus legacy brochure lead capture.

//

//   POST /api/newsletter/subscribe     { email }  -> subscribe            public

//   GET  /api/newsletter/subscribers               -> subscriber list     admin

//   GET  /api/newsletter/brochure                  -> the PDF itself      public

//   POST /api/newsletter/brochure      (file)      -> upload it           admin

//   GET  /api/newsletter/leads                     -> lead list + CSV     admin

//

// Subscribing writes a row to its own `newsletter_subscribers` table (uuid

// primary key + a separate short numeric id, minted the same way as

// products/blogs — see get_unique_product_id in client/admin). The

// brochure/leads routes below are legacy: they still work, but nothing in

// the storefront calls them since EmailNewsletter switched to a plain

// newsletter signup instead of a brochure-download capture.



const express = require("express");

const router = express.Router();

const path = require("path");

const fs = require("fs");

const multer = require("multer");

const { randomUUID } = require("crypto");



const pool = require("../config/db");

const { requireAdmin } = require("../middleware/requireAdmin");

const { EMAIL_RE, clean } = require("../services/validation");

const { publicUploadUrl } = require("../services/uploadUrl");

const { ensureUploadSubdir, uploadPath } = require("../config/uploadPaths");



const BROCHURE_DIR = uploadPath("brochure");

const BROCHURE_SETTINGS_SECTION = "brochure";



/* ------------------------------------------------------------------ */

/* Per-IP throttle                                                     */

/* ------------------------------------------------------------------ */



// A public form that writes to the customer table is exactly the kind of

// thing that gets scripted, so one machine can't stuff the list.

const RATE_WINDOW_MS = 60 * 60 * 1000;

const RATE_MAX = 20;

const hits = new Map();



setInterval(() => {

    const now = Date.now();

    for (const [ip, entry] of hits) if (now > entry.resetAt) hits.delete(ip);

}, RATE_WINDOW_MS).unref();



function clientIp(req) {

    return (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.ip || null;

}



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

        return res.status(429).json({

            success: false,

            message: "Too many requests. Please try again later.",

        });

    }

    next();

}



/* ------------------------------------------------------------------ */

/* Where the brochure file lives                                       */

/* ------------------------------------------------------------------ */



/** The filename saved by the admin upload, or null if none has been uploaded. */

async function currentBrochure() {

    try {

        const result = await pool.query(

            "SELECT data FROM store_settings WHERE section = $1",

            [BROCHURE_SETTINGS_SECTION]

        );

        const filename = result.rows[0]?.data?.filename;

        if (!filename) return null;

        // A settings row pointing at a file that has since been deleted would

        // otherwise hand out a link that 404s.

        if (!fs.existsSync(path.join(BROCHURE_DIR, filename))) return null;

        return filename;

    } catch (error) {

        console.warn("Brochure settings unavailable:", error.message);

        return null;

    }

}



/* ------------------------------------------------------------------ */

/* Subscribe                                                           */

/* ------------------------------------------------------------------ */



// Same scheme as get_unique_product_id() in client/admin/src/toolkit/AddProducts.jsx —

// an 11-digit random numeric id, minted here (server-side) since this is a

// public endpoint rather than an admin form.

function generateSubscriberId() {

    return String(Math.floor(Math.random() * (99999999999 - 10000000000 + 1)) + 10000000000);

}



router.post("/subscribe", rateLimit, async (req, res) => {

    try {

        const email = clean(req.body.email, 255).toLowerCase();

        if (!EMAIL_RE.test(email)) {

            return res.status(400).json({ success: false, message: "Enter a valid email address" });

        }



        const existing = await pool.query(

            "SELECT uuid FROM newsletter_subscribers WHERE LOWER(email) = $1",

            [email]

        );

        if (existing.rows.length > 0) {

            return res.status(200).json({

                success: true,

                alreadySubscribed: true,

                message: "You're already on our newsletter list.",

            });

        }



        await pool.query(

            `INSERT INTO newsletter_subscribers (uuid, id, email, subscribed_at)

             VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
             ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email`,

            [randomUUID(), generateSubscriberId(), email]

        );



        res.status(201).json({

            success: true,

            alreadySubscribed: false,

            message: "Thanks for subscribing to our newsletter!",

        });

    } catch (error) {

        console.error(error);

        res.status(500).json({ success: false, message: "Unable to subscribe you right now" });

    }

});



/* ------------------------------------------------------------------ */

/* Admin: the subscribers                                              */

/* ------------------------------------------------------------------ */



router.get("/subscribers", requireAdmin, async (req, res) => {
    try {
        const page = Math.max(1, Math.min(1000000, parseInt(req.query.page, 10) || 1));
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 50));
        const query = String(req.query.q || "").trim().toLowerCase().slice(0, 255);
        const search = `%${query.replace(/[!%_]/g, character => `!${character}`)}%`;
        const count = await pool.query("SELECT COUNT(*) AS total FROM newsletter_subscribers WHERE LOWER(email) LIKE $1 ESCAPE '!'", [search]);
        const total = Number(count.rows[0].total);
        const result = await pool.query(`SELECT uuid, id, email, subscribed_at FROM newsletter_subscribers
             WHERE LOWER(email) LIKE $1 ESCAPE '!' ORDER BY subscribed_at DESC, uuid LIMIT $2 OFFSET $3`, [search, limit, (page - 1) * limit]);
        res.json({ success: true, count: result.rows.length, subscribers: result.rows, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Unable to load newsletter subscribers" });
    }
});

router.delete("/subscribers/:uuid", requireAdmin, async (req, res) => {

    try {

        const result = await pool.query(

            "DELETE FROM newsletter_subscribers WHERE uuid = $1",

            [req.params.uuid]

        );

        if (result.rowCount === 0) {

            return res.status(404).json({ success: false, message: "Subscriber not found" });

        }

        res.json({ success: true });

    } catch (error) {

        console.error(error);

        res.status(500).json({ success: false, message: "Unable to delete this subscriber" });

    }

});



/* ------------------------------------------------------------------ */

/* Download                                                            */

/* ------------------------------------------------------------------ */



router.get("/brochure", async (req, res) => {

    try {

        const filename = await currentBrochure();

        if (!filename) {

            return res.status(404).json({

                success: false,

                message: "No brochure has been uploaded yet",

            });

        }



        // download() sets Content-Disposition, so the browser saves the file

        // instead of navigating away from the storefront to render it.

        res.download(path.join(BROCHURE_DIR, filename), "LAYLA’S-Postpartum-Guide.pdf");

    } catch (error) {

        console.error(error);

        res.status(500).json({ success: false, message: "Unable to download the brochure" });

    }

});



/* ------------------------------------------------------------------ */

/* Admin: upload the brochure                                          */

/* ------------------------------------------------------------------ */



const brochureUpload = multer({

    storage: multer.diskStorage({

        destination(req, file, cb) {

            cb(null, ensureUploadSubdir("brochure"));

        },

        filename(req, file, cb) {

            // Timestamped so replacing the brochure doesn't leave browsers

            // and CDNs serving the previous one from cache.

            cb(null, `brochure-${Date.now()}${path.extname(file.originalname).toLowerCase()}`);

        },

    }),

    limits: { fileSize: 20 * 1024 * 1024 },

    fileFilter(req, file, cb) {

        if (file.mimetype !== "application/pdf") {

            return cb(new Error("The brochure must be a PDF"));

        }

        cb(null, true);

    },

});



router.post("/brochure", requireAdmin, (req, res) => {

    brochureUpload.single("brochure")(req, res, async (uploadError) => {

        if (uploadError) {

            return res.status(400).json({ success: false, message: uploadError.message });

        }

        if (!req.file) {

            return res.status(400).json({ success: false, message: "No file was uploaded" });

        }



        try {

            const previous = await currentBrochure();



            await pool.query(

                `INSERT INTO store_settings (section, data)

                 VALUES ($1, $2::jsonb)

                 ON CONFLICT (section)

                 DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,

                [

                    BROCHURE_SETTINGS_SECTION,

                    JSON.stringify({

                        filename: req.file.filename,

                        originalName: req.file.originalname,

                        size: req.file.size,

                        uploadedAt: new Date().toISOString(),

                    }),

                ]

            );



            // Only after the new one is safely recorded.

            if (previous && previous !== req.file.filename) {

                fs.unlink(path.join(BROCHURE_DIR, previous), () => {});

            }



            res.json({

                success: true,

                message: "Brochure uploaded",

                url: publicUploadUrl("brochure", req.file.filename),

                filename: req.file.filename,

            });

        } catch (error) {

            console.error(error);

            res.status(500).json({ success: false, message: "Unable to save the brochure" });

        }

    });

});



/* ------------------------------------------------------------------ */

/* Admin: the leads                                                    */

/* ------------------------------------------------------------------ */



router.get("/leads", requireAdmin, async (req, res) => {

    try {

        const result = await pool.query(

            `SELECT id, email, full_name, source, subscribed_at,

                    brochure_downloaded_at, brochure_download_count,

                    orders_count, total_spent, created_at

             FROM customers

             WHERE is_brochure_lead = TRUE

             ORDER BY subscribed_at DESC NULLS LAST

             LIMIT 1000`

        );



        // ?format=csv gives the admin something to paste into a mailing tool.

        if (req.query.format === "csv") {

            const rows = [

                ["Email", "Name", "Source", "Subscribed", "Downloads", "Orders"],

                ...result.rows.map((r) => [

                    r.email,

                    r.full_name || "",

                    r.source || "",

                    r.subscribed_at ? new Date(r.subscribed_at).toISOString() : "",

                    r.brochure_download_count,

                    r.orders_count,

                ]),

            ];

            // Quotes doubled so a name containing one can't break the column.

            const csv = rows

                .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))

                .join("\n");



            res.setHeader("Content-Type", "text/csv");

            res.setHeader("Content-Disposition", 'attachment; filename="brochure-leads.csv"');

            return res.send(csv);

        }



        res.json({ success: true, count: result.rows.length, leads: result.rows });

    } catch (error) {

        console.error(error);

        res.status(500).json({ success: false, message: "Unable to load brochure leads" });

    }

});



module.exports = router;

