exports.up=async knex=>knex.schema.alterTable('customers',t=>t.integer('age_verified_minimum').nullable());
exports.down=async knex=>knex.schema.alterTable('customers',t=>t.dropColumn('age_verified_minimum'));
