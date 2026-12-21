// Report datasets — built from real orders/customers/products (see
// adminDataSource.js), not sample data. Every build* function returns
// { columns, rows, summary }, and Reports.jsx renders, exports and prints
// whatever shape comes back, so nothing else needed to change.

import {
    fetchOrders,
    fetchCustomers,
    fetchProducts,
    fetchCarts,
    fetchReviews,
    isRealOrder,
    orderDate,
} from "./adminDataSource";

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

export function toISODate(date) {
    return date.toISOString().slice(0, 10);
}

export function eachDay(from, to) {
    const days = [];
    const cursor = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    // Guard against an inverted range producing an endless loop.
    while (cursor <= end && days.length < 400) {
        days.push(toISODate(cursor));
        cursor.setDate(cursor.getDate() + 1);
    }
    return days;
}

export const DATE_PRESETS = [
    { id: "last7", label: "Last 7 days" },
    { id: "last30", label: "Last 30 days" },
    { id: "thisMonth", label: "This month" },
    { id: "lastMonth", label: "Last month" },
    { id: "thisQuarter", label: "This quarter" },
    { id: "custom", label: "Custom range" },
];

export function resolvePreset(id, today = new Date()) {
    const end = new Date(today);
    const start = new Date(today);

    switch (id) {
        case "last7":
            start.setDate(end.getDate() - 6);
            break;
        case "last30":
            start.setDate(end.getDate() - 29);
            break;
        case "thisMonth":
            start.setDate(1);
            break;
        case "lastMonth":
            start.setMonth(start.getMonth() - 1, 1);
            end.setDate(0); // last day of the previous month
            break;
        case "thisQuarter":
            start.setMonth(Math.floor(start.getMonth() / 3) * 3, 1);
            break;
        default:
            start.setDate(end.getDate() - 29);
    }

    return { from: toISODate(start), to: toISODate(end) };
}

/* ------------------------------------------------------------------ */
/* Formatters used by the table and the printed report                 */
/* ------------------------------------------------------------------ */

export const formatCurrency = (value) =>
    `$${Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatNumber = (value) => Number(value || 0).toLocaleString("en-US");

export const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
};

const round2 = (value) => Math.round(Number(value || 0) * 100) / 100;

function withinRange(dateString, from, to) {
    const day = String(dateString || "").slice(0, 10);
    return day >= from && day <= to;
}

/* ------------------------------------------------------------------ */
/* Sales report — real confirmed orders, one row per day                */
/* ------------------------------------------------------------------ */

function buildSalesReport(orders, _customers, _products, from, to) {
    const inRange = orders.filter((o) => isRealOrder(o) && withinRange(o.created_at, from, to));

    const rows = eachDay(from, to).map((date) => {
        const dayOrders = inRange.filter((o) => orderDate(o) === date);
        const units = dayOrders.reduce(
            (sum, o) => sum + (o.items || []).reduce((s, item) => s + Number(item.quantity || 0), 0),
            0
        );
        const gross = round2(dayOrders.reduce((sum, o) => sum + Number(o.subtotal_amount || 0), 0));
        const discount = round2(dayOrders.reduce((sum, o) => sum + Number(o.discount_amount || 0), 0));
        const tax = round2(dayOrders.reduce((sum, o) => sum + Number(o.tax_amount || 0), 0));
        const excise = round2(dayOrders.reduce((sum, o) => sum + Number(o.excise_amount || 0), 0));
        const net = round2(dayOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0));

        return { date, orders: dayOrders.length, units, gross, discount, tax, excise, net };
    });

    const sum = (key) => round2(rows.reduce((total, row) => total + row[key], 0));
    const totalOrders = rows.reduce((total, row) => total + row.orders, 0);
    const net = sum("net");

    return {
        columns: [
            { key: "date", label: "Date", format: formatDate },
            { key: "orders", label: "Orders", align: "right", format: formatNumber },
            { key: "units", label: "Units", align: "right", format: formatNumber },
            { key: "gross", label: "Gross Sales", align: "right", format: formatCurrency },
            { key: "discount", label: "Discounts", align: "right", format: formatCurrency },
            { key: "tax", label: "Sales tax", align: "right", format: formatCurrency },
            { key: "excise", label: "Tobacco and vape tax", align: "right", format: formatCurrency },
            { key: "net", label: "Net Sales", align: "right", format: formatCurrency },
        ],
        rows,
        summary: [
            { label: "Net sales", value: formatCurrency(net) },
            { label: "Orders", value: formatNumber(totalOrders) },
            { label: "Average order value", value: totalOrders ? formatCurrency(net / totalOrders) : "Data not available yet" },
            { label: "Discounts given", value: formatCurrency(sum("discount")) },
            { label: "Sales tax collected", value: formatCurrency(sum("tax")) },
            // No refund/return tracking exists anywhere in this schema —
            // shown explicitly rather than a fabricated number.
            { label: "Refunds", value: "Data not available yet" },
        ],
    };
}

/* ------------------------------------------------------------------ */
/* Inventory report — real stock levels, one row per active product     */
/* ------------------------------------------------------------------ */

function buildInventoryReport(orders, _customers, products, from, to) {
    const soldByProduct = new Map();
    orders
        .filter((o) => isRealOrder(o) && withinRange(o.created_at, from, to))
        .forEach((order) => {
            (order.items || []).forEach((item) => {
                const key = String(item.product_id);
                soldByProduct.set(key, (soldByProduct.get(key) || 0) + Number(item.quantity || 0));
            });
        });

    const rows = products
        .filter((p) => p.status === "active")
        .map((product) => {
            const quantity = Number(product.quantity ?? 0);
            const threshold = product.low_stock_alert != null ? Number(product.low_stock_alert) : null;
            const status =
                threshold == null
                    ? "No alert set"
                    : quantity === 0
                    ? "Out of stock"
                    : quantity <= threshold
                    ? "Low stock"
                    : "In stock";

            return {
                title: product.title,
                sku: product.sku || "—",
                tags: Array.isArray(product.tags) && product.tags.length > 0 ? product.tags.join(", ") : "—",
                quantity,
                threshold: threshold ?? "—",
                sold: soldByProduct.get(String(product.id)) || 0,
                stockValue: round2(quantity * Number(product.selling_price || 0)),
                status,
            };
        });

    return {
        columns: [
            { key: "title", label: "Product" },
            { key: "sku", label: "SKU" },
            { key: "tags", label: "Tags" },
            { key: "quantity", label: "In Stock", align: "right", format: formatNumber },
            { key: "threshold", label: "Low Stock At", align: "right" },
            { key: "sold", label: "Units Sold", align: "right", format: formatNumber },
            { key: "stockValue", label: "Stock Value", align: "right", format: formatCurrency },
            { key: "status", label: "Status" },
        ],
        rows,
        summary: [
            { label: "Products tracked", value: formatNumber(rows.length) },
            { label: "Units in stock", value: formatNumber(rows.reduce((t, r) => t + r.quantity, 0)) },
            { label: "Stock value", value: formatCurrency(rows.reduce((t, r) => t + r.stockValue, 0)) },
            { label: "Low stock", value: formatNumber(rows.filter((r) => r.status === "Low stock").length) },
            { label: "Out of stock", value: formatNumber(rows.filter((r) => r.status === "Out of stock").length) },
        ],
    };
}

/* ------------------------------------------------------------------ */
/* Customer report — real customers, lifetime totals + real order dates */
/* ------------------------------------------------------------------ */

function buildCustomerReport(orders, customers, _products, from, to) {
    const ordersByCustomer = new Map();
    orders.forEach((order) => {
        if (!order.customer_id) return;
        const list = ordersByCustomer.get(order.customer_id) || [];
        list.push(order);
        ordersByCustomer.set(order.customer_id, list);
    });

    // The date range filters by signup date — orders_count/total_spent on
    // the customers table are lifetime totals (the single source of truth
    // the rest of the admin already uses), not recomputed per range.
    const rows = customers
        .filter((c) => withinRange(c.created_at, from, to))
        .map((customer) => {
            const customerOrders = (ordersByCustomer.get(customer.id) || []).filter(isRealOrder);
            const dates = customerOrders.map((o) => orderDate(o)).sort();
            const address = customer.default_address || {};

            return {
                name: customer.full_name || "—",
                email: customer.email || "—",
                phone: customer.phone || "—",
                city: address.city || "—",
                state: address.state || "—",
                type: Number(customer.orders_count) > 1 ? "Returning" : Number(customer.orders_count) === 1 ? "New" : "No orders yet",
                orders: Number(customer.orders_count) || 0,
                spent: Number(customer.total_spent) || 0,
                firstOrder: dates[0] || null,
                lastOrder: dates[dates.length - 1] || null,
            };
        });

    const totalSpent = round2(rows.reduce((total, row) => total + row.spent, 0));

    return {
        columns: [
            { key: "name", label: "Customer" },
            { key: "email", label: "Email" },
            { key: "phone", label: "Phone" },
            { key: "city", label: "City" },
            { key: "state", label: "State" },
            { key: "type", label: "Type" },
            { key: "orders", label: "Orders", align: "right", format: formatNumber },
            { key: "spent", label: "Total Spent", align: "right", format: formatCurrency },
            { key: "firstOrder", label: "First Order", format: formatDate },
            { key: "lastOrder", label: "Last Order", format: formatDate },
        ],
        rows,
        summary: [
            { label: "Customers", value: formatNumber(rows.length) },
            { label: "New", value: formatNumber(rows.filter((r) => r.type === "New").length) },
            { label: "Returning", value: formatNumber(rows.filter((r) => r.type === "Returning").length) },
            { label: "Revenue", value: formatCurrency(totalSpent) },
            { label: "Average per customer", value: rows.length ? formatCurrency(totalSpent / rows.length) : "Data not available yet" },
        ],
    };
}

/* ------------------------------------------------------------------ */
/* Tax report — real Sales tax per order, grouped by month                    */
/* ------------------------------------------------------------------ */

function buildTaxReport(orders, _customers, _products, from, to) {
    const inRange = orders.filter((o) => isRealOrder(o) && withinRange(o.created_at, from, to));
    const months = [...new Set(inRange.map((o) => orderDate(o).slice(0, 7)))].sort();

    const rows = months.map((month) => {
        const row = { period: `${month}-01`, rates: [], taxable: 0, untaxed: 0, salesTax: 0, excise: 0 };
        for (const order of inRange.filter((o) => orderDate(o).startsWith(month))) {
            // Orders placed before product tax types existed have one rate.
            const net = Number(order.subtotal_amount || 0) - Number(order.discount_amount || 0);
            const lines = order.tax_details?.rates || [{ rate: Number(order.tax_rate || 0), taxable: net }];
            for (const line of lines) {
                row[line.rate > 0 ? "taxable" : "untaxed"] += Number(line.taxable);
                if (line.rate > 0 && !row.rates.includes(line.rate)) row.rates.push(line.rate);
            }
            row.salesTax += Number(order.tax_amount || 0);
            row.excise += Number(order.excise_amount || 0);
        }
        return {
            period: row.period,
            rate: row.rates.sort((a, b) => a - b).map((rate) => `${rate}%`).join(" / ") || "—",
            taxable: round2(row.taxable),
            untaxed: round2(row.untaxed),
            salesTax: round2(row.salesTax),
            excise: round2(row.excise),
        };
    });

    const sum = (key) => round2(rows.reduce((total, row) => total + row[key], 0));

    // Tobacco and vape tax by product type, for the separate excise return.
    const byType = new Map();
    for (const order of inRange) {
        for (const { label, amount } of order.tax_details?.excise || []) {
            byType.set(label, round2((byType.get(label) || 0) + Number(amount)));
        }
    }

    return {
        columns: [
            { key: "period", label: "Month", format: (v) => formatDate(v).slice(3) },
            { key: "rate", label: "Sales tax rates", align: "right" },
            { key: "taxable", label: "Taxed amount", align: "right", format: formatCurrency },
            { key: "untaxed", label: "Untaxed amount", align: "right", format: formatCurrency },
            { key: "salesTax", label: "Sales tax", align: "right", format: formatCurrency },
            { key: "excise", label: "Tobacco and vape tax", align: "right", format: formatCurrency },
        ],
        rows,
        summary: [
            { label: "Taxed amount", value: formatCurrency(sum("taxable")) },
            { label: "Total sales tax", value: formatCurrency(sum("salesTax")) },
            { label: "Total tobacco and vape tax", value: formatCurrency(sum("excise")) },
            ...[...byType].map(([label, amount]) => ({ label: `Tobacco and vape tax: ${label}`, value: formatCurrency(amount) })),
        ],
    };
}

/* ------------------------------------------------------------------ */
/* Cart report — real carts (active/abandoned/empty), one row per cart  */
/* ------------------------------------------------------------------ */

const CART_STATUS_LABELS = { active: "Active", abandoned: "Abandoned", empty: "Empty" };

function buildCartReport(_orders, _customers, _products, from, to, carts = []) {
    const inRange = carts.filter((cart) => withinRange(cart.created_at, from, to));

    const rows = inRange.map((cart) => ({
        createdAt: String(cart.created_at || "").slice(0, 10),
        contact: cart.full_name || cart.email || cart.phone || "Guest",
        email: cart.email || "—",
        phone: cart.phone || "—",
        items: Number(cart.item_count) || 0,
        value: Number(cart.cart_value) || 0,
        status: CART_STATUS_LABELS[cart.cart_status] || cart.cart_status,
        lastActive: String(cart.updated_at || "").slice(0, 10),
    }));

    const abandoned = rows.filter((r) => r.status === "Abandoned");
    const recoveryValue = round2(abandoned.reduce((total, row) => total + row.value, 0));

    return {
        columns: [
            { key: "createdAt", label: "Created", format: formatDate },
            { key: "contact", label: "Contact" },
            { key: "email", label: "Email" },
            { key: "phone", label: "Phone" },
            { key: "items", label: "Items", align: "right", format: formatNumber },
            { key: "value", label: "Cart Value", align: "right", format: formatCurrency },
            { key: "status", label: "Status" },
            { key: "lastActive", label: "Last Active", format: formatDate },
        ],
        rows,
        summary: [
            { label: "Carts", value: formatNumber(rows.length) },
            { label: "Active", value: formatNumber(rows.filter((r) => r.status === "Active").length) },
            { label: "Abandoned", value: formatNumber(abandoned.length) },
            { label: "Empty", value: formatNumber(rows.filter((r) => r.status === "Empty").length) },
            { label: "Potential recovery value", value: formatCurrency(recoveryValue) },
            {
                label: "Average cart value",
                value: rows.length ? formatCurrency(rows.reduce((t, r) => t + r.value, 0) / rows.length) : "Data not available yet",
            },
        ],
    };
}

/* ------------------------------------------------------------------ */
/* Testimonial report — real reviews, one row per submission            */
/* ------------------------------------------------------------------ */

const REVIEW_STATUS_LABELS = { pending: "Pending", approved: "Approved", rejected: "Rejected" };

function buildTestimonialReport(_orders, _customers, _products, from, to, _carts = [], reviews = []) {
    const inRange = reviews.filter((review) => withinRange(review.created_at, from, to));

    const rows = inRange.map((review) => ({
        submittedAt: String(review.created_at || "").slice(0, 10),
        reviewer: review.reviewer_name || "—",
        title: review.title || "—",
        message: review.message || "—",
        rating: Number(review.rating) || 0,
        status: REVIEW_STATUS_LABELS[review.status] || review.status,
    }));

    const totalRating = rows.reduce((total, row) => total + row.rating, 0);

    return {
        columns: [
            { key: "submittedAt", label: "Submitted", format: formatDate },
            { key: "reviewer", label: "Reviewer" },
            { key: "title", label: "Title" },
            { key: "message", label: "Review" },
            { key: "rating", label: "Rating", align: "right", format: (v) => `${v} / 5` },
            { key: "status", label: "Status" },
        ],
        rows,
        summary: [
            { label: "Reviews", value: formatNumber(rows.length) },
            { label: "Approved", value: formatNumber(rows.filter((r) => r.status === "Approved").length) },
            { label: "Pending", value: formatNumber(rows.filter((r) => r.status === "Pending").length) },
            { label: "Rejected", value: formatNumber(rows.filter((r) => r.status === "Rejected").length) },
            { label: "Average rating", value: rows.length ? `${(totalRating / rows.length).toFixed(1)} / 5` : "Data not available yet" },
        ],
    };
}

/* ------------------------------------------------------------------ */
/* Public surface                                                      */
/* ------------------------------------------------------------------ */

export const REPORT_TYPES = [
    {
        id: "sales",
        name: "Sales Report",
        description: "Revenue, orders and Sales tax by day.",
        build: buildSalesReport,
    },
    {
        id: "inventory",
        name: "Inventory Report",
        description: "Stock levels and low-stock alerts.",
        build: buildInventoryReport,
    },
    {
        id: "customers",
        name: "Customer Report",
        description: "New vs returning customer breakdown.",
        build: buildCustomerReport,
    },
    {
        id: "tax",
        name: "Tax Report",
        description: "Sales tax and tobacco or vape tax collected, by month.",
        build: buildTaxReport,
    },
    {
        id: "carts",
        name: "Cart Report",
        description: "Active, abandoned and empty carts.",
        build: buildCartReport,
    },
    {
        id: "testimonials",
        name: "Testimonial Report",
        description: "Customer reviews and ratings.",
        build: buildTestimonialReport,
    },
];

export function getReportType(id) {
    return REPORT_TYPES.find((type) => type.id === id) || REPORT_TYPES[0];
}

/** Builds a report from real orders/customers/products for the given range. */
export async function generateReport(typeId, from, to) {
    const type = getReportType(typeId);
    const [orders, customers, products, carts, reviews] = await Promise.all([
        fetchOrders(),
        fetchCustomers(),
        fetchProducts(),
        fetchCarts(),
        fetchReviews(),
    ]);

    const { columns, rows, summary } = type.build(orders, customers, products, from, to, carts, reviews);
    return {
        typeId: type.id,
        title: type.name,
        from,
        to,
        generatedAt: new Date().toISOString(),
        columns,
        rows,
        summary,
    };
}
