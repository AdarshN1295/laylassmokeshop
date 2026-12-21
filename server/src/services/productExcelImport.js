const crypto = require("crypto");

const XLSX = require("xlsx");
const { TAX_TYPES, parseTaxType, parseTaxNumber } = require("./productTax");



const PRODUCT_IMPORT_COLUMNS = [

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
    "how_to_use",
    "benefits",
    "specifications",
    "image_text",
    "product_flag",
    "tax_type",
    "tax_units",
    "wholesale_cost",
    "track_quantity",
    "variants_json",

];



const FIELD_HELP = [

    ["Column", "Required", "Example", "Notes"],

    ["title", "Yes", "Postpartum Laddoo", "Product name shown to shoppers."],

    ["tagline", "No", "Daily nourishment", "Short one-line hook."],

    ["description", "No", "<p>Rich in...</p>", "Plain text or HTML."],

    ["handle", "No", "example-accessory", "Leave blank for an automatic unique handle. An existing explicit handle updates that product once per file."],

    ["vendor", "No", "LAYLA’S", "Defaults to LAYLA’S."],

    ["selling_price", "Yes", "999", "Numbers only. Do not include currency symbols."],

    ["compare_price", "No", "1199", "Optional crossed-out price."],

    ["quantity", "No", "25", "Leave blank if stock is not tracked."],

    ["available", "No", "true", "true/false, yes/no, 1/0. Defaults to true."],

    ["status", "No", "active", "active, draft, or archived. Defaults to active."],

    ["tags", "No", "laddoo, postpartum", "Comma-separated tags."],

    ["low_stock_alert", "No", "5", "Leave blank if not needed."],

    ["sku", "No", "JAA-LAD-001", "Optional SKU."],

    ["how_to_use","No","<p>Follow the included instructions.</p>","Plain text or HTML. Blank keeps existing content."],
    ["benefits","No","Easy to clean","Benefits of use. Plain text or HTML."],
    ["specifications","No","Material: glass","Product specifications."],
    ["image_text","No","GLASS","Image overlay, up to 120 characters."],
    ["product_flag","No","New","Storefront badge, up to 40 characters."],
    ["tax_type","No","accessories",`One of: ${TAX_TYPES.map(([key]) => key).join(", ")}. Blank keeps the current type.`],
    ["tax_units","No","30","mL or grams in one item, for taxes charged per mL or gram."],
    ["wholesale_cost","No","7.50","What the store pays for one item, for taxes based on wholesale cost. Never shown to customers."],
    ["track_quantity","No","true","Set false for untracked stock. If omitted, enter quantity to track stock."],
    ["variants_json","No","[{\"title\":\"Blue\",\"sku\":\"BLUE-01\",\"selling_price\":19.99,\"compare_price\":24.99,\"quantity\":5,\"image\":\"/uploads/blue.png\",\"available\":true}]","One JSON array per product. Blank keeps variants, [] removes them."],
    ["images", "No", "/uploads/products/a.png, /uploads/products/b.png", "Comma-separated image URLs. Blank keeps existing images when updating."],

];



const STATUS_VALUES = new Set(["active", "draft", "archived"]);

const BOOLEAN_TRUE = new Set(["true", "yes", "y", "1", "available", "active"]);

const BOOLEAN_FALSE = new Set(["false", "no", "n", "0", "unavailable", "inactive"]);



const EXAMPLE_PRODUCT = {
    title: "Example Glass Accessory",
    tagline: "Compact and easy to clean",
    description: "<p>A sample product description.</p>",
    vendor: "Layla\u2019s Smoke Shop",
    selling_price: 19.99,
    compare_price: 24.99,
    quantity: 12,
    available: true,
    status: "draft",
    tags: "glass, accessories",
    low_stock_alert: 3,
    sku: "EXAMPLE-001",
    how_to_use: "Follow the instructions included with the product.",
    benefits: "Compact size and easy cleaning.",
    specifications: "Material: glass; length: 4 inches",
    image_text: "4 INCHES",
    product_flag: "New",
    tax_type: "accessories",
    track_quantity: true,
    variants_json: JSON.stringify([{
        title: "Blue", sku: "EXAMPLE-BLUE", selling_price: 19.99, compare_price: 24.99,
        quantity: 6, available: true,
    }]),
};

function createProductTemplateBuffer(format = "xlsx") {
    const rows = [PRODUCT_IMPORT_COLUMNS, PRODUCT_IMPORT_COLUMNS.map((field) => EXAMPLE_PRODUCT[field] ?? "")];
    const productsSheet = XLSX.utils.aoa_to_sheet(rows);
    if (format === "csv") {
        return Buffer.from("\uFEFF" + XLSX.utils.sheet_to_csv(productsSheet, { RS: "\r\n" }) + "\r\n");
    }

    const workbook = XLSX.utils.book_new();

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



function parseBoolean(value, fallback = true, field = "available") {

    const text = cellText(value).toLowerCase();

    if (!text) return fallback;

    if (BOOLEAN_TRUE.has(text)) return true;

    if (BOOLEAN_FALSE.has(text)) return false;

    throw new Error(field + " must be true/false, yes/no, or 1/0");

}



function parseList(value) {
    const parsed = parseJsonField(value, null);
    if (Array.isArray(parsed)) return parsed.map(cellText).filter(Boolean);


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

    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false, raw: true });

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

            return { rowNumber: row.__rowNum__ + 1, fields: normalized };

        })

        .filter(({ fields }) => !isBlankRow(fields));

}



function optionalText(value, field, limit) {
    const text = cellText(value);
    if (text.length > limit) throw new Error(field + " must be " + limit + " characters or fewer");
    return text || null;
}

function richText(value, field) {
    const text = optionalText(value, field, 100000);
    if (text === null) return null;
    const parsed = parseJsonField(text, null);
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) return JSON.stringify(parsed);
    return JSON.stringify(typeof parsed === "string" ? parsed : text);
}

function parseVariants(value, rowNumber) {
    if (!cellText(value)) return null;
    const variants = parseJsonField(value, null);
    if (!Array.isArray(variants)) throw new Error("variants_json must be a JSON array");
    return variants.map((variant, index) => {
        const field = "Variant " + (index + 1);
        if (!variant || !cellText(variant.title)) throw new Error(field + " needs a title");
        return {
            id: cellText(variant.id),
            title: cellText(variant.title),
            sku: cellText(variant.sku) || null,
            selling_price: parseNumber(variant.selling_price, field + " price", rowNumber, { required: true }),
            compare_price: parseNumber(variant.compare_price, field + " compare price", rowNumber),
            quantity: parseInteger(variant.quantity, field + " quantity"),
            available: parseBoolean(variant.available, true, field + " available"),
            image: cellText(variant.image) || null,
        };
    });
}

function normalizeProduct(row, rowNumber) {

    const title = cellText(row.title);

    if (!title) throw new Error("title is required");



    const sellingPrice = parseNumber(row.selling_price || row.price, "selling_price", rowNumber, { required: true });

    const comparePrice = parseNumber(row.compare_price || row.compare_at_price, "compare_price", rowNumber);

    const trackQuantity = parseBoolean(row.track_quantity, null, "track_quantity");
    const quantity = trackQuantity === false ? null : parseInteger(row.quantity, "quantity") ?? (trackQuantity ? 0 : null);

    const lowStockAlert = trackQuantity === false ? null : parseInteger(row.low_stock_alert, "low_stock_alert");

    const status = cellText(row.status).toLowerCase() || "active";



    if (!STATUS_VALUES.has(status)) {

        throw new Error("status must be active, draft, or archived");

    }



    return {

        id: cellText(row.id),

        title,

        tagline: cellText(row.tagline) || null,

        description: cellText(row.description) || null,

        handle: slugify(row.handle || title) || "product",
        explicitHandle: Boolean(slugify(row.handle)),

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
        how_to_use: richText(row.how_to_use, "How to use"),
        benefits: richText(row.benefits, "Benefits of use"),
        specifications: optionalText(row.specifications, "Specifications", 100000),
        image_text: optionalText(row.image_text, "Image text", 120),
        product_flag: optionalText(row.product_flag, "Product flag", 40),
        tax_type: parseTaxType(row.tax_type),
        tax_units: parseTaxNumber(row.tax_units, "tax_units"),
        wholesale_cost: parseTaxNumber(row.wholesale_cost, "wholesale_cost"),
        variants: parseVariants(row.variants_json, rowNumber),

    };

}



async function findProductByHandle(client, handle) {
    const result = await client.query("SELECT * FROM products WHERE handle = $1 ORDER BY id LIMIT 1", [handle]);
    return result.rows[0];
}

async function findExistingProduct(client, product, importedIds) {
    // Older exports can identify an existing product. New products always receive a generated ID.
    if (product.id) {
        const result = await client.query("SELECT * FROM products WHERE id = $1", [product.id]);
        const existing = result.rows[0];
        if (existing) return importedIds.has(String(existing.id)) ? null : existing;
    }
    if (!product.explicitHandle) return null;
    const existing = await findProductByHandle(client, product.handle);
    return existing && !importedIds.has(String(existing.id)) ? existing : null;
}

async function uniqueHandle(client, base, existingId) {
    let handle = base;
    for (let suffix = 2; ; suffix += 1) {
        const existing = await findProductByHandle(client, handle);
        if (!existing || String(existing.id) === String(existingId)) return handle;
        handle = base + "-" + suffix;
    }
}

async function upsertProduct(client, product, existingProduct) {

    const id = existingProduct?.id || generateProductId();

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
        product.how_to_use,
        product.benefits,
        product.specifications,
        product.image_text,
        product.product_flag,
        product.tax_type,
        product.tax_units,
        product.wholesale_cost,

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
                 how_to_use = COALESCE($15, how_to_use),
                 benefits = COALESCE($16, benefits),
                 specifications = COALESCE($17, specifications),
                 image_text = COALESCE($18, image_text),
                 product_flag = COALESCE($19, product_flag),
                 tax_type = COALESCE($20, tax_type),
                 tax_units = COALESCE($21, tax_units),
                 wholesale_cost = COALESCE($22, wholesale_cost),

                 updated_at = CURRENT_TIMESTAMP

             WHERE id = $23`,

            [...values, id]

        );

        return { action: "updated", id };

    }



    await client.query(

        `INSERT INTO products

            (id, title, tagline, description, handle, vendor, selling_price, compare_price, quantity, available, status, tags, low_stock_alert, sku, images, how_to_use, benefits, specifications, image_text, product_flag, tax_type, tax_units, wholesale_cost)

         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)`,

        [id, ...values]

    );

    return { action: "created", id };

}



async function replaceVariants(client, productId, variants) {
    if (variants === null) return;
    const { rows } = await client.query(
        "SELECT id, title, sku FROM product_variants WHERE product_id = $1 ORDER BY position, id FOR UPDATE",
        [productId]
    );
    const remaining = new Map(rows.map((row) => [String(row.id), row]));
    for (const [position, variant] of variants.entries()) {
        const existing = remaining.get(String(variant.id)) || [...remaining.values()].find((row) =>
            variant.sku ? row.sku === variant.sku : row.title === variant.title
        );
        const values = [variant.title, variant.sku, variant.selling_price, variant.compare_price,
            variant.quantity, variant.available, variant.image, position, productId];
        if (existing) {
            await client.query(
                "UPDATE product_variants SET title = $1, sku = $2, selling_price = $3, compare_price = $4, quantity = $5, available = $6, image = $7, position = $8 WHERE product_id = $9 AND id = $10",
                [...values, existing.id]
            );
            remaining.delete(String(existing.id));
        } else {
            await client.query(
                "INSERT INTO product_variants (title, sku, selling_price, compare_price, quantity, available, image, position, product_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
                values
            );
        }
    }
    for (const { id } of remaining.values()) {
        await client.query("DELETE FROM product_variants WHERE product_id = $1 AND id = $2", [productId, id]);
    }
}

async function importProductsFromWorkbook(pool, buffer) {

    const rows = normalizeImportedRows(buffer);

    if (rows.length === 0) throw new Error("The Products sheet has no product rows");



    const errors = [];

    const validProducts = [];



    rows.forEach(({ fields: row, rowNumber }) => {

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
    const importedIds = new Set();



    try {

        await client.query("BEGIN");



        for (const { rowNumber, product } of validProducts) {

            try {

                const existing = await findExistingProduct(client, product, importedIds);
                product.handle = await uniqueHandle(client, product.handle, existing?.id);

                const result = await upsertProduct(client, product, existing);
                await replaceVariants(client, result.id, product.variants);
                importedIds.add(String(result.id));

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

            statuses: validProducts.reduce((counts, { product }) => ({ ...counts, [product.status]: (counts[product.status] || 0) + 1 }), {}),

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
    replaceVariants,

};

