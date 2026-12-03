// Only change future defaults; historical order amounts/currencies remain intact.
exports.up = async function(knex) {
    if (["pg", "postgres", "postgresql"].includes(knex.client.config.client)) {
        await knex.raw("ALTER TABLE orders ALTER COLUMN currency SET DEFAULT 'USD'");
    } else {
        await knex.raw("ALTER TABLE orders ALTER COLUMN currency SET DEFAULT 'USD'");
    }
};
exports.down = async function(knex) {
    await knex.raw("ALTER TABLE orders ALTER COLUMN currency SET DEFAULT 'INR'");
};
