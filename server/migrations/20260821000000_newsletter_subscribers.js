exports.config = { transaction: false };

const CHARSET = "utf8mb4";
const COLLATE = "utf8mb4_unicode_ci";

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

function useUtf8(table, knex) {
    if (isPostgresql(knex)) return;
    table.charset(CHARSET);
    table.collate(COLLATE);
}

function uuidColumn(table, knex, column) {
    return isPostgresql(knex) ? table.uuid(column) : table.specificType(column, "char(36)");
}

async function ensureTable(knex, tableName, createTable) {
    const exists = await knex.schema.hasTable(tableName);
    if (exists) return;

    await knex.schema.createTable(tableName, (table) => {
        useUtf8(table, knex);
        createTable(table);
    });
}

exports.up = async function up(knex) {
    await ensureTable(knex, "newsletter_subscribers", (table) => {
        uuidColumn(table, knex, "uuid").primary();
        // 11-digit random numeric id, minted the same way as products/blogs
        // (see get_unique_product_id in client/admin) — kept as a distinct
        // column from the uuid primary key because that's what's asked for.
        table.string("id", 20).notNullable();
        table.string("email", 255).notNullable();
        table.timestamp("subscribed_at").notNullable().defaultTo(knex.fn.now());
    });

    await knex.schema.alterTable("newsletter_subscribers", (table) => {
        table.unique("id", "newsletter_subscribers_id_unique");
        table.unique("email", "newsletter_subscribers_email_unique");
    });
};

exports.down = async function down(knex) {
    await knex.schema.dropTableIfExists("newsletter_subscribers");
};
