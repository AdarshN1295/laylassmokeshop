// A cart line has only ever been keyed by (cart_id, product_id) — picking a
// variant on the product page had nowhere to go, so it was silently dropped:
// the cart always priced and displayed the base product, never the chosen
// variant. This adds a `variant_id` column and widens the primary key to
// (cart_id, product_id, variant_id) so two variants of the same product can
// sit in the cart as separate lines.
//
// `variant_id` uses 0 (not NULL) to mean "no variant chosen" — NULL can't
// safely be part of a composite primary key, and product_variants.id is a
// BIGSERIAL/bigIncrements that starts at 1, so 0 never collides with a real
// variant. No FK to product_variants for the same reason cart_items.product_id
// already has none — that 0 sentinel would violate it, and cart_items has
// always treated its product reference as informational rather than enforced.
exports.config = { transaction: false };

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

function hasExpectedPrimaryKey(columns, expectedColumns) {
    return columns.length === expectedColumns.length
        && columns.every((column, index) => column === expectedColumns[index]);
}

async function primaryKeyColumns(knex) {
    if (isPostgresql(knex)) {
        const { rows } = await knex.raw(
            `SELECT attribute.attname AS column_name
             FROM pg_index index_definition
             JOIN pg_class table_definition ON table_definition.oid = index_definition.indrelid
             JOIN pg_attribute attribute
               ON attribute.attrelid = table_definition.oid
              AND attribute.attnum = ANY(index_definition.indkey)
             WHERE table_definition.relname = 'cart_items'
               AND index_definition.indisprimary
             ORDER BY array_position(index_definition.indkey, attribute.attnum)`
        );
        return rows.map((row) => row.column_name);
    }

    const [rows] = await knex.raw(
        `SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'cart_items'
           AND INDEX_NAME = 'PRIMARY'
         ORDER BY SEQ_IN_INDEX`
    );
    return rows.map((row) => row.COLUMN_NAME);
}

async function primaryKeyConstraintName(knex) {
    const { rows } = await knex.raw(
        `SELECT constraint_name
         FROM information_schema.table_constraints
         WHERE table_name = 'cart_items'
           AND constraint_type = 'PRIMARY KEY'
         LIMIT 1`
    );
    return rows[0]?.constraint_name || null;
}

async function mysqlIndexExists(knex, indexName) {
    const [rows] = await knex.raw(
        `SELECT 1
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'cart_items'
           AND INDEX_NAME = ?
         LIMIT 1`,
        [indexName]
    );
    return rows.length > 0;
}

async function ensureMysqlCartForeignKeyIndex(knex) {
    // The old primary key starts with cart_id and is the index MariaDB uses
    // for cart_items_cart_fk. Add this index before replacing that primary
    // key, otherwise ALTER TABLE ... DROP PRIMARY KEY is rejected.
    if (await mysqlIndexExists(knex, "cart_items_cart_id_idx")) return;
    await knex.raw(`CREATE INDEX cart_items_cart_id_idx ON cart_items (cart_id)`);
}

async function replacePrimaryKey(knex, expectedColumns) {
    const currentColumns = await primaryKeyColumns(knex);
    if (hasExpectedPrimaryKey(currentColumns, expectedColumns)) return;

    if (isPostgresql(knex)) {
        const constraintName = await primaryKeyConstraintName(knex);
        if (constraintName) {
            const escapedName = String(constraintName).replace(/"/g, '""');
            await knex.raw(`ALTER TABLE cart_items DROP CONSTRAINT "${escapedName}"`);
        }
    } else {
        await ensureMysqlCartForeignKeyIndex(knex);
        if (currentColumns.length > 0) {
            await knex.raw(`ALTER TABLE cart_items DROP PRIMARY KEY`);
        }
    }

    await knex.raw(`ALTER TABLE cart_items ADD PRIMARY KEY (${expectedColumns.join(", ")})`);
}

exports.up = async function up(knex) {
    const hasColumn = await knex.schema.hasColumn("cart_items", "variant_id");
    if (!hasColumn) {
        if (isPostgresql(knex)) {
            await knex.raw(`ALTER TABLE cart_items ADD COLUMN variant_id BIGINT NOT NULL DEFAULT 0`);
        } else {
            await knex.raw(`ALTER TABLE cart_items ADD COLUMN variant_id BIGINT UNSIGNED NOT NULL DEFAULT 0`);
        }
    }

    // A previous run can have added the column before failing while replacing
    // the primary key. Always check the key itself so a rerun repairs that
    // partial state instead of marking this migration complete too early.
    await replacePrimaryKey(knex, ["cart_id", "product_id", "variant_id"]);

    const hasIndex = isPostgresql(knex)
        ? (await knex.raw(
            `SELECT 1 FROM pg_indexes WHERE tablename = 'cart_items' AND indexname = 'cart_items_variant_id_idx'`
          )).rows.length > 0
        : (await knex.raw(
            `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cart_items' AND INDEX_NAME = 'cart_items_variant_id_idx'`
          ))[0].length > 0;

    if (!hasIndex) {
        await knex.raw(`CREATE INDEX cart_items_variant_id_idx ON cart_items (variant_id)`);
    }
};

exports.down = async function down(knex) {
    const hasColumn = await knex.schema.hasColumn("cart_items", "variant_id");
    if (!hasColumn) return;

    await replacePrimaryKey(knex, ["cart_id", "product_id"]);
    await knex.raw(`ALTER TABLE cart_items DROP COLUMN variant_id`);
};
