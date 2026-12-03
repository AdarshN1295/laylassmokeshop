import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = (await readFile(new URL('../src/lib/codOrders.js', import.meta.url), 'utf8'))
  .replace('import { customerRequest } from "./customerAuth.js";', 'const customerRequest = undefined;');
const { placeCodOrder } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('COD submits delivery details, coupon, and quoted total; ignores a forged payment method', async () => {
  const payload = { cartId: 'cart', expectedTotal: 26.25, couponCode: 'TEST', shippingAddress: { city: 'Columbus' }, paymentMethod: 'card' };
  const result = await placeCodOrder(payload, async (path, options) => {
    assert.equal(path, '/orders/place-order');
    assert.deepEqual(options.body, { ...payload, paymentMethod: 'cod', delivery: 'home' });
    return { order: { order_number: 'COD-1' } };
  });
  assert.equal(result.order.order_number, 'COD-1');
});

test('lost order response recovers the committed order without another submission', async () => {
  const paths = [];
  const result = await placeCodOrder({ cartId: 'cart/1' }, async path => {
    paths.push(path);
    if (paths.length === 1) throw new Error('Connection lost');
    return { order: { order_number: 'COD-2' } };
  });
  assert.deepEqual(paths, ['/orders/place-order', '/orders/cart/cart%2F1']);
  assert.equal(result.order.order_number, 'COD-2');
});

test('stock/total errors stay actionable and do not trigger recovery', async () => {
  let calls = 0;
  const failure = Object.assign(new Error('Your total changed'), { status: 409 });
  await assert.rejects(placeCodOrder({ cartId: 'cart' }, async () => { calls++; throw failure; }), error => error === failure);
  assert.equal(calls, 1);
});

test('failed recovery preserves the submit error so the same cart can be retried', async () => {
  let calls = 0;
  const failure = Object.assign(new Error('Server unavailable'), { status: 503 });
  await assert.rejects(placeCodOrder({ cartId: 'cart' }, async () => {
    if (++calls === 1) throw failure;
    throw Object.assign(new Error('No confirmed order'), { status: 404 });
  }), error => error === failure);
  assert.equal(calls, 2);
});
