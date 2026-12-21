// Product tax types: which rates apply to a product and what data they need.

const TAX_TYPES = require("../config/productTaxTypes.json");

// Product-type rates are the store's own state's rates. Other states have
// their own rules, so orders shipped there only use the plain state rate.
const HOME_STATE = "OH";

// How a tobacco or vape (excise) rate is turned into an amount.
const EXCISE_BASES = ["none", "wholesale", "price", "unit", "item"];

/** Accepts a type's key or its full label; blank means no type. */
function parseTaxType(value) {
    const text = String(value ?? "").trim().toLowerCase();
    if (!text) return null;
    const match = TAX_TYPES.find(([key, label]) => key.toLowerCase() === text || label.toLowerCase() === text);
    if (!match) throw new Error(`Tax type must be one of: ${TAX_TYPES.map(([key]) => key).join(", ")}`);
    return match[0];
}

function parseTaxNumber(value, label) {
    if (value == null || String(value).trim() === "") return null;
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0 || number > 1000000) throw new Error(`${label} must be a number of 0 or more`);
    return number;
}

function productRule(settings, state, taxType) {
    if (String(state || "").toUpperCase() !== HOME_STATE || !taxType) return null;
    return settings.productRates?.[taxType] || null;
}

/** What a product still needs before its tobacco/vape tax can be worked out. */
function missingTaxData(rule, product) {
    const basis = rule?.excise?.basis;
    if (basis === "unit" && !(Number(product.tax_units) > 0)) return "mL or grams per item";
    if (basis === "wholesale" && !(Number(product.wholesale_cost) > 0)) return "wholesale cost";
    return null;
}

/** Tobacco/vape tax for one order line. `net` is the line after discounts. */
function lineExcise(rule, item, net) {
    const rate = Number(rule?.excise?.rate) || 0;
    const quantity = Number(item.quantity);
    switch (rule?.excise?.basis) {
        case "wholesale": return (Number(item.wholesale_cost || 0) * quantity * rate) / 100;
        case "price": return (net * rate) / 100;
        case "unit": return Number(item.tax_units || 0) * quantity * rate;
        case "item": return quantity * rate;
        default: return 0;
    }
}

function parseDetails(value) {
    if (typeof value !== "string") return value || null;
    try { return JSON.parse(value); } catch { return null; }
}

/** "Sales tax (8%)", or plain "Sales tax" when products had different rates. */
function salesTaxLabel(details, fallbackRate) {
    const rates = (parseDetails(details)?.rates || []).filter((row) => row.taxable > 0);
    if (rates.length > 1) return "Sales tax";
    return `Sales tax (${Number(rates[0]?.rate ?? fallbackRate ?? 0)}%)`;
}

module.exports = {
    TAX_TYPES, HOME_STATE, EXCISE_BASES,
    parseTaxType, parseTaxNumber, productRule, missingTaxData, lineExcise, parseDetails, salesTaxLabel,
};
