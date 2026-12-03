const fs = require("fs");
const path = require("path");
const { loadEnv, uploadDirEnvValue } = require("./loadEnv");

loadEnv();

const serverRootDir = path.resolve(__dirname, "../..");
const defaultUploadRoot = path.join(serverRootDir, "uploads");
const isProduction = process.env.NODE_ENV === "production";

function hostingerDomainRoot() {
    const candidates = [process.cwd(), serverRootDir];

    for (const candidate of candidates) {
        const normalized = path.resolve(candidate);
        const match = normalized.match(/^(\/home\/[^/]+\/domains\/[^/]+)/);
        if (match) return match[1];
    }

    return null;
}

function defaultPersistentUploadRoot() {
    const domainRoot = hostingerDomainRoot();
    if (domainRoot) return path.join(domainRoot, "uploads");

    if (process.env.HOME) {
        return path.join(process.env.HOME, "uploads");
    }

    return null;
}

const configuredUploadDir = uploadDirEnvValue();
const persistentUploadRoot = isProduction && !configuredUploadDir ? defaultPersistentUploadRoot() : null;
const UPLOAD_ROOT = path.resolve(configuredUploadDir || persistentUploadRoot || defaultUploadRoot);
const UPLOAD_DIR_CONFIGURED = Boolean(configuredUploadDir);
const UPLOAD_ROOT_SOURCE = configuredUploadDir
    ? "UPLOAD_DIR"
    : persistentUploadRoot
        ? "production persistent fallback"
        : "server/uploads fallback";

function uploadPath(...parts) {
    return path.join(UPLOAD_ROOT, ...parts);
}

function ensureUploadSubdir(...parts) {
    const dir = uploadPath(...parts);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
}

module.exports = {
    UPLOAD_ROOT,
    UPLOAD_DIR_CONFIGURED,
    UPLOAD_ROOT_SOURCE,
    uploadPath,
    ensureUploadSubdir,
};
