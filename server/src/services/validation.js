// Server-side re-validation of everything the checkout form collects.
// The browser validates the same fields for UX; this is the copy that counts,
// because anyone can POST straight to the API.

const US_STATES = require("../config/usStates.json");
function normalizeUsState(value) {
    const normalized = String(value || "").trim().toLowerCase();
    return US_STATES.find(([code, name]) => code.toLowerCase() === normalized || name.toLowerCase() === normalized)?.[0] || null;
}
function normalizeUsPhone(value) {
    const compact = String(value || "").trim().replace(/[\s().-]/g, "");
    if (!PHONE_RE.test(compact)) return null;
    const digits = compact.replace(/\D/g, "");
    return `+1${digits.length === 11 ? digits.slice(1) : digits}`;
}

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
const PHONE_RE = /^(?:\+?1)?[2-9]\d{2}[2-9]\d{6}$/;
const PIN_RE = /^\d{5}(?:-\d{4})?$/;

function clean(value, maxLength = 120) {
    return String(value ?? "").replace(/[<>]/g, "").trim().slice(0, maxLength);
}

/** Returns { customer } or throws a message string via the caller's HttpError. */
function validateCustomer(input = {}) {
    const email = clean(input.email, 255).toLowerCase();
    const phone = clean(input.phone, 20).replace(/[\s().-]/g, "");
    const fullName = clean(input.fullName);

    if (!email && !phone) return { error: "An email address or phone number is required" };
    if (email && !EMAIL_RE.test(email)) return { error: "Enter a valid email address" };
    if (phone && !PHONE_RE.test(phone)) return { error: "Enter a valid US phone number" };

    return {
        customer: {
            email: email || null,
            phone: phone || null,
            fullName: fullName || null,
            acceptsMarketing: input.acceptsMarketing === true,
        },
    };
}

/** Shipping address is required for any order that has to be delivered. */
function validateShippingAddress(input) {
    if (!input || typeof input !== "object") {
        return { error: "A shipping address is required" };
    }

    const address = {
        fullName: clean(input.fullName),
        phone: String(input.phone || "").trim().replace(/[\s().-]/g, ""),
        address1: clean(input.address1, 200),
        address2: clean(input.address2, 200),
        city: clean(input.city, 80),
        state: clean(input.state, 80),
        pincode: String(input.zipCode ?? input.pincode ?? "").trim(),
        country: clean(input.country, 60) || "US",
    };

    if (!["US", "USA", "UNITED STATES", "UNITED STATES OF AMERICA"].includes(address.country.toUpperCase())) return { error: "Enter a US address" };
    address.country = "US";
    if (!address.fullName) return { error: "Full name is required" };
    if (!PHONE_RE.test(address.phone)) return { error: "Enter a valid US phone number" };
    if (!address.address1) return { error: "Address line 1 is required" };
    if (!address.city) return { error: "City is required" };
    const stateCode = normalizeUsState(address.state);
    if (!stateCode) return { error: "Select a valid US state, territory, or military region" };
    address.state = stateCode;
    address.phone = normalizeUsPhone(address.phone);
    if (/^\d{9}$/.test(address.pincode)) address.pincode = `${address.pincode.slice(0, 5)}-${address.pincode.slice(5)}`;
    if (!PIN_RE.test(address.pincode)) return { error: "Enter a valid 5-digit ZIP code or ZIP+4" };

    if (["AA", "AE", "AP"].includes(address.state) && !["APO", "FPO", "DPO"].includes(address.city.toUpperCase())) return { error: "Military addresses must use APO, FPO, or DPO as the city" };
    return { address };
}

/**
 * Sanitizes whatever checkout fields the customer has typed so far, for the
 * abandoned-cart draft save. Unlike validateCustomer/validateShippingAddress
 * this never rejects — a mid-typing value (an incomplete pincode, an email
 * missing its domain) is just dropped rather than treated as an error, since
 * this is a best-effort lead snapshot, not order data. Only fields that are
 * present and well-formed are returned; the caller (saveCartContactFields)
 * leaves anything else untouched on the cart.
 */
function sanitizeDraftContact(input = {}) {
    const result = {};

    if (input.email !== undefined) {
        const email = clean(input.email, 255).toLowerCase();
        if (email && EMAIL_RE.test(email)) result.email = email;
    }
    if (input.phone !== undefined) {
        const phone = clean(input.phone, 20).replace(/[\s().-]/g, "");
        if (phone && PHONE_RE.test(phone)) result.phone = phone;
    }
    if (input.fullName !== undefined) {
        const fullName = clean(input.fullName);
        if (fullName) result.fullName = fullName;
    }
    if (input.acceptsMarketing !== undefined) {
        result.acceptsMarketing = input.acceptsMarketing === true;
    }

    if (input.shippingAddress && typeof input.shippingAddress === "object") {
        const address = {
            fullName: clean(input.shippingAddress.fullName),
            phone: clean(input.shippingAddress.phone, 20).replace(/[\s().-]/g, ""),
            address1: clean(input.shippingAddress.address1, 200),
            address2: clean(input.shippingAddress.address2, 200),
            city: clean(input.shippingAddress.city, 80),
            state: clean(input.shippingAddress.state, 80),
            pincode: clean(input.shippingAddress.pincode, 6),
            country: clean(input.shippingAddress.country, 60) || "US",
        };
        // Only worth storing once there's something beyond the country default.
        const hasContent = Object.entries(address).some(([key, value]) => key !== "country" && value);
        if (hasContent) result.shippingAddress = address;
    }

    return result;
}

/**
 * The gift note is optional and free-form (it's read by a human, not stored
 * data), so this only strips unsafe characters and caps the length — never
 * rejects. Returns null (not stored) for anything blank once cleaned.
 */
function sanitizeGiftMessage(value) {
    if (value == null) return null;
    const message = clean(value, 500);
    return message || null;
}

module.exports = {
    validateCustomer,
    validateShippingAddress,
    sanitizeDraftContact,
    sanitizeGiftMessage,
    clean,
    EMAIL_RE,
    PHONE_RE,
    PIN_RE,
};
