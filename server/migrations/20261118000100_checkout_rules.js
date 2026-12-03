exports.up=async knex=>{
 await knex.schema.alterTable('customers',t=>{t.timestamp('age_verified_at').nullable();t.string('age_verified_by',36).nullable();});
 await knex.schema.alterTable('orders',t=>{t.string('delivery_method',20).notNullable().defaultTo('home');t.json('fulfillment_details').nullable();});
};
exports.down=async knex=>{await knex.schema.alterTable('orders',t=>{t.dropColumn('delivery_method');t.dropColumn('fulfillment_details');});await knex.schema.alterTable('customers',t=>{t.dropColumn('age_verified_at');t.dropColumn('age_verified_by');});};
