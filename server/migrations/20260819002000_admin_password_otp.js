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

async function indexExists(knex, tableName, indexName) {
    if (isPostgresql(knex)) {
        const result = await knex.raw(
            `SELECT 1
             FROM pg_indexes
             WHERE schemaname = current_schema()
               AND tablename = ?
               AND indexname = ?
             LIMIT 1`,
            [tableName, indexName]
        );
        return result.rows.length > 0;
    }

    const [rows] = await knex.raw(
        `SELECT 1
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = ?
           AND INDEX_NAME = ?
         LIMIT 1`,
        [tableName, indexName]
    );
    return rows.length > 0;
}

async function ensureIndex(knex, tableName, indexName, createSql) {
    if (await indexExists(knex, tableName, indexName)) return;
    await knex.raw(createSql);
}

exports.up = async function up(knex) {
    await ensureTable(knex, "admin_password_otp_codes", (table) => {
        uuidColumn(table, knex, "id").primary();
        uuidColumn(table, knex, "admin_id").notNullable();
        table.string("email", 255).notNullable();
        table.string("code_hash", 128).notNullable();
        table.timestamp("expires_at").notNullable();
        table.integer("attempts").notNullable().defaultTo(0);
        table.timestamp("consumed_at").nullable();
        table.string("ip_address", 64).nullable();
        table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
        table.foreign("admin_id", "admin_password_otp_admin_fk").references("admin_users.id").onDelete("CASCADE");
    });

    await ensureIndex(
        knex,
        "admin_password_otp_codes",
        "admin_password_otp_admin_idx",
        "CREATE INDEX admin_password_otp_admin_idx ON admin_password_otp_codes (admin_id, created_at DESC)"
    );
    await ensureIndex(
        knex,
        "admin_password_otp_codes",
        "admin_password_otp_expires_idx",
        "CREATE INDEX admin_password_otp_expires_idx ON admin_password_otp_codes (expires_at)"
    );
};

exports.down = async function down() {
    // Keep issued password-change audit rows in production. If this table ever
    // has to be removed, do it with an explicit migration and backup.
};
