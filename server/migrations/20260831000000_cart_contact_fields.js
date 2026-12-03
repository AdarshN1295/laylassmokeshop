// Abandoned-cart leads: a cart previously carried only line items, with no
// way to tell who it belonged to. These columns let checkout write contact
// details onto the cart itself — as the customer types, and again when they
// reach the Razorpay payment step — so any cart abandoned before a
// successful order still carries a name/email/phone the admin can follow up
// on. All nullable: a cart with none of these is just today's anonymous cart.

exports.config = { transaction: false };

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

exports.up = async function up(knex) {
    const hasEmail = await knex.schema.hasColumn("carts", "email");
    const hasPhone = await knex.schema.hasColumn("carts", "phone");
    const hasFullName = await knex.schema.hasColumn("carts", "full_name");
    const hasAcceptsMarketing = await knex.schema.hasColumn("carts", "accepts_marketing");
    const hasShippingAddress = await knex.schema.hasColumn("carts", "shipping_address");

    if (isPostgresql(knex)) {
        if (!hasEmail) await knex.raw("ALTER TABLE carts ADD COLUMN email TEXT");
        if (!hasPhone) await knex.raw("ALTER TABLE carts ADD COLUMN phone TEXT");
        if (!hasFullName) await knex.raw("ALTER TABLE carts ADD COLUMN full_name TEXT");
        if (!hasAcceptsMarketing) await knex.raw("ALTER TABLE carts ADD COLUMN accepts_marketing BOOLEAN");
        if (!hasShippingAddress) await knex.raw("ALTER TABLE carts ADD COLUMN shipping_address JSONB");
        return;
    }

    if (!hasEmail) await knex.raw("ALTER TABLE carts ADD COLUMN email TEXT");
    if (!hasPhone) await knex.raw("ALTER TABLE carts ADD COLUMN phone TEXT");
    if (!hasFullName) await knex.raw("ALTER TABLE carts ADD COLUMN full_name TEXT");
    if (!hasAcceptsMarketing) await knex.raw("ALTER TABLE carts ADD COLUMN accepts_marketing BOOLEAN");
    if (!hasShippingAddress) await knex.raw("ALTER TABLE carts ADD COLUMN shipping_address JSON");
};

exports.down = async function down(knex) {
    for (const column of ["email", "phone", "full_name", "accepts_marketing", "shipping_address"]) {
        if (await knex.schema.hasColumn("carts", column)) {
            await knex.raw(`ALTER TABLE carts DROP COLUMN ${column}`);
        }
    }
};
