exports.up = async function(knex) {
    const pg = ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
    if (pg) {
        await knex.raw("ALTER TABLE customer_addresses ALTER COLUMN pincode TYPE VARCHAR(10)");
        await knex.raw("ALTER TABLE customer_addresses ALTER COLUMN country SET DEFAULT 'US'");
    } else {
        await knex.schema.alterTable("customer_addresses", table => {
            table.string("pincode", 10).notNullable().alter();
            table.string("country", 60).notNullable().defaultTo("US").alter();
        });
    }
};
exports.down = async function() {
    // Keep the wider ZIP field to avoid truncating stored ZIP+4 addresses.
};
