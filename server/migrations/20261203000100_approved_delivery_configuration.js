const approved = require('../src/config/approvedDelivery.json');
exports.up = async knex => {
 const row=await knex('store_settings').where({section:'checkout-rules'}).first();
 const saved=typeof row?.data==='string'?JSON.parse(row.data):row?.data||{};
 const data=JSON.stringify({...saved,...approved});
 if(row) await knex('store_settings').where({section:'checkout-rules'}).update({data,updated_at:knex.fn.now()});
 else await knex('store_settings').insert({section:'checkout-rules',data});
};
// Business configuration is retained on rollback to avoid silently changing live availability.
exports.down = async () => {};
