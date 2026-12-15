// Phase 2 restores shipping and online-provider integrations without deleting them.
function pickupOnly() { return process.env.COMMERCE_PHASE !== '2'; }
module.exports = { pickupOnly };
