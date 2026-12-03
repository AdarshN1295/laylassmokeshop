const fs = require("fs");
const path = require("path");

const appName = process.argv[2];
const validApps = new Set(["admin", "customer"]);

if (!validApps.has(appName)) {
    console.error("Usage: node scripts/sync-client-build.js <admin|customer>");
    process.exit(1);
}

const root = path.resolve(__dirname, "..");
const source = path.join(root, "client", appName, "dist");
const target = path.join(root, "server", "client", appName, "dist");

if (!fs.existsSync(path.join(source, "index.html"))) {
    console.error(`Missing ${path.relative(root, path.join(source, "index.html"))}. Run the Vite build first.`);
    process.exit(1);
}

fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.cpSync(source, target, { recursive: true });

console.log(`Synced ${path.relative(root, source)} -> ${path.relative(root, target)}`);
