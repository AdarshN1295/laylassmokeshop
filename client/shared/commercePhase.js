// Build with VITE_COMMERCE_PHASE=2 when the second phase is ready.
export const pickupOnly = import.meta.env.VITE_COMMERCE_PHASE !== '2';
