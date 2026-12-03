exports.up = async function (knex) {
  if (!(await knex.schema.hasColumn("products", "specifications"))) {
    await knex.schema.alterTable("products", table => table.text("specifications", "longtext").nullable());
  }
};
exports.down = async function (knex) {
  if (await knex.schema.hasColumn("products", "specifications")) {
    await knex.schema.alterTable("products", table => table.dropColumn("specifications"));
  }
};
