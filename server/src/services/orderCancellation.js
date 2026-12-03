const { HttpError, toPublicOrder } = require('./orderService');
const mailer = require('./mailer');

function cancellationBlock(order) {
    if (order.status !== 'confirmed') return 'Only confirmed orders can be cancelled.';
    if (order.payment_method !== 'cod' || order.payment_status !== 'pending' || order.paid_at) return 'This payment requires a refund review. Please contact the store.';
    if (order.fulfilment_error) return 'Shipping needs store review before this order can be cancelled.';
    if ((order.fulfilment_status || 'unfulfilled') !== 'unfulfilled' || order.shiprocket_order_id || order.shiprocket_shipment_id || order.shipped_at || order.awb_code) return 'Shipping has already started. Please contact the store.';
    return '';
}

// Caller owns the transaction. The order lock also serializes shipping and cash collection.
async function cancelOrder(db, { id, actor, actorId, reason }) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new HttpError(400, 'Invalid order reference.');
    if (typeof reason !== 'string' || reason.trim().length < 3 || reason.trim().length > 500) throw new HttpError(400, 'Enter a cancellation reason between 3 and 500 characters.');
    if (!['customer', 'admin'].includes(actor) || !actorId) throw new HttpError(403, 'Unauthorized cancellation.');
    const row = (await db.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id])).rows[0];
    if (!row || (actor === 'customer' && row.customer_id !== actorId)) throw new HttpError(404, 'Order not found.');
    if (row.status === 'cancelled') return { order: row, alreadyCancelled: true };
    const blocked = cancellationBlock(row);
    if (blocked) throw new HttpError(409, blocked);
    const items = typeof row.items === 'string' ? JSON.parse(row.items) : row.items;
    for (const item of [...items].sort((a,b) => String(a.product_id).localeCompare(String(b.product_id)) || (a.variant_id || 0) - (b.variant_id || 0))) {
        if (!Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0) throw new Error('Invalid order quantity');
        if (item.variant_id) await db.query('UPDATE product_variants SET quantity = CASE WHEN quantity IS NULL THEN NULL ELSE quantity + $2 END WHERE id = $1 AND product_id = $3', [item.variant_id, item.quantity, item.product_id]);
        await db.query('UPDATE products SET quantity = CASE WHEN quantity IS NULL THEN NULL ELSE quantity + $2 END, updated_at = CURRENT_TIMESTAMP WHERE id = $1', [item.product_id, item.quantity]);
    }
    await db.query(`UPDATE orders SET status = 'cancelled', payment_status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP,
        cancelled_by = $2, cancellation_actor_id = $3, cancellation_reason = $4, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [id, actor, actorId, reason.trim()]);
    if (row.customer_id) await db.query(`UPDATE customers SET orders_count = GREATEST(orders_count - 1, 0),
        total_spent = GREATEST(total_spent - $2, 0), updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [row.customer_id, row.total_amount]);
    return { order: (await db.query('SELECT * FROM orders WHERE id = $1', [id])).rows[0], alreadyCancelled: false };
}

async function notifyCancellation(order) {
    const publicOrder = toPublicOrder(order);
    const text = `Order ${order.order_number} has been cancelled.\nReason: ${order.cancellation_reason}\nNo COD payment is due for this order.`;
    const recipients = [...new Set([publicOrder.customer?.email, process.env.ADMIN_ORDER_EMAIL].filter(Boolean))];
    await Promise.allSettled(recipients.map(to => mailer.sendMail({ to, subject: `Order ${order.order_number} cancelled`, text })));
}

module.exports = { cancellationBlock, cancelOrder, notifyCancellation };
