// Admin-managed discount codes. Replaces the hardcoded COUPONS object that
// used to live in services/pricing.js — every discount an admin creates
// through the "Discounts" tab is a row here instead of a line of code.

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

function jsonColumn(table, knex, column) {
    return isPostgresql(knex) ? table.jsonb(column) : table.json(column);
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
    await ensureTable(knex, "discounts", (table) => {
        uuidColumn(table, knex, "id").primary();
        table.string("title", 120).notNullable();
        table.string("code", 40).notNullable();
        // "percent" or "flat"
        table.string("type", 10).notNullable();
        table.decimal("value", 12, 2).notNullable();
        table.decimal("min_subtotal", 12, 2).nullable();
        table.decimal("max_subtotal", 12, 2).nullable();
        table.timestamp("starts_at").nullable();
        table.timestamp("ends_at").nullable();
        // null = unlimited
        table.integer("usage_limit").nullable();
        table.boolean("one_per_customer").notNullable().defaultTo(false);
        // array of product id strings; null/empty = applies to the whole cart
        jsonColumn(table, knex, "product_ids").nullable();
        table.boolean("is_active").notNullable().defaultTo(true);
        table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
        table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    });

    await knex.schema.alterTable("discounts", (table) => {
        table.unique("code", "discounts_code_unique");
    });
};

exports.down = async function down(knex) {
    await knex.schema.dropTableIfExists("discounts");
};
