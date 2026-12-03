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
    await ensureTable(knex, "customer_addresses", (table) => {
        uuidColumn(table, knex, "id").primary();
        uuidColumn(table, knex, "customer_id").notNullable();
        table.string("label", 60).nullable();
        table.string("full_name", 120).notNullable();
        table.string("phone", 20).notNullable();
        table.string("address1", 200).notNullable();
        table.string("address2", 200).nullable();
        table.string("city", 80).notNullable();
        table.string("state", 80).notNullable();
        table.string("pincode", 6).notNullable();
        table.string("country", 60).notNullable().defaultTo("India");
        table.boolean("is_default").notNullable().defaultTo(false);
        table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
        table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
        table.foreign("customer_id", "customer_addresses_customer_fk")
            .references("customers.id")
            .onDelete("CASCADE");
    });

    await knex.schema.alterTable("customer_addresses", (table) => {
        table.index(["customer_id"], "customer_addresses_customer_idx");
    });
};

exports.down = async function down(knex) {
    await knex.schema.dropTableIfExists("customer_addresses");
};
