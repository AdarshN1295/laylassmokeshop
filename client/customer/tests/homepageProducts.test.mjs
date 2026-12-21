import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../../shared/homepageProducts.js', import.meta.url), 'utf8');
const { selectGridProducts, gridPerRow, gridMaxProducts } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const schema = JSON.parse(await readFile(new URL('../../shared/websiteContentSchema.json', import.meta.url), 'utf8'));
const defaults = schema.pages.homepage.lists.find(list => list.key === 'gridProducts').default;
const products = Array.from({ length: 12 }, (_, i) => ({ id: `p${i + 1}`, tags: [i % 2 ? 'Vapes' : 'Hookah'] }));
const ids = config => selectGridProducts(products, { ...defaults, ...config }).map(product => product.id);

test('default grid is 4 per row with the 8 newest products, a 4 x 2 grid', () => {
 assert.equal(gridPerRow(defaults), 4);
 assert.deepEqual(ids({}), ['p1','p2','p3','p4','p5','p6','p7','p8']);
});
test('picks come first in order, then the newest fill up to the maximum, without duplicates or missing products', () => {
 assert.deepEqual(ids({ productIds: ['p9','gone','p2'], maxProducts: 4 }), ['p9','p2','p1','p3']);
 assert.deepEqual(ids({ productIds: ['p9','p2'], rangeEnabled: false }), ['p9','p2']);
 assert.deepEqual(ids({ productIds: ['p9','p2','p3'], maxProducts: 2 }), ['p9','p2']);
});
test('maximum can be any size and the fill can follow one category', () => {
 assert.equal(ids({ perRow: 3, maxProducts: 6 }).length, 6);
 assert.equal(ids({ maxProducts: 50 }).length, 12);
 assert.deepEqual(ids({ rangeCategory: 'Vapes', maxProducts: 3 }), ['p2','p4','p6']);
});
test('settings saved before these options existed, or out of range, fall back safely', () => {
 assert.equal(gridPerRow({}), 4); assert.equal(gridMaxProducts({ rangeFrom: 1, rangeTo: 20 }), 8);
 assert.equal(gridPerRow({ perRow: 9 }), 6); assert.equal(gridPerRow({ perRow: 1 }), 2); assert.equal(gridMaxProducts({ maxProducts: 500 }), 100);
});
