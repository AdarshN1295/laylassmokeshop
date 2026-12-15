const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

let loaded = false;

function unique(paths) {
    return [...new Set(paths.filter(Boolean).map((target) => path.resolve(target)))];
}

function envFileCandidates() {
    const serverRoot = path.resolve(__dirname, "../..");
    const projectRoot = path.resolve(serverRoot, "..");
    const cwd = process.cwd();
    const cwdParent = path.resolve(cwd, "..");

    return unique([
        process.env.ENV_FILE,
        path.join(cwd, ".env.local"),
        path.join(cwd, ".env"),
        path.join(cwdParent, ".env.local"),
        path.join(cwdParent, ".env"),
        path.join(serverRoot, ".env.local"),
        path.join(serverRoot, ".env"),
        path.join(projectRoot, ".env.local"),
        path.join(projectRoot, ".env"),
        path.join(serverRoot, "env"),
    ]);
}

function readLegacyEscapedUploadDir(envFile) {
    if (process.env.UPLOAD_DIR || !fs.existsSync(envFile)) return;

    const contents = fs.readFileSync(envFile, "utf8");
    const legacyLine = contents
        .split(/\r?\n/)
        .find((line) => /^\s*UPLOAD\\_DIR\s*=/.test(line));

    if (!legacyLine) return;

    const parsed = dotenv.parse(legacyLine.replace(/UPLOAD\\_DIR/, "UPLOAD_DIR"));
    if (parsed.UPLOAD_DIR) process.env.UPLOAD_DIR = parsed.UPLOAD_DIR;
}

function loadEnv() {
    if (loaded) return;
    loaded = true;

    for (const envFile of envFileCandidates()) {
        if (!fs.existsSync(envFile)) continue;
        dotenv.config({ path: envFile, override: false });
        readLegacyEscapedUploadDir(envFile);
    }

    if (!process.env.UPLOAD_DIR && process.env["UPLOAD\\_DIR"]) {
        process.env.UPLOAD_DIR = process.env["UPLOAD\\_DIR"];
    }
}

function cleanEnvValue(value) {
    return String(value || "").trim().replace(/\\_/g, "_");
}

function uploadDirEnvValue() {
    loadEnv();
    return cleanEnvValue(process.env.UPLOAD_DIR || process.env["UPLOAD\\_DIR"]);
}

module.exports = {
    loadEnv,
    uploadDirEnvValue,
};
