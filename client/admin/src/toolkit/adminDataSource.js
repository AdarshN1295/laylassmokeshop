// Shared raw-data fetchers for the Home, Analytics and Reports tabs — all
// three need some combination of orders/customers/products, so the actual
// network calls live in one place instead of being copy-pasted three times.
import api from "../lib/api";

export async function fetchOrders() {
    const orders=[];
    for(let page=1;;page++) {
        const {data}=await api.get('/orders',{params:{page,limit:200}});
        orders.push(...(data.orders||[]));
        if(!data.totalPages || page>=data.totalPages) return orders;
    }
}

export async function fetchCustomers() {
    const { data } = await api.get("/customers");
    return data.customers || [];
}

export async function fetchProducts() {
    const { data } = await api.get("/product/admin/data");
    return data.body || [];
}

export async function fetchLowStockAlerts() {
    const { data } = await api.get("/product/alerts/low-stock");
    return data.alerts || [];
}

export async function fetchCarts() {
    const { data } = await api.get("/cart/admin/list");
    return data.carts || [];
}

export async function fetchReviews() {
    const { data } = await api.get("/reviews");
    return data.reviews || [];
}

// The only three statuses this app ever assigns (see Orders.jsx's FILTERS).
// 'pending' Razorpay orders where payment was never completed, and
// 'cancelled' orders, carry no real revenue — only 'confirmed' orders (COD
// confirmed on placement, online orders confirmed on payment) represent an
// actual sale.
export function isRealOrder(order) {
    return order.status === "confirmed";
}

export function orderDate(order) {
    return String(order.created_at || "").slice(0, 10);
}
