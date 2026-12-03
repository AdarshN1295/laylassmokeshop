exports.config = { transaction: false };

async function ensureColumn(knex, columnName, addColumn) {
    const exists = await knex.schema.hasColumn("products", columnName);
    if (exists) return;

    await knex.schema.alterTable("products", (table) => {
        addColumn(table);
    });
}

exports.up = async function up(knex) {
    await ensureColumn(knex, "why_this_duo", (table) => table.string("why_this_duo", 500).nullable());
    await ensureColumn(knex, "benefits", (table) => table.json("benefits").nullable());
    await ensureColumn(knex, "how_to_use", (table) => table.json("how_to_use").nullable());
    await ensureColumn(knex, "key_ingredients", (table) => table.json("key_ingredients").nullable());
    await ensureColumn(knex, "shelf_life", (table) => table.json("shelf_life").nullable());
    await ensureColumn(knex, "faqs", (table) => table.json("faqs").nullable());
};

exports.down = async function down(knex) {
    for (const columnName of ["faqs", "shelf_life", "key_ingredients", "how_to_use", "benefits", "why_this_duo"]) {
        if (await knex.schema.hasColumn("products", columnName)) {
            await knex.schema.alterTable("products", (table) => table.dropColumn(columnName));
        }
    }
};
