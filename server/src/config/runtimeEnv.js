const { DB_TYPE } = require("./dbType");
const { paymentMethods } = require("./paymentMethods");
const { uploadDirEnvValue } = require("./loadEnv");
const { UPLOAD_ROOT, UPLOAD_ROOT_SOURCE } = require("./uploadPaths");

function clean(value) {
    return String(value || "").trim();
}

function hasEnv(name) {
    return clean(process.env[name]).length > 0;
}

function requireAny(names, missing) {
    if (names.some(hasEnv)) return;
    missing.push(names.join(" or "));
}

function warnAny(names, warnings, message) {
    if (names.some(hasEnv)) return;
    warnings.push(message || `Optional config missing: ${names.join(" or ")}`);
}

function validateRuntimeEnv() {
    const isProduction = process.env.NODE_ENV === "production";
    const missing = [];
    const warnings = [];
    const dbPrefix = DB_TYPE === "mysql" ? "MYSQL_DB" : "POSTGRES_DB";

    if (isProduction) {
        requireAny([`${dbPrefix}_HOST`, "DB_HOST"], missing);
        requireAny([`${dbPrefix}_NAME`, "DB_NAME"], missing);
        requireAny([`${dbPrefix}_USER`, "DB_USER"], missing);
        requireAny([`${dbPrefix}_PASSWORD`, "DB_PASSWORD"], missing);
        requireAny(["JWT_SECRET"], missing);
        if (paymentMethods().onlineEnabled) {
            requireAny(["RAZORPAY_KEY_ID"], missing);
            requireAny(["RAZORPAY_KEY_SECRET"], missing);
            requireAny(["RAZORPAY_WEBHOOK_SECRET"], missing);
        }
        requireAny(["EMAIL_USER"], missing);
        requireAny(["EMAIL_APP_PASSWORD", "EMAIL_PASSWORD"], missing);
        requireAny(["STOREFRONT_URL"], missing);

        if (clean(process.env.JWT_SECRET).length > 0 && clean(process.env.JWT_SECRET).length < 32) {
            missing.push("JWT_SECRET with at least 32 characters");
        }

        if (/^rzp_test_/i.test(clean(process.env.RAZORPAY_KEY_ID))) {
            warnings.push("RAZORPAY_KEY_ID looks like a test key while NODE_ENV=production.");
        }

        if (!hasEnv("ALLOWED_ORIGINS")) {
            warnings.push("ALLOWED_ORIGINS is empty. This is okay only when admin/customer are served from this same server.");
        }

        const uploadDir = uploadDirEnvValue();
        if (!uploadDir) {
            warnings.push(`UPLOAD_DIR is empty. Using ${UPLOAD_ROOT_SOURCE}: ${UPLOAD_ROOT}`);
        } else if (uploadDir.includes("/your_user/")) {
            warnings.push("UPLOAD_DIR still contains the placeholder your_user. Replace it with the real Hostinger username.");
        }

        warnAny(
            ["SHIPROCKET_PASSWORD", "SHIPROCKET_API_PASSWORD"],
            warnings,
            "Shiprocket password is missing; the admin Ship Now action will fail until it is set."
        );
        warnAny(["SHIPROCKET_EMAIL"], warnings, "Shiprocket email is missing; the admin Ship Now action will fail until it is set.");
        warnAny(
            ["SHIPROCKET_PICKUP_LOCATION"],
            warnings,
            "SHIPROCKET_PICKUP_LOCATION is missing; Shiprocket will fall back to Primary."
        );
    }

    if (missing.length > 0) {
        const detail = missing.map((name) => `- ${name}`).join("\n");
        throw new Error(`Missing required production environment variables:\n${detail}`);
    }

    return { isProduction, warnings };
}

module.exports = { validateRuntimeEnv };
