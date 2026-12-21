const schema = require("../config/websiteContentSchema.json");
function safeUrl(value, image = false) {
    if (typeof value !== "string") return false;
    const text = value.trim();
    return text === "" || (!/[\\\u0000-\u001f]/.test(text) &&
        (/^https?:\/\//i.test(text) || (!image && /^(mailto:|tel:|#)/i.test(text)) || (text.startsWith("/") && !text.startsWith("//"))));
}
function validateValue(value, definition, label) {
    if (definition.optional && value === undefined) return;
    if (definition.type === "image") {
        if (value == null) return;
        const url = typeof value === "string" ? value : value?.url;
        if (!safeUrl(url, true) || url.length > 2000) throw new Error(`${label}: choose an uploaded image or a valid image URL`);
    } else if (definition.type === "array") {
        if (!Array.isArray(value) || value.length > 100) throw new Error(`${label}: use a list with at most 100 entries`);
        value.forEach((entry, index) => validateValue(entry, definition.item, `${label}, entry ${index + 1}`));
    } else if (definition.type === "tuple") {
        if (!Array.isArray(value) || value.length !== definition.fields.length) throw new Error(`${label}: invalid row`);
        definition.fields.forEach((field, index) => validateValue(value[index], field, `${label}: ${field.label}`));
    } else if (definition.type === "object") {
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label}: invalid content`);
        definition.fields.forEach(field => validateValue(value[field.name], field, `${label}: ${field.label}`));
    } else if (definition.type === "number") {
        if (!Number.isFinite(value) || value < 0 || value > 1000000) throw new Error(`${label}: enter a valid number`);
    } else if (definition.type === "boolean") {
        if (typeof value !== "boolean") throw new Error(`${label}: invalid visibility value`);
    } else {
        if (typeof value !== "string" || value.length > (definition.type === "textarea" ? 12000 : 2000)) throw new Error(`${label}: text is missing or too long`);
        if (definition.type === "url" && !safeUrl(value)) throw new Error(`${label}: use a relative site path or an https:// link`);
    }
}
function validateWebsiteContent(section, data) {
    if (data.version !== 2) return; // Existing policy/legacy editors retain their format.
    const page = schema.pages[section];
    if (!page) throw new Error("This section does not support the page editor");
    for (const bucket of ["fields", "lists", "hidden"]) {
        if (!data[bucket] || typeof data[bucket] !== "object" || Array.isArray(data[bucket])) throw new Error(`Invalid ${bucket}`);
    }
    for (const group of page.groups) {
        for (const field of group.fields) if (Object.hasOwn(data.fields, field.key)) validateValue(data.fields[field.key], field, `${group.title}: ${field.label}`);
        if (Object.hasOwn(data.hidden, group.id) && typeof data.hidden[group.id] !== "boolean") throw new Error("Section visibility must be true or false");
    }
    const grid = section === "homepage" ? data.lists.gridProducts : null;
    for (const list of page.lists) if (Object.hasOwn(data.lists, list.key)) validateValue(data.lists[list.key], list, list.label);
    if (grid && grid.perRow !== undefined && !(Number.isInteger(grid.perRow) && grid.perRow >= 2 && grid.perRow <= 6)) {
        throw new Error("Product grid: products per row must be a whole number from 2 to 6");
    }
    if (grid && grid.maxProducts !== undefined && !(Number.isInteger(grid.maxProducts) && grid.maxProducts >= 1 && grid.maxProducts <= 100)) {
        throw new Error("Product grid: the maximum must be a whole number from 1 to 100");
    }
    if (section === "utilities") validateShopFilters(data);
}
function validateShopFilters(data) {
    const known = Object.keys(schema.pages.utilities.lists.find((list) => list.key === "filterOrder").itemTitles);
    const order = data.lists.filterOrder;
    if (order !== undefined) {
        const ids = order.map((entry) => entry?.id);
        if (new Set(ids).size !== ids.length || ids.some((id) => !known.includes(id))) throw new Error("Shop filters: each filter can appear only once");
    }
    const ratings = data.lists.ratingOptions;
    if (ratings !== undefined && ratings.some((stars) => !Number.isInteger(stars) || stars < 1 || stars > 5)) throw new Error("Shop filters: rating options must be whole numbers from 1 to 5");
    const brands = data.fields["filters.number-4"];
    if (brands !== undefined && !(Number.isInteger(brands) && brands >= 1 && brands <= 100)) throw new Error("Shop filters: brands shown must be a whole number from 1 to 100");
}
module.exports = { validateWebsiteContent, safeUrl };
