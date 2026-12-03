exports.up = async function (knex) {
    for (const [name, length] of [["image_text", 120], ["product_flag", 40]]) {
        if (!await knex.schema.hasColumn("products", name)) {
            await knex.schema.alterTable("products", table => table.string(name, length).nullable());
        }
    }
};
exports.down = async function (knex) {
    for (const name of ["image_text", "product_flag"]) {
        if (await knex.schema.hasColumn("products", name)) {
            await knex.schema.alterTable("products", table => table.dropColumn(name));
        }
    }
};
