// Writes checkout contact/shipping details onto a cart row, without ever
// erasing a value already captured. Called from two places — the draft-save
// endpoint (cartRoutes.js, as the customer types) and payment create-order
// (payments.js, the moment they reach the Razorpay step) — so both paths to
// an abandoned checkout end up on the same cart record.

async function saveCartContactFields(db, cartId, fields = {}) {
    const { email, phone, fullName, acceptsMarketing, shippingAddress } = fields;

    await db.query(
        `UPDATE carts
         SET email = COALESCE($2, email),
             phone = COALESCE($3, phone),
             full_name = COALESCE($4, full_name),
             accepts_marketing = COALESCE($5, accepts_marketing),
             shipping_address = COALESCE($6, shipping_address),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [
            cartId,
            email ?? null,
            phone ?? null,
            fullName ?? null,
            acceptsMarketing ?? null,
            shippingAddress ? JSON.stringify(shippingAddress) : null,
        ]
    );
}

module.exports = { saveCartContactFields };
