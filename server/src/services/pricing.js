// Order pricing. Every amount a customer is charged is worked out here, on
// the server, from prices read out of the database — never from a number the
// browser sent us.

const pool = require("../config/db");
const usStates = require("../config/usStates.json");
const { TAX_TYPES, EXCISE_BASES, productRule, lineExcise, salesTaxLabel } = require("./productTax");

const COD_FEE = 0;
const SHIPPING_FEE = 0; // free shipping in the US for now

// Used when the SALES_TAX section of store settings hasn't been filled in yet.
// pricesIncludeTax: false — listed prices are exclusive of SALES_TAX (see the
// "(exclusive of all taxes)" note under the price on the product page); SALES_TAX
// is added on top here rather than extracted from the listed price.
const DEFAULT_SALES_TAX = {
    defaultRate: 0,
    pricesIncludeTax: false,
    taxOnShipping: true,
    stateRates: [],
};

function round2(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Reads the SALES_TAX section saved by the admin Settings tab. Requires explicit configuration rather than applying inherited Indian rates.
 */
async function getGstSettings() {
    const result = await pool.query(
        "SELECT data FROM store_settings WHERE section = 'sales-tax-settings'"
    );
    const raw = result.rows[0]?.data;
    const saved = typeof raw === "string" ? JSON.parse(raw) : raw;
    const configured = saved ?? (process.env.US_SALES_TAX_RATE !== undefined
        ? { defaultRate: Number(process.env.US_SALES_TAX_RATE) } : null);
    if (!configured || configured.defaultRate === undefined || !Number.isFinite(Number(configured.defaultRate)) || Number(configured.defaultRate) < 0) {
        throw new Error("Configure US sales tax settings before enabling checkout");
    }
    return { ...DEFAULT_SALES_TAX, ...configured };
}

/** Checks the sales tax settings saved by the admin Taxation tab. */
function validateSalesTax(data) {
    const validRate = (rate) => typeof rate === "number" && Number.isFinite(rate) && rate >= 0 && rate <= 20;
    if (!validRate(data.defaultRate)) throw new Error("Enter a sales tax rate between 0 and 20");
    if (typeof data.taxOnShipping !== "boolean" || typeof data.pricesIncludeTax !== "boolean") {
        throw new Error("Choose how prices and delivery fees are taxed");
    }
    if (!Array.isArray(data.stateRates)) throw new Error("State rates must be a list");

    const seen = new Set();
    for (const row of data.stateRates) {
        if (!usStates.some(([code]) => code === row?.state)) throw new Error("Choose a valid state for every rate");
        if (seen.has(row.state)) throw new Error(`${row.state} is listed twice`);
        if (!validRate(row.rate)) throw new Error(`Enter a rate between 0 and 20 for ${row.state}`);
        seen.add(row.state);
    }
    if (data.exciseTaxable !== undefined && typeof data.exciseTaxable !== "boolean") {
        throw new Error("Choose if sales tax applies to the tobacco and vape tax");
    }
    const productRates = data.productRates ?? {};
    if (typeof productRates !== "object" || Array.isArray(productRates)) throw new Error("Product rates are not valid");
    for (const [type, rule] of Object.entries(productRates)) {
        const label = TAX_TYPES.find(([key]) => key === type)?.[1];
        if (!label) throw new Error("Unknown product tax type");
        if (rule?.salesTax != null && !validRate(rule.salesTax)) throw new Error(`Enter a sales tax between 0 and 20 for ${label}`);
        const { basis, rate } = rule?.excise || {};
        if (!EXCISE_BASES.includes(basis)) throw new Error(`Choose how tobacco or vape tax works for ${label}`);
        if (basis === "none") continue;
        const limit = ["wholesale", "price"].includes(basis) ? 200 : 1000;
        if (typeof rate !== "number" || !(rate > 0 && rate <= limit)) throw new Error(`Enter a tobacco or vape tax rate above 0 for ${label}`);
        if (data.pricesIncludeTax) {
            throw new Error("Tobacco and vape tax can only be added when sales tax is added at checkout");
        }
    }
    if (typeof data.confirmedBy !== "string" || !data.confirmedBy.trim()) throw new Error("Enter who confirmed the rates");
    return data;
}

function resolveTaxRate(gst, shippingState) {
    const override = (gst.stateRates || []).find(
        (row) => row.state && shippingState && row.state.toLowerCase() === String(shippingState).toLowerCase()
    );
    const rate = Number(override ? override.rate : gst.defaultRate);
    return Number.isFinite(rate) && rate >= 0 ? rate : DEFAULT_SALES_TAX.defaultRate;
}

/** Splits a discount over the lines it covers, to the cent. */
function allocateDiscount(items, discount, productIds) {
    const covered = items.map((item) => !productIds?.length || productIds.includes(String(item.product_id)));
    const lineTotal = (item) => Number(item.unit_price) * Number(item.quantity);
    const base = items.reduce((sum, item, index) => sum + (covered[index] ? lineTotal(item) : 0), 0);
    let running = 0;
    let given = 0;
    return items.map((item, index) => {
        if (!covered[index] || base <= 0) return 0;
        running += lineTotal(item);
        const upToHere = round2((discount * running) / base);
        const share = round2(upToHere - given);
        given = upToHere;
        return share;
    });
}

/**
 * items: [{ unit_price, quantity, product_id, tax_type, ... }]
 *
 * Returns every line the checkout summary shows plus `amountInPaise`, which
 * is the only amount Razorpay is ever told about.
 *
 * discountProductIds: the products a restricted coupon covers, so the right
 * lines lose taxable value when products have different tax rates.
 */
function computeTotals({ items, gst, shippingState, paymentMethod = "razorpay", discountAmount = 0, discountProductIds = [], shippingFee = SHIPPING_FEE }) {
    const subtotal = round2(
        items.reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0)
    );

    const taxRate = resolveTaxRate(gst, shippingState);
    const shippingAmount = round2(shippingFee);
    const codFee = paymentMethod === "cod" ? COD_FEE : 0;
    const discount = Math.min(round2(discountAmount), subtotal);
    const discounts = allocateDiscount(items, discount, discountProductIds);

    const taxableByRate = new Map();
    const addTaxable = (rate, amount) => {
        if (amount > 0) taxableByRate.set(rate, (taxableByRate.get(rate) || 0) + amount);
    };
    const exciseByType = new Map();

    items.forEach((item, index) => {
        const rule = productRule(gst, shippingState, item.tax_type);
        const net = Number(item.unit_price) * Number(item.quantity) - discounts[index];
        const excise = round2(lineExcise(rule, item, net));
        if (excise > 0) exciseByType.set(item.tax_type, round2((exciseByType.get(item.tax_type) || 0) + excise));
        addTaxable(rule?.salesTax ?? taxRate, net + (gst.exciseTaxable !== false ? excise : 0));
    });
    if (gst.taxOnShipping) addTaxable(taxRate, shippingAmount);

    // Inclusive pricing means the listed price already contains SALES_TAX, so the
    // tax is extracted from the subtotal rather than added on top.
    const rates = [...taxableByRate].map(([rate, taxable]) => ({
        rate,
        taxable: round2(taxable),
        tax: gst.pricesIncludeTax
            ? round2(taxable - taxable / (1 + rate / 100))
            : round2((taxable * rate) / 100),
    }));
    const taxAmount = round2(rates.reduce((sum, row) => sum + row.tax, 0));

    const excise = TAX_TYPES.filter(([type]) => exciseByType.has(type))
        .map(([type, label]) => ({ type, label, amount: exciseByType.get(type) }));
    const exciseAmount = round2(excise.reduce((sum, row) => sum + row.amount, 0));
    const taxDetails = { rates, excise };

    const total = round2(
        subtotal - discount + shippingAmount + codFee + exciseAmount + (gst.pricesIncludeTax ? 0 : taxAmount)
    );

    return {
        subtotal,
        taxRate,
        taxAmount,
        taxLabel: salesTaxLabel(taxDetails, taxRate),
        exciseAmount,
        taxDetails,
        shippingAmount,
        codFee,
        discountAmount: discount,
        pricesIncludeTax: Boolean(gst.pricesIncludeTax),
        total,
        currency: "USD",
        // Razorpay works in the smallest currency unit. Rounding here (rather
        // than `total + "00"`) is what keeps $1799.50 from becoming $1799.5000.
        amountInCents: Math.round(total * 100),
        amountInPaise: Math.round(total * 100), // Legacy provider compatibility.
    };
}

module.exports = {
    validateSalesTax,
    getGstSettings,
    computeTotals,
    round2,
    COD_FEE,
    SHIPPING_FEE,
};
