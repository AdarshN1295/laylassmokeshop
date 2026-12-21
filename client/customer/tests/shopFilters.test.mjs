import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const load = async (path) => import(`data:text/javascript;base64,${Buffer.from(await readFile(new URL(path, import.meta.url), 'utf8')).toString('base64')}`);
const { paginationItems } = await load('../src/lib/pagination.js');
const { fixedListEntries } = await load('../../shared/fixedList.js');
const schema = JSON.parse(await readFile(new URL('../../shared/websiteContentSchema.json', import.meta.url), 'utf8'));
const show = (current, total) => paginationItems(current, total).map(item => typeof item === 'number' ? item : '…').join(' ');

test('shop pagination shows the first, the last and the pages around the current one', () => {
 assert.equal(show(1, 25), '1 2 3 4 5 … 25');
 assert.equal(show(13, 25), '1 … 12 13 14 … 25');
 assert.equal(show(25, 25), '1 … 21 22 23 24 25');
 assert.equal(show(4, 7), '1 2 3 4 5 6 7');
 assert.equal(show(1, 1), '1');
});
test('every page can be reached and nothing repeats', () => {
 for (let total = 1; total <= 40; total += 1) for (let current = 1; current <= total; current += 1) {
  const pages = paginationItems(current, total).filter(item => typeof item === 'number');
  assert.ok(pages.includes(1) && pages.includes(total) && pages.includes(current));
  assert.deepEqual(pages, [...pages].sort((a, b) => a - b)); assert.equal(new Set(pages).size, pages.length);
  assert.ok(paginationItems(current, total).length <= 9);
 }
});
test('saved filter order is kept, and unknown, repeated or missing filters are fixed', () => {
 const defaults = schema.pages.utilities.lists.find(list => list.key === 'filterOrder').default;
 assert.deepEqual(fixedListEntries(undefined, defaults), defaults);
 const saved = [{ id: 'rating', title: 'Stars', show: false }, { id: 'nope' }, { id: 'price', title: 'Cost', show: true }, { id: 'rating', title: 'x', show: true }];
 const result = fixedListEntries(saved, defaults);
 assert.deepEqual(result.slice(0, 2), [{ id: 'rating', title: 'Stars', show: false }, { id: 'price', title: 'Cost', show: true }]);
 assert.deepEqual(result.map(entry => entry.id).sort(), defaults.map(entry => entry.id).sort());
});
