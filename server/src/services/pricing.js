// Order pricing. Every amount a customer is charged is worked out here, on
// the server, from prices read out of the database — never from a number the
// browser sent us.

const pool = require("../config/db");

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

function resolveTaxRate(gst, shippingState) {
    const override = (gst.stateRates || []).find(
        (row) => row.state && shippingState && row.state.toLowerCase() === String(shippingState).toLowerCase()
    );
    const rate = Number(override ? override.rate : gst.defaultRate);
    return Number.isFinite(rate) && rate >= 0 ? rate : DEFAULT_SALES_TAX.defaultRate;
}

/**
 * items: [{ unit_price, quantity, ... }]
 *
 * Returns every line the checkout summary shows plus `amountInPaise`, which
 * is the only amount Razorpay is ever told about.
 */
function computeTotals({ items, gst, shippingState, paymentMethod = "razorpay", discountAmount = 0, shippingFee = SHIPPING_FEE }) {
    const subtotal = round2(
        items.reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0)
    );

    const taxRate = resolveTaxRate(gst, shippingState);
    const shippingAmount = round2(shippingFee);
    const codFee = paymentMethod === "cod" ? COD_FEE : 0;
    const discount = Math.min(round2(discountAmount), subtotal);

    // Inclusive pricing means the listed price already contains SALES_TAX, so the
    // tax is extracted from the subtotal rather than added on top.
    const taxableBase = subtotal - discount + (gst.taxOnShipping ? shippingAmount : 0);
    const taxAmount = gst.pricesIncludeTax
        ? round2(taxableBase - taxableBase / (1 + taxRate / 100))
        : round2((taxableBase * taxRate) / 100);

    const total = gst.pricesIncludeTax
        ? round2(subtotal - discount + shippingAmount + codFee)
        : round2(subtotal - discount + shippingAmount + codFee + taxAmount);

    return {
        subtotal,
        taxRate,
        taxAmount,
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
    getGstSettings,
    computeTotals,
    round2,
    COD_FEE,
    SHIPPING_FEE,
};
