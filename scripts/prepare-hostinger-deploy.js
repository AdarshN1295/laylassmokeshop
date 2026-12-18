const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const serverDir = path.join(root, "server");
const clientDir = path.join(root, "client");
const deployDir = path.join(root, "deploy");
const stagingDir = path.join(deployDir, "hostinger-app");
const stagingServerDir = path.join(stagingDir, "server");
const zipPath = path.join(deployDir, "hostinger-laylas-app.zip");

const serverCopies = [
    ["server.js", "server.js"],
    ["package.json", "package.json"],
    ["package-lock.json", "package-lock.json"],
    ["knexfile.js", "knexfile.js"],
    ["README.md", "README.md"],
    [".env.example", ".env.example"],
    ["src", "src"],
    ["migrations", "migrations"],
    ["sql", "sql"],
    ["node_modules", "node_modules"],
];

function ensureExists(target, message) {
    if (!fs.existsSync(target)) {
        throw new Error(message || `Missing required path: ${target}`);
    }
}

function copyDirectory(source, target) {
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.cpSync(source, target, {
        recursive: true,
        dereference: false,
        filter: (sourcePath) => !sourcePath.includes(`${path.sep}.git${path.sep}`),
    });
}

function copyClientDist(name) {
    const sourceCandidates = [
        path.join(serverDir, "client", name, "dist"),
        path.join(clientDir, name, "dist"),
        path.join(serverDir, "public", name),
    ];
    const source = sourceCandidates.find((candidate) => fs.existsSync(path.join(candidate, "index.html")));
    const targets = [
        path.join(stagingServerDir, "client", name, "dist"),
        path.join(stagingDir, "client", name, "dist"),
        path.join(stagingServerDir, "public", name),
    ];

    if (!source) {
        throw new Error(`Missing ${name} client build. Run npm run build in client/${name} before packaging.`);
    }

    for (const target of targets) {
        copyDirectory(source, target);
    }
}

function writeRootStartupFiles() {
    const bootstrap = `const path = require("path");

process.chdir(path.join(__dirname, "server"));
require("./server/server.js");
`;
    const packageJson = {
        name: "laylas-hostinger-wrapper",
        private: true,
        scripts: {
            start: "node server.js",
            postinstall: "npm ci --prefix server --omit=dev",
        },
        engines: {
            node: ">=20",
        },
    };

    fs.writeFileSync(path.join(stagingDir, "server.js"), bootstrap);
    fs.writeFileSync(path.join(stagingDir, "package.json"), `${JSON.stringify(packageJson, null, 2)}\n`);
}

function writeHostingerNotes() {
    const notes = `Hostinger upload package

Upload the contents of this folder to your Hostinger hosting path.

Recommended Hostinger settings:
- Application root: the extracted folder containing HOSTINGER_DEPLOY_README.txt
- Startup file: server.js
- Dependency installation at the application root installs the server dependencies from server/package-lock.json.
- Node.js version: 20 or newer
- Public URL: your domain

If Hostinger is still returning 404 for / and /admin, use:
- Application root: the uploaded package folder
- Startup file: server.js

Build locally before creating this package:
- cd client/admin && npm run build
- cd ../customer && npm run build
- cd ../.. && node scripts/prepare-hostinger-deploy.js

Create a .env file in the Hostinger server folder using server/.env.example as the template.
Do not upload local secrets from your machine unless they are rotated production secrets.

Create a persistent uploads folder outside the deployed app, then set UPLOAD_DIR to it.
Example:
- UPLOAD_DIR=/home/your_user/domains/your-domain.com/uploads
Use your real Hostinger username. The env key must be UPLOAD_DIR, not UPLOAD\\_DIR.
If UPLOAD_DIR is missing, the server will try to use a persistent Hostinger/Home uploads folder instead of server/uploads.

Before restarting, confirm these files exist in Hostinger File Manager:
- server/client/customer/dist/index.html
- server/client/admin/dist/index.html

After restart:
- Open /healthz
- Open /readyz
- Open /
- Open /admin
`;

    fs.writeFileSync(path.join(stagingDir, "HOSTINGER_DEPLOY_README.txt"), notes);
}

function main() {
    ensureExists(serverDir);
    ensureExists(clientDir);
    ensureExists(path.join(serverDir, "package-lock.json"));

    fs.rmSync(stagingDir, { recursive: true, force: true });
    fs.mkdirSync(stagingDir, { recursive: true });

    copyClientDist("admin");
    copyClientDist("customer");

    for (const [sourcePath, targetPath] of serverCopies) {
        const source = path.join(serverDir, sourcePath);
        if (!fs.existsSync(source)) continue;
        copyDirectory(source, path.join(stagingServerDir, targetPath));
    }

    fs.rmSync(path.join(stagingServerDir, ".env"), { force: true });
    writeRootStartupFiles();
    writeHostingerNotes();

    fs.rmSync(zipPath, { force: true });
    if (process.platform === "win32") {
        execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
            "Add-Type -AssemblyName System.IO.Compression.FileSystem; " +
            "[IO.Compression.ZipFile]::CreateFromDirectory($env:LAYLAS_ZIP_SOURCE, $env:LAYLAS_ZIP_TARGET)"
        ], {
            stdio: "inherit",
            env: { ...process.env, LAYLAS_ZIP_SOURCE: stagingDir, LAYLAS_ZIP_TARGET: zipPath },
        });
    } else {
        execFileSync("zip", ["-qry", zipPath, "."], { cwd: stagingDir, stdio: "inherit" });
    }

    console.log(`Hostinger app prepared at: ${stagingDir}`);
    console.log(`Hostinger zip prepared at: ${zipPath}`);
}

main();
