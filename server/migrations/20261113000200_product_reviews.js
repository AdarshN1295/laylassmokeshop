exports.up = async knex => {
    await knex.schema.alterTable('reviews', table => {
        table.string('product_id', 255).nullable();
        table.foreign('product_id').references('products.id').onDelete('CASCADE');
        table.index(['product_id', 'status']);
    });
};
exports.down = async knex => {
    await knex.schema.alterTable('reviews', table => {
        table.dropForeign('product_id');
        table.dropIndex(['product_id', 'status']);
        table.dropColumn('product_id');
    });
};
