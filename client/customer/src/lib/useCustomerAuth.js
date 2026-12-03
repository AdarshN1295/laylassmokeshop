import { useSyncExternalStore } from "react";
import { subscribeAuth, getAuthSnapshot } from "./customerAuth.js";
export function useCustomerAuth() { return useSyncExternalStore(subscribeAuth, getAuthSnapshot); }
