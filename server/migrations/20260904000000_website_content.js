// Website Content (admin "Website" tab) — one row per page section
// ("homepage", "about", ...), same shape as store_settings: a JSONB blob
// the admin panel owns the shape of, so a new field on a content form needs
// no migration here. Admin-only for now (see websiteContentRoutes.js) — the
// storefront doesn't read this table yet.

exports.config = { transaction: false };

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

exports.up = async function up(knex) {
    const exists = await knex.schema.hasTable("website_content");
    if (exists) return;

    if (isPostgresql(knex)) {
        await knex.raw(`
            CREATE TABLE IF NOT EXISTS website_content (
                section VARCHAR(64) PRIMARY KEY,
                data JSONB NOT NULL DEFAULT '{}'::jsonb,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);
        return;
    }

    await knex.schema.createTable("website_content", (table) => {
        table.charset("utf8mb4");
        table.collate("utf8mb4_unicode_ci");
        table.string("section", 64).primary();
        table.specificType("data", "json").notNullable().defaultTo(knex.raw("(JSON_OBJECT())"));
        table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    });
};

exports.down = async function down(knex) {
    await knex.schema.dropTableIfExists("website_content");
};
