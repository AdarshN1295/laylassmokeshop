const {pickupOnly}=require('../config/commercePhase');
// Orders.
//
//   GET  /api/orders/quote?cartId=...   — priced cart summary for checkout
//   POST /api/orders/place-order        — creates an order (COD path; the
//                                         Razorpay path calls the same
//                                         createOrder service from
//                                         /api/payment/create-order)
//   GET  /api/orders/number/:orderNumber — order confirmation page
//   GET  /api/orders                     — admin listing
//   POST /api/orders/:id/ship            — admin: hand the order to Shiprocket

const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const { paymentMethods } = require("../config/paymentMethods");
const { requireCustomer } = require("../middleware/requireCustomer");
const { getGstSettings } = require("../services/pricing");
const { requireAdmin } = require("../middleware/requireAdmin");
const shiprocket = require("../services/shiprocket");
const {
    HttpError,
    quoteCart,
    upsertCustomer,
    recordCustomerPurchase,
    reserveStock,
    sendOrderConfirmationEmail,
    createOrder,
    closeCart,
    findOrderByNumber,
    toPublicOrder,
} = require("../services/orderService");
const { validateCustomer, validateShippingAddress, sanitizeGiftMessage } = require("../services/validation");

function sendError(res, error, fallbackMessage) {
    if (error instanceof HttpError) {
        return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: fallbackMessage });
}

const {readRules,evaluateRules}=require("../services/checkoutRules");
function publicDeliveryRules(rules) {
 return {homeEnabled:rules.homeEnabled,pickupEnabled:rules.pickupEnabled,localEnabled:rules.localEnabled,pickupAddress:rules.pickupAddress,pickupInstructions:rules.pickupInstructions,localInstructions:rules.localInstructions,localZips:rules.localZips,localState:rules.localState||null};
}
router.get('/fulfillment-options',async(req,res)=>{
 try{res.json({success:true,...publicDeliveryRules(await readRules(pool))});}catch(error){sendError(res,error,'Unable to load delivery options');}
});
router.get('/pickup-check',async(req,res)=>{
 try{const rules=await readRules(pool);res.json({success:true,available:rules.pickupEnabled,address:rules.pickupAddress,message:rules.pickupEnabled?rules.pickupInstructions:'Store pickup is unavailable.'});}catch(error){sendError(res,error,'Unable to check pickup');}
});
router.get("/checkout-config", requireCustomer, async (req, res) => {
    let taxReady = true;
    try { await getGstSettings(); } catch { taxReady = false; }
    const rules=await readRules(pool);
    res.json({ success: true, commercePhase: pickupOnly()?1:2, currency: "USD", pickupEnabled: rules.pickupEnabled, localEnabled:rules.localEnabled, homeEnabled:rules.homeEnabled, ageRequired:rules.ageRequired, minimumAge:rules.minimumAge, localZips:rules.localZips, localState:rules.localState||null, localInstructions:rules.localInstructions, pickupAddress:rules.pickupAddress, pickupInstructions:rules.pickupInstructions,
        paymentMethods: paymentMethods().codEnabled ? [{ id: "cod", label: pickupOnly()?"Cash at pickup":"Cash on delivery" }] : [],
        taxReady, message: !taxReady ? "Checkout is unavailable until the store configures sales tax." : !paymentMethods().codEnabled ? "Cash on delivery is currently unavailable." : pickupOnly()?"Pay cash at the store when collecting your order.":"Pay cash when your order is delivered." });
});

router.get("/quote", requireCustomer, async (req, res) => {
    try {
        const { cartId, state, couponCode } = req.query;
        if (!cartId || !state) throw new HttpError(400, "Select your delivery state to calculate totals");
        const owned = await pool.query("SELECT id FROM carts WHERE id = $1 AND customer_id = $2 AND status = 'active'", [cartId, req.customer.id]);
        if (!owned.rows.length) throw new HttpError(404, "Your active cart was not found");
        if (!paymentMethods().codEnabled) throw new HttpError(503, "Cash on delivery is currently unavailable");
        const eligibility=await evaluateRules(pool,{customerId:req.customer.id,delivery:req.query.delivery||'home',state,zipCode:req.query.zipCode});
        const { items, totals, coupon } = await quoteCart({ cartId, shippingFee:req.query.delivery==='pickup'?0:req.query.delivery==='local'?eligibility.rules.localFee:eligibility.rules.homeFee, shippingState: eligibility.state, paymentMethod: "cod", couponCode,
            customerEmail: req.customer.email, customerPhone: req.query.phone || req.customer.phone });
        res.json({ success: true, items, totals, coupon, paymentMethod: "cod" });
    } catch (error) { sendError(res, error, "Unable to calculate checkout totals. Check the store's tax configuration."); }
});

router.post("/place-order", requireCustomer, async (req, res) => {
    let client;
    try {
        if (!paymentMethods().codEnabled) throw new HttpError(503, "Cash on delivery is currently unavailable");

        const { cartId, paymentMethod = "cod", couponCode = null } = req.body;
        if (!cartId) throw new HttpError(400, "cartId is required");
        if (paymentMethod !== "cod") throw new HttpError(400, "This checkout supports pay on delivery");
        client = await pool.connect();
        await client.query("BEGIN");
        const cart = await client.query("SELECT id, status, customer_id FROM carts WHERE id = $1 FOR UPDATE", [cartId]);
        if (!cart.rows.length || cart.rows[0].customer_id !== req.customer.id) throw new HttpError(404, "Your cart was not found");
        // Cart lock plus the existing order lookup makes retries safe after a lost response.
        const previous = await client.query("SELECT * FROM orders WHERE cart_id = $1 AND customer_id = $2 AND status = 'confirmed' ORDER BY created_at DESC LIMIT 1", [cartId, req.customer.id]);
        if (previous.rows.length) {
            await client.query("COMMIT");
            return res.json({ success: true, order: toPublicOrder(previous.rows[0]), alreadyPlaced: true });
        }
        if (cart.rows[0].status !== "active") throw new HttpError(409, "This cart has already been checked out");
        if(req.body.ageConfirmed!==true || req.body.termsAccepted!==true || req.body.privacyAcknowledged!==true) throw new HttpError(400,'Confirm your age and acknowledge the required policies before placing your order.');
        const eligibility=await evaluateRules(client,{customerId:req.customer.id,delivery:req.body.delivery||'home',state:req.body.shippingAddress?.state,zipCode:req.body.shippingAddress?.zipCode});
        const requestedAddress=req.body.delivery==='pickup'?{...eligibility.rules.pickupAddress,fullName:req.body.shippingAddress?.fullName,phone:req.body.shippingAddress?.phone,country:'US'}:req.body.shippingAddress;
        const addressCheck = validateShippingAddress(requestedAddress);
        if (addressCheck.error) throw new HttpError(400, addressCheck.error);
        const customerCheck = validateCustomer({ email: req.customer.email, phone: addressCheck.address.phone,
            fullName: addressCheck.address.fullName, acceptsMarketing: req.body.acceptsMarketing === true });
        if (customerCheck.error) throw new HttpError(400, customerCheck.error);
        const { items, totals, coupon } = await quoteCart({ cartId, shippingFee:req.body.delivery==='pickup'?0:req.body.delivery==='local'?eligibility.rules.localFee:eligibility.rules.homeFee, shippingState: addressCheck.address.state,
            paymentMethod: "cod", couponCode, customerEmail: req.customer.email, customerPhone: addressCheck.address.phone }, client);
        if (req.body.expectedTotal == null || req.body.expectedTotal === "" || !Number.isFinite(Number(req.body.expectedTotal)) || Math.abs(Number(req.body.expectedTotal) - totals.total) > 0.001) {
            throw new HttpError(409, "Your total changed. Refresh the order summary before placing your order.");
        }
        await reserveStock(client, items);
        const order = await createOrder(client, { cartId, customerId: req.customer.id, customer: customerCheck.customer,
            items, totals, shippingAddress: addressCheck.address, paymentMethod: "cod", paymentStatus: "pending",
            status: "confirmed", couponCode: coupon.code, giftMessage: sanitizeGiftMessage(req.body.giftMessage) });
        eligibility.details.consents={ageConfirmed:true,declaredMinimumAge:18,termsAccepted:true,privacyAcknowledged:true,acceptedAt:new Date().toISOString(),termsPath:'/policies/terms-of-service',privacyPath:'/policies/privacy-policy'};
        await client.query('UPDATE orders SET delivery_method=$2, fulfillment_details=$3 WHERE id=$1',[order.id,req.body.delivery||'home',JSON.stringify(eligibility.details)]);
        order.delivery_method=req.body.delivery||'home';order.fulfillment_details=eligibility.details;
        await client.query('UPDATE customers SET full_name=$2, phone=$3 WHERE id=$1',[req.customer.id,customerCheck.customer.fullName || addressCheck.address.fullName,addressCheck.address.phone]);
        await recordCustomerPurchase(client, req.customer.id, order.total_amount);
        await closeCart(client, cartId);
        await client.query("COMMIT");
        res.status(201).json({ success: true, order: toPublicOrder(order) });
        sendOrderConfirmationEmail(order, req.customer.email).catch(() => {});
    } catch (error) {
        try { await client?.query("ROLLBACK"); } catch { /* No open transaction. */ }
        sendError(res, error, "Unable to place your order. Please retry.");
    } finally { client?.release(); }
});

router.get("/cart/:cartId", requireCustomer, async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM orders WHERE cart_id = $1 AND customer_id = $2 AND status = 'confirmed' ORDER BY created_at DESC LIMIT 1", [req.params.cartId, req.customer.id]);
        if (!result.rows.length) throw new HttpError(404, "No confirmed order for this cart");
        res.json({ success: true, order: toPublicOrder(result.rows[0]) });
    } catch (error) { sendError(res, error, "Unable to recover your order"); }
});

router.get("/number/:orderNumber", requireCustomer, async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM orders WHERE order_number = $1 AND customer_id = $2", [req.params.orderNumber, req.customer.id]);
        if (!result.rows.length) throw new HttpError(404, "Order not found");
        res.json({ success: true, order: toPublicOrder(result.rows[0]) });
    } catch (error) { sendError(res, error, "Unable to load your order"); }
});

const { cancelOrder, notifyCancellation } = require("../services/orderCancellation");
function cancellationHandler(actor) {
    return async (req, res) => {
        let client;
        try {
            client = await pool.connect();
            await client.query("BEGIN");
            const result = await cancelOrder(client, { id: req.params.id, actor,
                actorId: actor === "admin" ? req.admin.id : req.customer.id, reason: req.body.reason });
            await client.query("COMMIT");
            res.json({ success: true, order: toPublicOrder(result.order), alreadyCancelled: result.alreadyCancelled });
            if (!result.alreadyCancelled) notifyCancellation(result.order).catch(error => console.error("Cancellation email failed:", error.message));
        } catch (error) {
            try { await client?.query("ROLLBACK"); } catch { /* No open transaction. */ }
            sendError(res, error, "Unable to cancel your order. Please retry.");
        } finally { client?.release(); }
    };
}
router.post("/:id/cancel", requireCustomer, cancellationHandler("customer"));
router.post("/:id/admin-cancel", requireAdmin, cancellationHandler("admin"));

// Admin listing. Newest first, with the customer joined in where we have one.
// Admin-only: toPublicOrder is deliberately thin for the customer-facing
// confirmation page, but this route also hands back customer_id and the raw
// Razorpay payment_details (card network, UPI VPA, bank) — an admin needs
// enough to actually reconcile a payment, a customer's own receipt doesn't.
router.get("/", requireAdmin, async (req, res) => {
    try {
        const page=Math.max(1,parseInt(req.query.page,10)||1);
        const limit=Math.min(200,Math.max(1,parseInt(req.query.limit,10)||200));
        const total=Number((await pool.query('SELECT COUNT(*) AS total FROM orders')).rows[0].total);
        const result = await pool.query(
            `SELECT o.*, c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone
             FROM orders o
             LEFT JOIN customers c ON c.id = o.customer_id
             ORDER BY o.created_at DESC, o.id DESC
             LIMIT $1 OFFSET $2`, [limit,(page-1)*limit]
        );

        res.json({
            success: true,
            count: result.rows.length, total, page, totalPages: Math.ceil(total/limit),
            orders: result.rows.map((row) => ({
                ...toPublicOrder(row),
                customer_id: row.customer_id,
                payment_details: row.payment_details,
                shiprocket_order_id: row.shiprocket_order_id,
                shiprocket_shipment_id: row.shiprocket_shipment_id,
                fulfilment_error: row.fulfilment_error,
                customer_name: row.customer_name,
                customer_email: row.customer_email,
                customer_phone: row.customer_phone,
                gift_message: row.gift_message,
            })),
        });
    } catch (error) {
        sendError(res, error, "Unable to load orders");
    }
});

// Hands a confirmed order to Shiprocket. This refuses cleanly with a 501 until
// SHIPROCKET_EMAIL/SHIPROCKET_PASSWORD are set, rather than pretending an
// order shipped when nothing actually happened.
router.post("/:id/ship", requireAdmin, async (req, res) => {
    let client;
    try {
        client = await pool.connect();
        await client.query("BEGIN");
        const result = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [req.params.id]);
        const order = result.rows[0];
        if (!order) throw new HttpError(404, "Order not found");

        if(pickupOnly() || (order.delivery_method && order.delivery_method !== "home")) throw new HttpError(409,"Use the pickup/local delivery completion action for this order.");
        if (order.status !== "confirmed") {
            throw new HttpError(409, "Only confirmed orders can be shipped.");
        }
        const fulfilmentStatus = order.fulfilment_status || "unfulfilled";
        if (fulfilmentStatus !== "unfulfilled") {
            throw new HttpError(409, `This order is already ${fulfilmentStatus}.`);
        }

        if (!shiprocket.isConfigured()) {
            throw new HttpError(
                501,
                "Shiprocket isn't connected yet. Add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD to the backend's .env, then try again."
            );
        }

        let shipment;
        try {
            shipment = await shiprocket.createShipment(order);
        } catch (shiprocketError) {
            // Recorded rather than just logged, so the reason Ship Now
            // failed is visible in the order detail panel, not just in a
            // server log the admin can't see.
            await client.query(
                "UPDATE orders SET fulfilment_error = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1",
                [order.id, shiprocketError.message]
            );
            await client.query("COMMIT");
            throw new HttpError(502, shiprocketError.message);
        }

        await client.query(
            `UPDATE orders
             SET fulfilment_status = $4,
                 shiprocket_order_id = $2,
                 shiprocket_shipment_id = $3,
                 awb_code = $5,
                 courier_name = $6,
                 tracking_url = $7,
                 shipped_at = COALESCE($8, shipped_at),
                 fulfilment_error = NULL,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [
                order.id,
                shipment.shiprocketOrderId,
                shipment.shipmentId,
                shipment.awbCode ? "shipped" : "processing",
                shipment.awbCode,
                shipment.courierName,
                shipment.trackingUrl,
                shipment.awbCode ? new Date() : null,
            ]
        );
        const updated = await client.query("SELECT * FROM orders WHERE id = $1", [order.id]);

        await client.query("COMMIT");
        res.json({
            success: true,
            order: {
                ...toPublicOrder(updated.rows[0]),
                shiprocket_order_id: updated.rows[0].shiprocket_order_id,
                shiprocket_shipment_id: updated.rows[0].shiprocket_shipment_id,
                fulfilment_error: updated.rows[0].fulfilment_error,
            },
        });
    } catch (error) {
        try { await client?.query("ROLLBACK"); } catch { /* No open transaction. */ }
        sendError(res, error, "Unable to start shipping this order");
    } finally { client?.release(); }
});

router.post('/:id/complete-local',requireAdmin,async(req,res)=>{
 try {const result=await pool.query("UPDATE orders SET fulfilment_status='delivered', updated_at=CURRENT_TIMESTAMP WHERE id=$1 AND status='confirmed' AND delivery_method IN ('pickup','local') AND fulfilment_status='unfulfilled' AND payment_status='paid'",[req.params.id]);if(!result.rowCount)throw new HttpError(409,'Collect payment first; only unfulfilled pickup/local orders can be completed');const row=(await pool.query('SELECT * FROM orders WHERE id=$1',[req.params.id])).rows[0];res.json({success:true,order:toPublicOrder(row)});}catch(error){sendError(res,error,'Unable to complete order');}
});
router.post('/customers/:id/revoke-age',requireAdmin,async(req,res)=>{
 try{const result=await pool.query('UPDATE customers SET age_verified_at=NULL,age_verified_by=NULL,age_verified_minimum=NULL WHERE id=$1',[req.params.id]);if(!result.rowCount)throw new HttpError(404,'Customer not found');res.json({success:true});}catch(error){sendError(res,error,'Unable to revoke verification');}
});
router.post('/customers/:id/verify-age',requireAdmin,async(req,res)=>{
 try {if(req.body.confirmed!==true)throw new HttpError(400,'Confirm that valid age evidence has been checked');const rules=await readRules(pool);const result=await pool.query('UPDATE customers SET age_verified_at=CURRENT_TIMESTAMP,age_verified_by=$2,age_verified_minimum=$3 WHERE id=$1',[req.params.id,req.admin.id,rules.minimumAge]);if(!result.rowCount)throw new HttpError(404,'Customer not found');res.json({success:true});}catch(error){sendError(res,error,'Unable to record verification');}
});

// Record cash collection explicitly; placing a COD order never marks it paid.
router.post("/:id/collect-cod", requireAdmin, async (req, res) => {
    let client;
    try {
        if (req.body.confirmed !== true) throw new HttpError(400, "Confirm that the cash has been collected");
        client = await pool.connect();
        await client.query("BEGIN");
        const result = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [req.params.id]);
        const order = result.rows[0];
        if (!order) throw new HttpError(404, "Order not found");
        if (order.payment_method !== "cod" || order.status !== "confirmed") throw new HttpError(409, "Only confirmed cash-on-delivery orders can be collected");
        if (!["pending", "paid"].includes(order.payment_status)) throw new HttpError(409, "This payment cannot be collected");
        if (order.payment_status !== "paid") {
            await client.query(`UPDATE orders SET payment_status = 'paid', paid_at = COALESCE(paid_at, CURRENT_TIMESTAMP), payment_details = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
                [order.id, JSON.stringify({ method: "cod", collectedBy: req.admin.id, collectedAt: new Date().toISOString() })]);
        }
        const updated = await findOrderByNumber(client, order.order_number);
        await client.query("COMMIT");
        res.json({ success: true, order: toPublicOrder(updated), alreadyCollected: order.payment_status === "paid" });
    } catch (error) {
        try { await client?.query("ROLLBACK"); } catch { /* No open transaction. */ }
        sendError(res, error, "Unable to record cash collection");
    } finally { client?.release(); }
});

module.exports = router;
