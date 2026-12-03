const crypto = require("crypto");

const XLSX = require("xlsx");



const PRODUCT_IMPORT_COLUMNS = [

    "id",

    "title",

    "tagline",

    "description",

    "handle",

    "vendor",

    "selling_price",

    "compare_price",

    "quantity",

    "available",

    "status",

    "tags",

    "low_stock_alert",

    "sku",

    "images",

];



const FIELD_HELP = [

    ["Column", "Required", "Example", "Notes"],

    ["id", "No", "19633716010", "Leave blank to create a new product. Existing IDs are updated."],

    ["title", "Yes", "Postpartum Laddoo", "Product name shown to shoppers."],

    ["tagline", "No", "Daily nourishment", "Short one-line hook."],

    ["description", "No", "<p>Rich in...</p>", "Plain text or HTML."],

    ["handle", "No", "postpartum-laddoo", "Leave blank to auto-generate from title."],

    ["vendor", "No", "LAYLA’S", "Defaults to LAYLA’S."],

    ["selling_price", "Yes", "999", "Numbers only. Do not include currency symbols."],

    ["compare_price", "No", "1199", "Optional crossed-out price."],

    ["quantity", "No", "25", "Leave blank if stock is not tracked."],

    ["available", "No", "true", "true/false, yes/no, 1/0. Defaults to true."],

    ["status", "No", "active", "active, draft, or archived. Defaults to active."],

    ["tags", "No", "laddoo, postpartum", "Comma-separated tags."],

    ["low_stock_alert", "No", "5", "Leave blank if not needed."],

    ["sku", "No", "JAA-LAD-001", "Optional SKU."],

    ["images", "No", "/uploads/products/a.png, /uploads/products/b.png", "Comma-separated image URLs. Blank keeps existing images when updating."],

];



const STATUS_VALUES = new Set(["active", "draft", "archived"]);

const BOOLEAN_TRUE = new Set(["true", "yes", "y", "1", "available", "active"]);

const BOOLEAN_FALSE = new Set(["false", "no", "n", "0", "unavailable", "inactive"]);



function createProductTemplateBuffer() {

    const workbook = XLSX.utils.book_new();

    const productsSheet = XLSX.utils.aoa_to_sheet([PRODUCT_IMPORT_COLUMNS]);

    productsSheet["!cols"] = PRODUCT_IMPORT_COLUMNS.map((column) => ({

        wch: Math.max(14, column.length + 4),

    }));



    const helpSheet = XLSX.utils.aoa_to_sheet(FIELD_HELP);

    helpSheet["!cols"] = [

        { wch: 20 },

        { wch: 12 },

        { wch: 34 },

        { wch: 72 },

    ];



    XLSX.utils.book_append_sheet(workbook, productsSheet, "Products");

    XLSX.utils.book_append_sheet(workbook, helpSheet, "Field Help");



    return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

}



function normalizeHeader(value) {

    return String(value || "")

        .trim()

        .toLowerCase()

        .replace(/\*/g, "")

        .replace(/[^a-z0-9]+/g, "_")

        .replace(/^_+|_+$/g, "");

}



function slugify(text) {

    return String(text || "")

        .trim()

        .toLowerCase()

        .replace(/[^a-z0-9]+/g, "-")

        .replace(/(^-|-$)+/g, "");

}



function cellText(value) {

    if (value == null) return "";

    return String(value).trim();

}



function isBlankRow(row) {

    return PRODUCT_IMPORT_COLUMNS.every((column) => cellText(row[column]) === "");

}



function parseNumber(value, field, rowNumber, { required = false, min = 0 } = {}) {

    const text = cellText(value).replace(/[₹,\s]/g, "");

    if (!text) {

        if (required) throw new Error(`${field} is required`);

        return null;

    }



    const parsed = Number(text);

    if (!Number.isFinite(parsed) || parsed < min) {

        throw new Error(`${field} must be a number${min != null ? ` >= ${min}` : ""}`);

    }



    return parsed;

}



function parseInteger(value, field) {

    const number = parseNumber(value, field);

    if (number == null) return null;

    if (!Number.isInteger(number)) throw new Error(`${field} must be a whole number`);

    return number;

}



function parseBoolean(value, fallback = true) {

    const text = cellText(value).toLowerCase();

    if (!text) return fallback;

    if (BOOLEAN_TRUE.has(text)) return true;

    if (BOOLEAN_FALSE.has(text)) return false;

    throw new Error("available must be true/false, yes/no, or 1/0");

}



function parseList(value) {

    return cellText(value)

        .split(/[\n,|]+/)

        .map((item) => item.trim())

        .filter(Boolean);

}



function parseJsonField(value, fallback) {

    if (value == null) return fallback;

    if (Array.isArray(value) || typeof value === "object") return value;

    try {

        return JSON.parse(value);

    } catch {

        return fallback;

    }

}



function generateProductId() {

    return String(crypto.randomInt(10000000000, 99999999999));

}



function normalizeImportedRows(buffer) {

    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });

    const sheet = workbook.Sheets.Products || workbook.Sheets[workbook.SheetNames[0]];

    if (!sheet) throw new Error("The workbook does not contain any sheets");



    const rawRows = XLSX.utils.sheet_to_json(sheet, {

        defval: "",

        blankrows: false,

        raw: false,

    });



    return rawRows

        .map((row) => {

            const normalized = {};

            for (const [key, value] of Object.entries(row)) {

                normalized[normalizeHeader(key)] = value;

            }

            return normalized;

        })

        .filter((row) => !isBlankRow(row));

}



function normalizeProduct(row, rowNumber) {

    const title = cellText(row.title);

    if (!title) throw new Error("title is required");



    const sellingPrice = parseNumber(row.selling_price || row.price, "selling_price", rowNumber, { required: true });

    const comparePrice = parseNumber(row.compare_price || row.compare_at_price, "compare_price", rowNumber);

    const quantity = parseInteger(row.quantity, "quantity");

    const lowStockAlert = parseInteger(row.low_stock_alert, "low_stock_alert");

    const status = cellText(row.status).toLowerCase() || "active";



    if (!STATUS_VALUES.has(status)) {

        throw new Error("status must be active, draft, or archived");

    }



    return {

        id: cellText(row.id),

        title,

        tagline: cellText(row.tagline) || null,

        description: cellText(row.description) || null,

        handle: slugify(row.handle || title),

        vendor: cellText(row.vendor) || "LAYLA’S",

        selling_price: sellingPrice,

        compare_price: comparePrice,

        quantity,

        available: parseBoolean(row.available, true),

        status,

        tags: parseList(row.tags),

        low_stock_alert: lowStockAlert,

        sku: cellText(row.sku) || null,

        images: parseList(row.images),

    };

}



async function findExistingProduct(client, product) {

    if (product.id) {

        const byId = await client.query("SELECT * FROM products WHERE id = $1", [product.id]);

        if (byId.rows[0]) return byId.rows[0];

    }



    if (product.handle) {

        const byHandle = await client.query("SELECT * FROM products WHERE handle = $1 ORDER BY id LIMIT 1", [product.handle]);

        if (byHandle.rows[0]) return byHandle.rows[0];

    }



    return null;

}



async function upsertProduct(client, product, existingProduct) {

    const id = existingProduct?.id || product.id || generateProductId();

    const images = product.images.length > 0

        ? product.images

        : parseJsonField(existingProduct?.images, []);



    const values = [

        product.title,

        product.tagline,

        product.description,

        product.handle,

        product.vendor,

        product.selling_price,

        product.compare_price,

        product.quantity,

        product.available,

        product.status,

        JSON.stringify(product.tags),

        product.low_stock_alert,

        product.sku,

        JSON.stringify(images),

    ];



    if (existingProduct) {

        await client.query(

            `UPDATE products

             SET title = $1,

                 tagline = $2,

                 description = $3,

                 handle = $4,

                 vendor = $5,

                 selling_price = $6,

                 compare_price = $7,

                 quantity = $8,

                 available = $9,

                 status = $10,

                 tags = $11,

                 low_stock_alert = $12,

                 sku = $13,

                 images = $14,

                 updated_at = CURRENT_TIMESTAMP

             WHERE id = $15`,

            [...values, id]

        );

        return { action: "updated", id };

    }



    await client.query(

        `INSERT INTO products

            (id, title, tagline, description, handle, vendor, selling_price, compare_price, quantity, available, status, tags, low_stock_alert, sku, images)

         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,

        [id, ...values]

    );

    return { action: "created", id };

}



async function importProductsFromWorkbook(pool, buffer) {

    const rows = normalizeImportedRows(buffer);

    if (rows.length === 0) throw new Error("The Products sheet has no product rows");



    const errors = [];

    const validProducts = [];



    rows.forEach((row, index) => {

        const rowNumber = index + 2;

        try {

            validProducts.push({ rowNumber, product: normalizeProduct(row, rowNumber) });

        } catch (error) {

            errors.push({ row: rowNumber, message: error.message });

        }

    });



    if (errors.length > 0) {

        return {

            success: false,

            totalRows: rows.length,

            created: 0,

            updated: 0,

            errors,

        };

    }



    const client = await pool.connect();

    let created = 0;

    let updated = 0;



    try {

        await client.query("BEGIN");



        for (const { rowNumber, product } of validProducts) {

            try {

                const existing = await findExistingProduct(client, product);

                const result = await upsertProduct(client, product, existing);

                if (result.action === "created") created += 1;

                if (result.action === "updated") updated += 1;

            } catch (error) {

                errors.push({ row: rowNumber, message: error.message });

            }

        }



        if (errors.length > 0) {

            await client.query("ROLLBACK");

            return {

                success: false,

                totalRows: rows.length,

                created: 0,

                updated: 0,

                errors,

            };

        }



        await client.query("COMMIT");

        return {

            success: true,

            totalRows: rows.length,

            created,

            updated,

            errors: [],

        };

    } catch (error) {

        await client.query("ROLLBACK");

        throw error;

    } finally {

        client.release();

    }

}



module.exports = {

    PRODUCT_IMPORT_COLUMNS,

    createProductTemplateBuffer,

    importProductsFromWorkbook,

};

