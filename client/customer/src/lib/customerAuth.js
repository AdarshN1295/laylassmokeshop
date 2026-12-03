import { API_BASE_URL } from "./catalog.js";

let snapshot = { session: null, loading: true, error: "" };
const listeners = new Set();
let refreshPromise;
export const getCustomerSession = () => snapshot.session;
export const getAuthSnapshot = () => snapshot;
export function subscribeAuth(listener) { listeners.add(listener); return () => listeners.delete(listener); }
function update(values) { snapshot = { ...snapshot, ...values }; listeners.forEach(listener => listener()); }
async function request(path, { method = "POST", body, token } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/auth/${path}`}`, {
      method, credentials: "include",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch { throw new Error("Unable to reach the store. Please try again."); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    const error = new Error(data?.message || "Unable to complete your request. Please try again.");
    error.status = response.status; error.code = data?.code; throw error;
  }
  return data;
}
export function requestLoginOtp(email) { return request("request-otp", { body: { email } }); }
export async function verifyLoginOtp(email, code) {
  const data = await request("verify-otp", { body: { email, code } });
  update({ session: { accessToken: data.accessToken, customer: data.customer }, loading: false, error: "" });
  return snapshot.session;
}
export function restoreCustomerSession() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = request("refresh").then(data => {
    update({ session: { accessToken: data.accessToken, customer: data.customer }, loading: false, error: "" });
    return snapshot.session;
  }).catch(error => {
    update({ ...(error.status === 401 ? { session: null } : {}), loading: false,
      error: error.status === 401 ? "" : error.message });
    if (error.status !== 401) throw error;
    return null;
  }).finally(() => { refreshPromise = undefined; });
  return refreshPromise;
}
export async function customerRequest(path, options = {}) {
  let session = snapshot.session;
  if (!session) session = await restoreCustomerSession();
  if (!session) { const error = new Error("Please sign in again."); error.status = 401; throw error; }
  try { return await request(path, { ...options, token: session.accessToken }); }
  catch (error) {
    if (error.status !== 401) throw error;
    // A parallel request may already have refreshed the access token.
    const current = snapshot.session;
    session = current && current.accessToken !== session.accessToken ? current : await restoreCustomerSession();
    if (!session) throw error;
    return request(path, { ...options, token: session.accessToken });
  }
}
export async function saveCustomerProfile(body) {
  const data = await customerRequest("me", { method: "PATCH", body });
  update({ session: { ...snapshot.session, customer: data.customer } });
  return data.customer;
}
export async function logoutCustomer() {
  await request("logout");
  update({ session: null, loading: false, error: "" });
}
