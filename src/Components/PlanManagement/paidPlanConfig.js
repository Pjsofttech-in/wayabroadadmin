// Shared constants for the Plan Management module.

export const PLAN_MGMT_BASE = "/wayabroadadmin/admin/plan-management";
export const PAID_PLAN_BASE = `${PLAN_MGMT_BASE}/plans`;
export const SUBSCRIPTIONS_PATH = `${PLAN_MGMT_BASE}/subscriptions`;
export const SUBSCRIPTION_CREATE_PATH = `${PLAN_MGMT_BASE}/subscriptions/new`;
export const FEATURES_PATH = `${PLAN_MGMT_BASE}/features`;

export const PAYMENT_MODES = ["UPI", "Card", "NetBanking", "Cash", "Cheque"];

// Razorpay public key id (never a secret). Online collection is disabled when empty.
export const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || "";
