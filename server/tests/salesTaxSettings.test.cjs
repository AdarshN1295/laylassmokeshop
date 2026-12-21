const { test } = require('node:test');
const assert = require('node:assert/strict');
const dbPath = require.resolve('../src/config/db');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { query: async () => ({ rows: [] }) } };
const { validateSalesTax, computeTotals } = require('../src/services/pricing');

const valid = { defaultRate: 0, stateRates: [{ state: 'OH', rate: 8 }], taxOnShipping: true, pricesIncludeTax: false, confirmedBy: 'Owner' };

test('accepts confirmed rates and charges the store state only', () => {
    const gst = validateSalesTax(valid);
    const items = [{ unit_price: 50, quantity: 2 }];
    assert.equal(computeTotals({ items, gst, shippingState: 'OH' }).total, 108);
    assert.equal(computeTotals({ items, gst, shippingState: 'MI' }).total, 100);
});

test('rejects settings that would misprice checkout', () => {
    for (const patch of [
        { defaultRate: undefined }, { defaultRate: '' }, { defaultRate: -1 }, { defaultRate: 800 }, { stateRates: undefined },
        { stateRates: [{ state: 'Ohio', rate: 8 }] }, { stateRates: [{ state: 'OH', rate: null }] },
        { stateRates: [{ state: 'OH', rate: 8 }, { state: 'OH', rate: 7 }] },
        { pricesIncludeTax: 'no' }, { confirmedBy: ' ' },
    ]) assert.throws(() => validateSalesTax({ ...valid, ...patch }));
});

const withRates = (productRates, extra = {}) => validateSalesTax({ ...valid, ...extra, productRates });
const line = (patch) => ({ product_id: 'a', unit_price: 100, quantity: 1, ...patch });
const none = { basis: 'none' };

test('product types use their own Ohio sales tax, and other states never see Ohio product rates', () => {
    const gst = withRates({ general: { salesTax: 0, excise: none }, cigars: { salesTax: null, excise: { basis: 'price', rate: 10 } } });
    const items = [line({ tax_type: 'general' }), line({ product_id: 'b' })];
    const mixed = computeTotals({ items, gst, shippingState: 'OH' });
    assert.equal(mixed.taxAmount, 8);
    assert.equal(mixed.taxLabel, 'Sales tax');
    assert.deepEqual(mixed.taxDetails.rates, [{ rate: 0, taxable: 100, tax: 0 }, { rate: 8, taxable: 100, tax: 8 }]);
    assert.equal(computeTotals({ items: [line({ tax_type: 'cigars' })], gst, shippingState: 'MI' }).total, 100);
});

test('tobacco and vape tax works on every basis, with or without sales tax on top', () => {
    const total = (excise, item = {}, extra) => {
        const t = computeTotals({ items: [line({ tax_type: 'cigars', quantity: 2, ...item })], gst: withRates({ cigars: { salesTax: null, excise } }, extra), shippingState: 'OH' });
        return [t.exciseAmount, t.taxAmount, t.total];
    };
    assert.deepEqual(total({ basis: 'price', rate: 10 }), [20, 17.6, 237.6]);
    assert.deepEqual(total({ basis: 'wholesale', rate: 17 }, { wholesale_cost: '50.00' }), [17, 17.36, 234.36]);
    assert.deepEqual(total({ basis: 'unit', rate: 0.1 }, { tax_units: '30.000' }), [6, 16.48, 222.48]);
    assert.deepEqual(total({ basis: 'item', rate: 1.5 }), [3, 16.24, 219.24]);
    assert.deepEqual(total({ basis: 'item', rate: 1.5 }, {}, { exciseTaxable: false }), [3, 16, 219]);
});

test('a coupon lowers tax only on the products it covers, and shares always add up', () => {
    const gst = withRates({ general: { salesTax: 0, excise: none } });
    const items = [line({ tax_type: 'general' }), line({ product_id: 'b' })];
    assert.equal(computeTotals({ items, gst, shippingState: 'OH', discountAmount: 50, discountProductIds: ['b'] }).taxAmount, 4);
    assert.equal(computeTotals({ items, gst, shippingState: 'OH', discountAmount: 50, discountProductIds: ['a'] }).taxAmount, 8);
    const thirds = computeTotals({ items: [1, 2, 3].map(() => line({ unit_price: 3.33 })), gst, shippingState: 'OH', discountAmount: 1 });
    assert.equal(thirds.taxDetails.rates[0].taxable, 8.99);
});

test('rejects unusable product rates', () => {
    for (const rates of [
        { unknown: { salesTax: 1, excise: none } }, { cigars: { salesTax: 50, excise: none } }, { cigars: {} },
        { cigars: { excise: { basis: 'price', rate: 0 } } }, { cigars: { excise: { basis: 'weight', rate: 1 } } },
    ]) assert.throws(() => withRates(rates));
    assert.throws(() => withRates({ cigars: { excise: { basis: 'item', rate: 1 } } }, { pricesIncludeTax: true }), /only be added/);
});
