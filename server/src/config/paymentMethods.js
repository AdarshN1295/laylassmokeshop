// COD is available without an online provider. Online routes require explicit opt-in.
function paymentMethods() {
    return {
        codEnabled: process.env.COD_ENABLED !== "false",
        onlineEnabled: process.env.ONLINE_PAYMENTS_ENABLED === "true",
    };
}
module.exports = { paymentMethods };
