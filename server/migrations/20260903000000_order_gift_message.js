// Checkout's "Are you gifting someone?" toggle: when a customer says yes, the
// personalised note they type gets stored on the order so it shows up in the
// admin order detail popup. Nullable — most orders are never a gift.

exports.config = { transaction: false };

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

exports.up = async function up(knex) {
    const hasGiftMessage = await knex.schema.hasColumn("orders", "gift_message");
    if (hasGiftMessage) return;

    if (isPostgresql(knex)) {
        await knex.raw("ALTER TABLE orders ADD COLUMN gift_message TEXT");
        return;
    }

    await knex.raw("ALTER TABLE orders ADD COLUMN gift_message TEXT");
};

exports.down = async function down(knex) {
    if (await knex.schema.hasColumn("orders", "gift_message")) {
        await knex.raw("ALTER TABLE orders DROP COLUMN gift_message");
    }
};
