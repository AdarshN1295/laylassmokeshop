// Product tax types, plus the tobacco/vape (excise) tax charged on an order.
const COLUMNS = {
    products: {
        tax_type: (table) => table.string("tax_type", 40).nullable(),
        tax_units: (table) => table.decimal("tax_units", 10, 3).nullable(), // mL or grams in one item
        wholesale_cost: (table) => table.decimal("wholesale_cost", 12, 2).nullable(),
    },
    orders: {
        excise_amount: (table) => table.decimal("excise_amount", 12, 2).notNullable().defaultTo(0),
        tax_details: (table) => table.json("tax_details").nullable(),
    },
};

exports.up = async function (knex) {
    for (const [name, columns] of Object.entries(COLUMNS)) {
        for (const [column, add] of Object.entries(columns)) {
            if (!await knex.schema.hasColumn(name, column)) await knex.schema.alterTable(name, add);
        }
    }
};

exports.down = async function (knex) {
    for (const [name, columns] of Object.entries(COLUMNS)) {
        for (const column of Object.keys(columns)) {
            if (await knex.schema.hasColumn(name, column)) {
                await knex.schema.alterTable(name, (table) => table.dropColumn(column));
            }
        }
    }
};
