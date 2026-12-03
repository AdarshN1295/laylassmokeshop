export const policies = [
  { key: "shipping", slug: "shipping-policy", title: "Shipping Policy" },
  { key: "returns", slug: "refund-policy", title: "Returns, Refunds & Cancellations" },
  { key: "privacy", slug: "privacy-policy", title: "Privacy Policy" },
  { key: "terms", slug: "terms-of-service", title: "Terms of Service" },
  { key: "age", slug: "age-verification", title: "Age Verification Policy" },
];
export function policyPath(label) {
  const text = label.toLowerCase();
  const key = text.includes("privacy") ? "privacy" : text.includes("shipping") ? "shipping" : text.includes("age verification") ? "age" : text.includes("return") || text.includes("refund") ? "returns" : "terms";
  return `/policies/${policies.find(policy => policy.key === key).slug}`;
}
