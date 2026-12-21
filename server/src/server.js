require("./config/loadEnv").loadEnv();

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const { runMigrations } = require("./migrations/runMigrations");
const { validateRuntimeEnv } = require("./config/runtimeEnv");
const { UPLOAD_ROOT, UPLOAD_ROOT_SOURCE, ensureUploadSubdir } = require("./config/uploadPaths");
const { normalizeUploadUrl } = require("./services/uploadPathResolver");
const db = require("./config/db");
const { pageHead, renderHead, sitemapXml, robotsTxt } = require("./services/seo");

const app = express();
const startedAt = new Date();
let ready = false;
let server = null;

// Behind a proxy (Render, nginx) this makes req.ip and x-forwarded-for
// trustworthy, which the login rate limiter depends on.
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 10) throw new Error('TRUST_PROXY_HOPS must be between 0 and 10');
app.set("trust proxy", proxyHops);
app.disable("x-powered-by");
app.use((req,res,next)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    if(process.env.NODE_ENV==='production' && req.secure) res.setHeader('Strict-Transport-Security','max-age=31536000');
    if(req.path.startsWith('/api/')) res.setHeader('Cache-Control','no-store');
    next();
});

const isProduction = process.env.NODE_ENV === "production";
const serverRootDir = path.resolve(__dirname, "..");
const projectRootDir = path.resolve(__dirname, "../..");
const clientRootDir = path.resolve(process.env.CLIENT_ROOT || path.join(projectRootDir, "client"));

function optionalPath(value) {
    const trimmed = String(value || "").trim();
    return trimmed ? path.resolve(trimmed) : null;
}

function uniquePaths(paths) {
    return [...new Set(paths.filter(Boolean).map((target) => path.resolve(target)))];
}

function nearbyBuildRoots() {
    const cwd = process.cwd();
    return uniquePaths([
        serverRootDir,
        projectRootDir,
        clientRootDir,
        cwd,
        path.join(cwd, ".."),
        path.join(cwd, "../.."),
    ]);
}

function clientBuildCandidates(clientName, publicName, envName) {
    const candidates = nearbyBuildRoots().flatMap((root) => [
        path.join(root, "client", clientName, "dist"),
        path.join(root, "server", "client", clientName, "dist"),
        path.join(root, "public", publicName),
        path.join(root, "server", "public", publicName),
    ]);

    return uniquePaths([
        optionalPath(process.env[envName]),
        path.join(clientRootDir, clientName, "dist"),
        ...candidates,
    ]);
}

function resolveClientBuildDir(candidates) {
    return candidates.find(hasClientBuild) || candidates[0];
}

const adminDistCandidates = clientBuildCandidates("admin", "admin", "ADMIN_DIST_DIR");
const customerDistCandidates = clientBuildCandidates("customer", "customer", "CUSTOMER_DIST_DIR");
const adminDistDir = resolveClientBuildDir(adminDistCandidates);
const customerDistDir = resolveClientBuildDir(customerDistCandidates);

// The admin portal sends its refresh cookie with credentials: true, and a
// wildcard origin is not allowed with credentials — so origins are listed.
// Add production URLs via ALLOWED_ORIGINS="https://a.com,https://b.com".
const configuredOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

const DEV_ORIGINS = [
    "http://localhost:5173", // storefront (vite default)
    "http://127.0.0.1:5173",
    "http://localhost:5174", // admin portal (see admin/vite.config.js)
    "http://127.0.0.1:5174",
];
const ALLOWED_ORIGINS = [
    ...(isProduction ? [] : DEV_ORIGINS),
    ...configuredOrigins,
];

const LOOPBACK_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

function firstHeaderValue(value) {
    return String(value || "")
        .split(",")
        .map((part) => part.trim())
        .find(Boolean);
}

function normalizeHost(host) {
    return firstHeaderValue(host)
        .toLowerCase()
        .replace(/:80$/, "")
        .replace(/:443$/, "");
}

function isSameRequestHost(req, origin) {
    try {
        const originHost = normalizeHost(new URL(origin).host);
        const requestHost = normalizeHost(req.get("x-forwarded-host") || req.get("host"));
        return Boolean(originHost && requestHost && originHost === requestHost);
    } catch {
        return false;
    }
}

function isAllowedOrigin(req, origin) {
    if (!origin) return true;
    if (ALLOWED_ORIGINS.includes(origin)) return true;
    if (isSameRequestHost(req, origin)) return true;

    // Vite automatically moves to the next free port (5175, 5176, ...). Keep
    // that ergonomic in local development without opening production CORS.
    return !isProduction && LOOPBACK_ORIGIN_REGEX.test(origin);
}

function corsOptionsDelegate(req, callback) {
    const origin = req.get("origin");

    if (isAllowedOrigin(req, origin)) {
        callback(null, { origin: true, credentials: true });
        return;
    }

    const error = new Error("Origin is not allowed by CORS");
    error.status = 403;
    callback(error);
}

function requestLogger(req, res, next) {
    const requestId = req.get("x-request-id") || randomUUID();
    const started = Date.now();
    req.id = requestId;
    res.setHeader("X-Request-Id", requestId);

    res.on("finish", () => {
        if (
            req.path.startsWith("/assets/")
            || req.path.startsWith("/admin/assets/")
            || req.path.startsWith("/api/admin-assets/")
            || req.path.startsWith("/api/customer-assets/")
        ) {
            return;
        }
        const duration = Date.now() - started;
        console.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms ${requestId}`);
    });

    next();
}

function securityHeaders(req, res, next) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

    if (isProduction && process.env.ENABLE_HSTS !== "false") {
        res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }

    next();
}

function healthPayload() {
    return {
        success: true,
        status: ready ? "ok" : "starting",
        uptimeSeconds: Math.round(process.uptime()),
        startedAt: startedAt.toISOString(),
        environment: process.env.NODE_ENV || "development",
    };
}

function uploadStaticOptions() {
    return {
        dotfiles: "deny",
        index: false,
        maxAge: isProduction ? "1d" : 0,
        setHeaders(res) {
            res.setHeader("Cache-Control", isProduction ? "public, max-age=86400" : "no-store");
        },
    };
}

function uploadExtensionFallback(req, res, next) {
    const requestedPath = `/uploads${req.path}`;
    const resolvedPath = normalizeUploadUrl(requestedPath);

    if (resolvedPath !== requestedPath) {
        res.redirect(302, resolvedPath);
        return;
    }

    next();
}

function hasClientBuild(dir) {
    return Boolean(dir && fs.existsSync(path.join(dir, "index.html")));
}

function clientStaticOptions() {
    return {
        dotfiles: "deny",
        index: false,
        redirect: false,
        setHeaders(res, filePath) {
            if (!isProduction) {
                res.setHeader("Cache-Control", "no-store");
                return;
            }

            if (filePath.endsWith("index.html")) {
                res.setHeader("Cache-Control", "no-cache");
            } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
                res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
            } else {
                res.setHeader("Cache-Control", "public, max-age=86400");
            }
        },
    };
}

function sendSpaIndex(res, dir) {
    res.setHeader("Cache-Control", isProduction ? "no-cache" : "no-store");
    res.sendFile(path.join(dir, "index.html"));
}

// The storefront page with its own title, description and schema already in it.
async function sendStorefrontPage(req, res, dir) {
    const { search } = new URL(req.originalUrl, "http://localhost");
    const [html, head] = await Promise.all([
        fs.promises.readFile(path.join(dir, "index.html"), "utf8"),
        pageHead(req.path, search),
    ]);
    res.setHeader("Cache-Control", isProduction ? "no-cache" : "no-store");
    res.status(head.status).type("html").send(renderHead(html, head));
}

function sendMissingClientBuild(res, name) {
    res.status(503).type("text/plain").send(`${name} build is not deployed on this server.`);
}

function logMissingClientBuild(name, candidates) {
    console.warn(`[static] ${name} build not found. Checked: ${candidates.join(", ")}`);
}

function mountClientAssetRoutes() {
    if (hasClientBuild(adminDistDir)) {
        console.info(`[static] Admin build served from ${adminDistDir}`);
        app.use("/api/admin-assets", express.static(adminDistDir, clientStaticOptions()));
    } else {
        logMissingClientBuild("Admin", adminDistCandidates);
    }

    if (hasClientBuild(customerDistDir)) {
        console.info(`[static] Customer build served from ${customerDistDir}`);
        app.use("/api/customer-assets", express.static(customerDistDir, clientStaticOptions()));
        app.use("/customer-assets", express.static(customerDistDir, clientStaticOptions()));
    } else {
        logMissingClientBuild("Customer", customerDistCandidates);
    }
}

app.use(requestLogger);
app.use(securityHeaders);

mountClientAssetRoutes();

ensureUploadSubdir();
console.info(`[uploads] Serving uploads from ${UPLOAD_ROOT} (${UPLOAD_ROOT_SOURCE})`);
app.use("/uploads", uploadExtensionFallback, express.static(UPLOAD_ROOT, uploadStaticOptions()));

app.use(cors(corsOptionsDelegate));

app.get("/healthz", (req, res) => {
    res.json(healthPayload());
});

app.get("/readyz", (req, res) => {
    res.status(ready ? 200 : 503).json(healthPayload());
});

app.get("/api/health", (req, res) => {
    res.json(healthPayload());
});

// The Razorpay webhook signature is computed over the exact bytes Razorpay
// sent, so this route must keep its raw body — it has to be registered
// before express.json() gets a chance to parse and re-serialise it.
app.use("/api/payment/webhook", express.raw({ type: "application/json" }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

const paymentRoutes = require("./routes/payments.js");
const userRoutes = require("./routes/userRoutes");

app.use("/api/admin/auth", require("./routes/adminAuthRoutes"));
app.use("/api/auth", require("./routes/customerAuthRoutes"));
app.use("/api/payment", paymentRoutes);
app.use("/api/product", require("./routes/productRoutes"));
app.use("/api/blog", require("./routes/blogRoutes"));
app.use("/api/discounts", require("./routes/discountRoutes"));
app.use("/api/reviews", require("./routes/reviewRoutes"));
app.use("/api/website-content", require("./routes/websiteContentRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/wishlist", require("./routes/wishlistRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/customers", require("./routes/customerRoutes"));
app.use("/api/settings", require("./routes/settingsRoutes"));
app.use("/api/newsletter", require("./routes/newsletterRoutes"));
app.use("/api/contact", require("./routes/contactRoutes"));
app.get("/api/seo", async (req, res) => {
    const target = typeof req.query.path === "string" && req.query.path.startsWith("/") ? req.query.path : "/";
    const [pathname, ...search] = target.split("?");
    const { title, tags } = await pageHead(pathname, search.join("?"));
    res.json({ title, tags });
});
app.use("/api", userRoutes);

app.use("/api", (req, res) => {
    res.status(404).json({ success: false, message: "API route not found" });
});

function mountClientApps() {
    if (hasClientBuild(adminDistDir)) {
        app.get(/^\/admin\/?$/, (req, res) => {
            sendSpaIndex(res, adminDistDir);
        });
        app.use("/admin", express.static(adminDistDir, clientStaticOptions()));
        app.get(/^\/admin(?:\/.*)?$/, (req, res) => {
            sendSpaIndex(res, adminDistDir);
        });
    } else {
        app.get(/^\/admin(?:\/.*)?$/, (req, res) => {
            sendMissingClientBuild(res, "Admin");
        });
    }

    app.get("/robots.txt", (req, res) => {
        res.type("text/plain").send(robotsTxt());
    });
    app.get("/sitemap.xml", async (req, res) => {
        res.setHeader("Cache-Control", "public, max-age=3600");
        res.type("application/xml").send(await sitemapXml());
    });

    if (hasClientBuild(customerDistDir)) {
        app.use("/customer-assets", express.static(customerDistDir, clientStaticOptions()));
        app.use(express.static(customerDistDir, clientStaticOptions()));
        app.get(/^\/(?!api(?:\/|$)|uploads(?:\/|$)|admin(?:\/|$)|customer-assets(?:\/|$)).*/, async (req, res) => {
            await sendStorefrontPage(req, res, customerDistDir);
        });
    } else {
        app.get(/^\/(?!api(?:\/|$)|uploads(?:\/|$)|admin(?:\/|$)|customer-assets(?:\/|$)).*/, (req, res) => {
            sendMissingClientBuild(res, "Customer");
        });
    }
}

app.use('/api', (req,res)=>res.status(404).json({success:false,message:'API endpoint not found',requestId:req.id}));
mountClientApps();

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    const status = error.status || error.statusCode || (error.type === "entity.parse.failed" ? 400 : 500);
    if (status >= 500) {
        console.error(error);
    } else {
        console.warn(`${req.method} ${req.originalUrl} ${status}: ${error.message}`);
    }

    res.status(status).json({
        success: false,
        message: status >= 500 ? "Something went wrong on the server" : error.message,
        requestId: req.id,
    });
});

const PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || "0.0.0.0";

async function closeDatabase() {
    if (typeof db.end === "function") {
        await db.end();
    }
}

function shutdown(signal, exitCode = 0) {
    ready = false;
    console.log(`${signal} received, shutting down gracefully`);

    if (!server) {
        closeDatabase()
            .catch((error) => {
                console.error("Database shutdown failed:", error);
                process.exitCode = 1;
            })
            .finally(() => process.exit(process.exitCode || exitCode));
        return;
    }

    const timeout = setTimeout(() => {
        console.error("Graceful shutdown timed out");
        process.exit(1);
    }, 10000);
    timeout.unref();

    server.close(async (error) => {
        if (error) {
            console.error(error);
            process.exitCode = 1;
        }

        try {
            await closeDatabase();
        } catch (dbError) {
            console.error("Database shutdown failed:", dbError);
            process.exitCode = 1;
        } finally {
            clearTimeout(timeout);
            process.exit(process.exitCode || 0);
        }
    });
}

function registerProcessHandlers() {
    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));
    process.on("unhandledRejection", (error) => {
        console.error("Unhandled promise rejection:", error);
        shutdown("unhandledRejection", 1);
    });
    process.on("uncaughtException", (error) => {
        console.error("Uncaught exception:", error);
        shutdown("uncaughtException", 1);
    });
}

async function startServer() {
    try {
        const { warnings } = validateRuntimeEnv();
        warnings.forEach((warning) => console.warn(`[config] ${warning}`));

        await runMigrations();
        server = app.listen(PORT, HOST, () => {
            ready = true;
            console.log(`Server running on ${HOST}:${PORT}`);
        });
    } catch (error) {
        console.error("Unable to start server:");
        console.error(error);
        process.exit(1);
    }
}

if (require.main === module) {
    registerProcessHandlers();
    startServer();
}

module.exports = { app, startServer, shutdown, registerProcessHandlers };
