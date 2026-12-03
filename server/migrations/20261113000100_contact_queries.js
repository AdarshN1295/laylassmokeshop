exports.up = async function (knex) {
    if (await knex.schema.hasTable("contact_queries")) return;
    await knex.schema.createTable("contact_queries", table => {
        table.string("id", 36).primary();
        table.string("name", 120).notNullable();
        table.string("email", 254).notNullable();
        table.string("subject", 160).notNullable();
        table.text("message").notNullable();
        table.boolean("consent").notNullable().defaultTo(true);
        table.string("email_status", 16).notNullable().defaultTo("pending");
        table.timestamp("email_attempted_at").nullable();
        table.timestamp("notified_at").nullable();
        table.timestamp("viewed_at").nullable();
        table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
        table.index("created_at", "contact_queries_created_idx");
    });
};
exports.down = async function (knex) { await knex.schema.dropTableIfExists("contact_queries"); };
