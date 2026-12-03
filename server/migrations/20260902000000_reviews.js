// Customer-submitted testimonials. A submission starts "pending" and only
// ever shows on the storefront once an admin approves it via the
// "Testimonials" admin tab — see reviewService.js / reviewRoutes.js.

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
    await ensureTable(knex, "reviews", (table) => {
        uuidColumn(table, knex, "id").primary();
        table.string("reviewer_name", 120).notNullable();
        table.string("title", 150).notNullable();
        table.text("message").notNullable();
        table.integer("rating").notNullable();
        // "pending" | "approved" | "rejected"
        table.string("status", 20).notNullable().defaultTo("pending");
        table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
        table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    });

    await knex.schema.alterTable("reviews", (table) => {
        table.index("status", "reviews_status_idx");
    });
};

exports.down = async function down(knex) {
    await knex.schema.dropTableIfExists("reviews");
};
