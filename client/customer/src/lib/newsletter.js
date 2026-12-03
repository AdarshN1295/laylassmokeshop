import { API_BASE_URL } from "./catalog.js";
export async function subscribeNewsletter(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (normalized.length > 255 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(normalized)) throw new Error("Enter a valid email address.");
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/newsletter/subscribe`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: normalized }) });
  } catch { throw new Error("Unable to reach the store. Please try again."); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error(data?.message || "Unable to subscribe. Please try again.");
  return data;
}
