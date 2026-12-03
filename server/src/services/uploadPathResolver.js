const fs = require("fs");
const path = require("path");
const { UPLOAD_ROOT } = require("../config/uploadPaths");

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

function splitUrlSuffix(value) {
    const match = String(value).match(/[?#]/);
    if (!match) return { pathname: String(value), suffix: "" };
    return {
        pathname: String(value).slice(0, match.index),
        suffix: String(value).slice(match.index),
    };
}

function publicUploadPathFromRelative(relativePath) {
    return `/uploads/${relativePath.split(/[\\/]/).map(encodeURIComponent).join("/")}`;
}

function relativeUploadPathFromUrl(uploadUrl) {
    const { pathname } = splitUrlSuffix(uploadUrl);
    if (!pathname.startsWith("/uploads/")) return null;

    try {
        const relativePath = decodeURIComponent(pathname.slice("/uploads/".length));
        const absolutePath = path.resolve(UPLOAD_ROOT, relativePath);
        const uploadRoot = path.resolve(UPLOAD_ROOT);
        const uploadRootWithSep = `${uploadRoot}${path.sep}`;

        if (absolutePath !== uploadRoot && !absolutePath.startsWith(uploadRootWithSep)) {
            return null;
        }

        return { relativePath, absolutePath };
    } catch {
        return null;
    }
}

function findExistingUploadAlternative(absolutePath) {
    if (fs.existsSync(absolutePath)) return absolutePath;

    const parsed = path.parse(absolutePath);
    const currentExt = parsed.ext.toLowerCase();

    for (const ext of IMAGE_EXTENSIONS) {
        if (ext === currentExt) continue;
        const candidate = path.join(parsed.dir, `${parsed.name}${ext}`);
        if (fs.existsSync(candidate)) return candidate;
    }

    return null;
}

function normalizeUploadUrl(value) {
    const uploadUrl = String(value || "").trim();
    if (!uploadUrl || !uploadUrl.startsWith("/uploads/")) return value;

    const uploadPath = relativeUploadPathFromUrl(uploadUrl);
    if (!uploadPath) return uploadUrl;

    const existingPath = findExistingUploadAlternative(uploadPath.absolutePath);
    if (!existingPath || existingPath === uploadPath.absolutePath) return uploadUrl;

    const relativePath = path.relative(UPLOAD_ROOT, existingPath);
    return `${publicUploadPathFromRelative(relativePath)}${splitUrlSuffix(uploadUrl).suffix}`;
}

function normalizeUploadUrls(values) {
    return Array.isArray(values) ? values.map(normalizeUploadUrl).filter(Boolean) : [];
}

module.exports = {
    normalizeUploadUrl,
    normalizeUploadUrls,
};
