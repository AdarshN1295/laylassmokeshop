const assert = require('node:assert/strict');
const { test } = require('node:test');
const express = require('express');

// Stubs only: this test must never reach a real products table.
const queries = [];
function stub(path, exports) {
    const id = require.resolve(path);
    require.cache[id] = { id, filename: id, loaded: true, exports };
}
stub('../src/config/db', { query: async (sql, params) => { queries.push(params ? [sql, params] : sql); return { rows: [], rowCount: 3 }; } });
stub('../src/middleware/requireAdmin', {
    requireAdmin(req, res, next) {
        if (!req.headers.authorization) return res.status(401).json({ success: false });
        req.admin = { id: 'test-admin' };
        next();
    },
});

test('delete all requires an admin and typed confirmation before touching products', async (t) => {
    const app = express();
    app.use(express.json());
    // Same mount order as server.js, so a route shadowing this one is caught.
    app.use('/api/product', require('../src/routes/productRoutes'));
    app.use('/api', require('../src/routes/userRoutes'));
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    t.after(() => server.close());

    const call = (body, admin = true, action = 'delete-all') => fetch(`http://127.0.0.1:${server.address().port}/api/product/${action}`, {
        method: 'DELETE',
        headers: { ...(admin ? { Authorization: 'Bearer test' } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });

    assert.equal((await call({ confirm: 'DELETE' }, false)).status, 401);
    assert.equal((await call()).status, 400);
    assert.equal((await call({ confirm: 'delete' })).status, 400);
    assert.deepEqual(queries, []);

    const response = await call({ confirm: 'DELETE' });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).deleted, 3);
    assert.deepEqual(queries, ['DELETE FROM products']);

    // Delete selected: only the ticked ids, and never an unfiltered delete.
    queries.length = 0;
    assert.equal((await call({ ids: ['a'] }, false, 'delete-selected')).status, 401);
    for (const body of [undefined, {}, { ids: [] }, { ids: 'a' }, { ids: [null] }]) {
        assert.equal((await call(body, true, 'delete-selected')).status, 400);
    }
    assert.deepEqual(queries, []);
    assert.equal((await call({ ids: ['a', 'b', 'a'] }, true, 'delete-selected')).status, 200);
    assert.deepEqual(queries, [['DELETE FROM products WHERE id IN ($1, $2)', ['a', 'b']]]);
});
