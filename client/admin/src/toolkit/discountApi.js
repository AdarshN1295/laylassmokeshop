// Discount data layer — talks to /api/discounts/*, backed by the
// `discounts` table (server/migrations/20260901000000_discounts.js).
// Discounts.jsx and AddDiscount.jsx only ever call the functions below.

import api, { errorMessage } from "../lib/api";

export function emptyDiscount() {
    return {
        id: null,
        title: "",
        code: "",
        type: "percent",
        value: "",
        minSubtotal: "",
        maxSubtotal: "",
        startsAt: "",
        endsAt: "",
        usageLimit: "",
        onePerCustomer: false,
        productIds: [],
        isActive: true,
    };
}

// Maps a discounts row (snake_case, as stored) to the camelCase shape the
// form/table use.
function fromRow(row) {
    if (!row) return row;
    return {
        id: row.id,
        title: row.title,
        code: row.code,
        type: row.type,
        value: row.value,
        minSubtotal: row.min_subtotal,
        maxSubtotal: row.max_subtotal,
        startsAt: row.starts_at ? String(row.starts_at).slice(0, 10) : "",
        endsAt: row.ends_at ? String(row.ends_at).slice(0, 10) : "",
        usageLimit: row.usage_limit,
        onePerCustomer: row.one_per_customer,
        productIds: row.product_ids || [],
        isActive: row.is_active,
        usageCount: row.usage_count || 0,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export async function listDiscounts() {
    try {
        const { data } = await api.get("/discounts");
        return (data.discounts || []).map(fromRow);
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't load discounts."));
    }
}

export async function getDiscount(id) {
    try {
        const { data } = await api.get(`/discounts/${id}`);
        return fromRow(data.discount);
    } catch (error) {
        if (error.response?.status === 404) return null;
        throw new Error(errorMessage(error, "Couldn't load this discount."));
    }
}

export async function saveDiscount(discount) {
    try {
        if (discount.id) {
            const { data } = await api.put(`/discounts/${discount.id}`, discount);
            return fromRow(data.discount);
        }
        const { data } = await api.post("/discounts", discount);
        return fromRow(data.discount);
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't save this discount. Please try again."));
    }
}

export async function deleteDiscount(id) {
    try {
        await api.delete(`/discounts/${id}`);
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't delete this discount. Please try again."));
    }
}
