const {pickupOnly}=require('./commercePhase');
// COD is available without an online provider. Online routes require explicit opt-in.
function paymentMethods() {
    return {
        codEnabled: pickupOnly() || process.env.COD_ENABLED !== "false",
        onlineEnabled: !pickupOnly() && process.env.ONLINE_PAYMENTS_ENABLED === "true",
    };
}
module.exports = { paymentMethods };
