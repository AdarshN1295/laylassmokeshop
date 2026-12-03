// Images uploaded from the admin "Website" tab (banners, icons, logos, ...).
// Own folder and name-stamped, same reasoning as uploadBranding.js — reusing
// the original filename would let a replaced image keep serving from the
// browser cache at the same URL.

const multer = require("multer");
const path = require("path");
const { ensureUploadSubdir } = require("../config/uploadPaths");

const WEBSITE_CONTENT_DIR = "website-content";

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, ensureUploadSubdir(WEBSITE_CONTENT_DIR));
    },
    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const base = path
            .basename(file.originalname, extension)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)+/g, "") || "asset";
        cb(null, `${base}-${Date.now()}${extension}`);
    },
});

const uploadWebsiteContent = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) return cb(null, true);
        cb(new Error("Only image files can be uploaded"));
    },
});

module.exports = uploadWebsiteContent;
