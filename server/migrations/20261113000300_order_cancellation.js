exports.up = async knex => {
    await knex.schema.alterTable('orders', table => {
        table.timestamp('cancelled_at').nullable();
        table.string('cancelled_by', 20).nullable();
        table.string('cancellation_actor_id', 36).nullable();
        table.text('cancellation_reason').nullable();
    });
};
exports.down = async knex => {
    await knex.schema.alterTable('orders', table => {
        for (const column of ['cancelled_at', 'cancelled_by', 'cancellation_actor_id', 'cancellation_reason']) table.dropColumn(column);
    });
};
