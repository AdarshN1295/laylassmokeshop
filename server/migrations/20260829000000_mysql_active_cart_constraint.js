// MySQL/MariaDB do not support PostgreSQL-style partial unique indexes. A
// nullable helper column gives us the same rule: it contains customer_id only
// while the cart is active, and is cleared once the cart is converted.

exports.config = { transaction: false };

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

async function mysqlIndexExists(knex, indexName) {
    const [rows] = await knex.raw(
        `SELECT 1
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'carts'
           AND INDEX_NAME = ?
         LIMIT 1`,
        [indexName]
    );
    return rows.length > 0;
}

async function mysqlColumnExists(knex, columnName) {
    const [rows] = await knex.raw(
        `SELECT 1
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'carts'
           AND COLUMN_NAME = ?
         LIMIT 1`,
        [columnName]
    );
    return rows.length > 0;
}

exports.up = async function up(knex) {
    if (isPostgresql(knex)) {
        await knex.raw("ALTER TABLE carts ADD COLUMN IF NOT EXISTS active_customer_id UUID");
        await knex.raw("UPDATE carts SET active_customer_id = customer_id WHERE status = 'active'");
        await knex.raw("DROP INDEX IF EXISTS carts_customer_active_key");
        await knex.raw(
            "CREATE UNIQUE INDEX carts_customer_active_key ON carts (active_customer_id) WHERE active_customer_id IS NOT NULL"
        );
        await knex.raw("CREATE INDEX IF NOT EXISTS carts_customer_status_idx ON carts (customer_id, status)");
        return;
    }

    // The old index makes (customer_id, status) unique, which incorrectly
    // allows only one converted cart per customer and breaks order checkout.
    if (await mysqlIndexExists(knex, "carts_customer_active_key")) {
        await knex.raw("DROP INDEX carts_customer_active_key ON carts");
    }

    if (!(await mysqlColumnExists(knex, "active_customer_id"))) {
        await knex.raw("ALTER TABLE carts ADD COLUMN active_customer_id CHAR(36) NULL");
    }

    // Existing rows have a valid customer_id/status pair. The legacy unique
    // index guarantees at most one active cart per customer before this runs.
    await knex.raw("UPDATE carts SET active_customer_id = customer_id WHERE status = 'active'");

    if (!(await mysqlIndexExists(knex, "carts_customer_active_key"))) {
        await knex.raw("CREATE UNIQUE INDEX carts_customer_active_key ON carts (active_customer_id)");
    }

    if (!(await mysqlIndexExists(knex, "carts_customer_status_idx"))) {
        await knex.raw("CREATE INDEX carts_customer_status_idx ON carts (customer_id, status)");
    }
};

exports.down = async function down(knex) {
    if (isPostgresql(knex)) {
        await knex.raw("DROP INDEX IF EXISTS carts_customer_active_key");
        await knex.raw("DROP INDEX IF EXISTS carts_customer_status_idx");
        await knex.raw("ALTER TABLE carts DROP COLUMN IF EXISTS active_customer_id");
        return;
    }

    if (await mysqlIndexExists(knex, "carts_customer_active_key")) {
        await knex.raw("DROP INDEX carts_customer_active_key ON carts");
    }
    if (await mysqlIndexExists(knex, "carts_customer_status_idx")) {
        await knex.raw("DROP INDEX carts_customer_status_idx ON carts");
    }
    if (await mysqlColumnExists(knex, "active_customer_id")) {
        await knex.raw("ALTER TABLE carts DROP COLUMN active_customer_id");
    }
};
