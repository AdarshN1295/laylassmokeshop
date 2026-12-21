
const assert = require('node:assert/strict');
const { test } = require('node:test');
const XLSX = require('xlsx');
const { createProductTemplateBuffer, importProductsFromWorkbook } = require('../src/services/productExcelImport');

function csv(rows) {
    return Buffer.from(XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(rows)));
}

test('CSV template has one example row and no manual product ID', () => {
    const workbook = XLSX.read(createProductTemplateBuffer('csv'), { type: 'buffer', raw: true });
    const [headers, example, ...rest] = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1 });
    assert.ok(!headers.includes('id'));
    assert.equal(example[headers.indexOf('status')], 'draft');
    assert.ok(example[headers.indexOf('how_to_use')]);
    assert.ok(example[headers.indexOf('benefits')]);
    assert.equal(rest.length, 0);
});

test('four CSV rows with repeated handles and IDs produce four products', async () => {
    const products = [];
    const client = {
        async query(sql, values) {
            if (sql.startsWith('SELECT * FROM products WHERE id')) {
                return { rows: products.filter((item) => item.id === values[0]) };
            }
            if (sql.startsWith('SELECT * FROM products WHERE handle')) {
                return { rows: products.filter((item) => item.handle === values[0]) };
            }
            if (sql.trimStart().startsWith('INSERT INTO products')) {
                products.push({ id: values[0], title: values[1], handle: values[4] });
                return { rows: [] };
            }
            assert.ok(['BEGIN', 'COMMIT'].includes(sql), sql);
            return { rows: [] };
        },
        release() {},
    };
    const labels = ['First', 'Second', 'Third', 'Fourth'];
    const file = csv([
        ['id', 'title', 'handle', 'selling_price'],
        ...labels.map((label, index) => [index < 3 ? '11111111111' : '', label, 'shared', 19.99]),
    ]);
    const result = await importProductsFromWorkbook({ connect: async () => client }, file);
    assert.deepEqual(result, { success: true, totalRows: 4, created: 4, updated: 0, statuses: { active: 4 }, errors: [] });
    assert.deepEqual(products.map((item) => item.title), labels);
    assert.deepEqual(products.map((item) => item.handle), ['shared', 'shared-2', 'shared-3', 'shared-4']);
    assert.equal(new Set(products.map((item) => item.id)).size, 4);
    assert.ok(products.every((item) => /^\d{11}$/.test(item.id) && item.id !== '11111111111'));
});
