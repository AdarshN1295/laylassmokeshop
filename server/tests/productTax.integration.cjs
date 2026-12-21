// Opt-in local database test (RUN_SHOPPING_DB_TEST=1). Everything is rolled back.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

test('product taxes travel from settings to quote, order, email and admin check', { skip: process.env.RUN_SHOPPING_DB_TEST !== '1' }, async () => {
    const dbPath = require.resolve('../src/config/db');
    const pool = require(dbPath);
    const connection = await pool.connect();
    await connection.query('BEGIN');
    require.cache[dbPath].exports = { query: (...args) => connection.query(...args), connect: async () => ({ query: (...args) => connection.query(...args), release() {} }) };
    const authPath = require.resolve('../src/middleware/requireAdmin');
    require.cache[authPath] = { id: authPath, filename: authPath, loaded: true, exports: { requireAdmin: (req, res, next) => next() } };
    let server;
    try {
        const express = require('express');
        const app = express();
        app.use(express.json());
        app.use('/settings', require('../src/routes/settingsRoutes'));
        app.use('/', require('../src/routes/userRoutes'));
        server = app.listen(0, '127.0.0.1');
        await new Promise((resolve) => server.once('listening', resolve));
        const call = async (path, method = 'GET', body) => {
            const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
            return { status: response.status, ...await response.json() };
        };

        const settings = { defaultRate: 0, stateRates: [{ state: 'OH', rate: 8 }], taxOnShipping: true, pricesIncludeTax: false, exciseTaxable: true, confirmedBy: 'Test',
            productRates: { hookahTobacco: { salesTax: null, excise: { basis: 'wholesale', rate: 17 } }, general: { salesTax: 0, excise: { basis: 'none' } } } };
        assert.equal((await call('/settings/sales-tax-settings', 'PUT', { data: { ...settings, confirmedBy: '' } })).status, 400);
        assert.equal((await call('/settings/sales-tax-settings', 'PUT', { data: settings })).status, 200);
        assert.deepEqual((await call('/settings/sales-tax-settings')).settings.productRates, settings.productRates);

        const [shisha, perfume] = [randomUUID(), randomUUID()];
        const product = (id, patch) => ({ id, title: `Tax test ${id}`, handle: id, selling_price: 20, quantity: 9, available: true, status: 'active', tags: [], images: [], ...patch });
        assert.equal((await call('/product/add/new-product', 'POST', product(shisha, { tax_type: 'hookahTobacco' }))).status, 201);
        assert.equal((await call('/product/add/new-product', 'POST', product(perfume, {}))).status, 201);
        assert.equal((await call(`/product/update/${perfume}`, 'PUT', product(perfume, { tax_type: 'nonsense' }))).status, 400);
        assert.equal((await call('/product/tax-type', 'PUT', { ids: [perfume], taxType: 'general' })).status, 200);

        const cartId = randomUUID();
        await connection.query("INSERT INTO carts(id, status) VALUES($1, 'active')", [cartId]);
        for (const [id, quantity] of [[shisha, 2], [perfume, 1]]) {
            await connection.query('INSERT INTO cart_items(cart_id, product_id, variant_id, quantity) VALUES($1, $2, 0, $3)', [cartId, id, quantity]);
        }
        const { quoteCart, createOrder, toPublicOrder } = require('../src/services/orderService');
        const quote = () => quoteCart({ cartId, shippingState: 'OH', paymentMethod: 'cod', shippingFee: 0 });

        // Wholesale cost is missing: refuse, and tell the admin which product.
        await assert.rejects(quote(), { status: 409 });
        assert.ok((await call('/product/tax-check')).incomplete.some((row) => row.id === shisha));
        assert.equal((await call(`/product/update/${shisha}`, 'PUT', product(shisha, { tax_type: 'hookahTobacco', wholesale_cost: '10' }))).status, 200);
        assert.ok(!(await call('/product/tax-check')).incomplete.some((row) => row.id === shisha));

        // 2 x $10 cost x 17% = $3.40 excise; 8% of $43.40 = $3.47; perfume untaxed.
        const { items, totals } = await quote();
        assert.deepEqual([totals.subtotal, totals.exciseAmount, totals.taxAmount, totals.total], [60, 3.4, 3.47, 66.87]);
        assert.ok(items.every((item) => !('wholesale_cost' in item)));

        const row = await createOrder(connection, { items, totals, customer: {}, paymentMethod: 'cod', status: 'confirmed' });
        const order = toPublicOrder(row);
        assert.deepEqual([order.excise_amount, order.tax_amount, order.total_amount, order.tax_label], [3.4, 3.47, 66.87, 'Sales tax']);
        assert.equal(order.tax_details.excise[0].type, 'hookahTobacco');
        const { buildOrderConfirmationEmail } = require('../src/emails/orderConfirmation');
        assert.match(JSON.stringify(buildOrderConfirmationEmail(row, 'https://example.test')), /Tobacco and vape tax/);

        // The public catalog never reveals cost.
        const listed = (await call('/product/get/data')).body.find((item) => item.id === shisha);
        assert.ok(listed && !('wholesale_cost' in listed));
        assert.ok(!('wholesale_cost' in (await call('/product/get/order-details', 'POST', { id: shisha })).body[0]));
    } finally {
        server?.close();
        await connection.query('ROLLBACK');
        connection.release();
        await pool.end?.();
    }
});
