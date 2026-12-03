import { API_BASE_URL } from "./catalog.js";
export async function submitContactQuery(form, submissionId) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, submissionId }) });
  } catch { throw new Error("Unable to reach the store. Your message has been kept here so you can retry."); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error(data?.message || "Unable to submit your message. Please try again.");
  return data;
}
