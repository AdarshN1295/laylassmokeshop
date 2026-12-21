// Bulk product images: a sheet of product names and Google Drive links.
//
// readImageSheet + planImages decide what would happen (the preview); nothing
// is written until applyProductImages runs for one product at a time.

const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const XLSX = require("xlsx");
const { ensureUploadSubdir } = require("../config/uploadPaths");
const { publicUploadUrl } = require("./uploadUrl");
const { processProductImage } = require("./imageProcessing");
const { parseDriveLink, downloadDriveImage } = require("./driveImage");

const MAX_IMAGES_PER_PRODUCT = 10;

function text(value) {
    return value == null ? "" : String(value).trim();
}

/** Names match regardless of capitals and extra spaces, and nothing looser. */
function nameKey(value) {
    return text(value).normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

function readWorkbook(buffer) {
    const isExcel = buffer.subarray(0, 2).toString("latin1") === "PK" || buffer.readUInt8(0) === 0xd0;
    if (isExcel) return XLSX.read(buffer, { type: "buffer" });

    // Excel saves plain "CSV" in the Windows code page rather than UTF-8;
    // reading that wrongly would stop names such as "Café" from matching.
    let csv;
    try {
        csv = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
        csv = new TextDecoder("windows-1252").decode(buffer);
    }
    return XLSX.read(csv, { type: "string", raw: true });
}

function readImageSheet(buffer) {
    if (!buffer?.length) throw new Error("The file is empty");

    let rows;
    try {
        const workbook = readWorkbook(buffer);
        rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {
            header: 1, defval: "", blankrows: true, raw: false,
        });
    } catch {
        throw new Error("This file could not be read. Upload a CSV file");
    }

    const headers = (rows[0] || []).map((header) => text(header).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
    const imageColumns = headers.flatMap((header, index) =>
        /\b(images?|photos?|pictures?|links?|urls?|drive)\b/.test(header) && !/\b(text|alt|name)\b/.test(header) ? [index] : []
    );
    const nameColumn = headers.findIndex((header, index) =>
        !imageColumns.includes(index) && /^(product|name|title|product name|product title)$/.test(header)
    );
    if (nameColumn < 0 || !imageColumns.length) {
        throw new Error("The first row must have the columns product_name and image_link");
    }

    return rows.slice(1).flatMap((row, index) => {
        // Our own CSV exports put ' before =, +, - and @ to block formulas.
        const name = text(row[nameColumn]).replace(/^'(?=[=+@-])/, "");
        const links = imageColumns.flatMap((column) => text(row[column]).split(/[\s,;|]+/).filter(Boolean));
        return name || links.length ? [{ row: index + 2, name, links }] : [];
    });
}

/** Groups rows by product and labels each one; only "ready" can be applied. */
function planImages(rows, products) {
    const byName = new Map();
    for (const product of products) {
        const key = nameKey(product.title);
        if (!byName.has(key)) byName.set(key, []);
        byName.get(key).push(product);
    }

    const groups = new Map();
    for (const { row, name, links } of rows) {
        const key = nameKey(name) || `blank-${row}`;
        if (!groups.has(key)) groups.set(key, { key, name, rows: [], links: [] });
        const group = groups.get(key);
        group.rows.push(row);
        for (const link of links) if (!group.links.includes(link)) group.links.push(link);
    }

    return [...groups.values()].map(({ key, ...group }) => {
        const matches = group.name ? byName.get(key) || [] : [];
        const problem = (status, message) => ({ ...group, status, message });

        if (!group.name) return problem("invalid", "Product name is empty");
        if (!matches.length) return problem("not_found", "No product has this name");
        if (matches.length > 1) return problem("duplicate", `${matches.length} products have this name`);
        if (!group.links.length) return problem("invalid", "Image link is empty");
        if (group.links.length > MAX_IMAGES_PER_PRODUCT) {
            return problem("invalid", `More than ${MAX_IMAGES_PER_PRODUCT} images for one product`);
        }
        for (const link of group.links) {
            try {
                parseDriveLink(link);
            } catch (error) {
                return problem("invalid", error.message);
            }
        }
        return { ...group, status: "ready", productId: String(matches[0].id) };
    });
}

function parseImages(value) {
    if (Array.isArray(value)) return value;
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

/**
 * Downloads every link and then updates only this product's images. If any
 * link fails nothing changes, so the row can simply be fixed and sent again.
 */
async function applyProductImages(pool, { productId, links, mode }, download = downloadDriveImage) {
    const processed = [];
    for (const link of links) {
        try {
            const { buffer, mimetype } = await download(link);
            processed.push(await processProductImage(buffer, mimetype));
        } catch (error) {
            const label = links.length > 1 ? `Image ${processed.length + 1}: ` : "";
            throw Object.assign(new Error(label + error.message), { status: 422 });
        }
    }

    const dir = ensureUploadSubdir("products");
    const files = [];
    const client = await pool.connect();
    try {
        const urls = [];
        for (const { buffer, extension } of processed) {
            const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${extension}`;
            files.push(path.join(dir, filename));
            await fs.writeFile(files.at(-1), buffer);
            urls.push(publicUploadUrl("products", filename));
        }

        await client.query("BEGIN");
        const { rows } = await client.query("SELECT images FROM products WHERE id = $1 FOR UPDATE", [productId]);
        if (!rows.length) throw Object.assign(new Error("Product no longer exists"), { status: 404 });

        const images = mode === "append" ? [...parseImages(rows[0].images), ...urls] : urls;
        await client.query(
            "UPDATE products SET images = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            [JSON.stringify(images), productId]
        );
        await client.query("COMMIT");
        return images;
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        await Promise.all(files.map((file) => fs.rm(file, { force: true }).catch(() => {})));
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { MAX_IMAGES_PER_PRODUCT, readImageSheet, planImages, applyProductImages };
