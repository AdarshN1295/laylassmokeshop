import React, { useEffect, useMemo, useState } from "react";
import {
  ShoppingBag,
  Wallet,
  Users,
  Package,
  ChevronDown,
  CheckCircle2,
  Layers,
  Calendar,
  DollarSign,
  UserPlus,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { fetchOrders, fetchCustomers, fetchProducts, fetchLowStockAlerts, isRealOrder } from "../toolkit/adminDataSource";
import { eachDay, toISODate } from "../toolkit/reportData";

function formatUSD(amount) {
  return `$${Number(amount || 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function isThisMonth(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  return date.getUTCFullYear() === now.getUTCFullYear() && date.getUTCMonth() === now.getUTCMonth();
}

/* ------------------------------------------------------------------ */
/* Small presentational helpers                                        */
/* ------------------------------------------------------------------ */

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-admin-panel p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-start justify-between">
        <p className="text-sm text-gray-500">{label}</p>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50">
          <Icon className="h-4 w-4 text-emerald-700" strokeWidth={1.9} />
        </div>
      </div>
      <p className="mt-3 text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    confirmed: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    cancelled: "bg-red-50 text-red-600",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] || "bg-gray-100 text-gray-500"}`}>
      {status}
    </span>
  );
}

function CardShell({ title, action, children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-gray-100 bg-admin-panel p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6 ${className}`}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-gray-100 bg-admin-panel px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-gray-700">{label}</p>
      <p className="text-emerald-700">{formatUSD(payload[0].value)}</p>
    </div>
  );
}

function NotAvailable({ children = "Data not available yet" }) {
  return <p className="py-10 text-center text-sm text-gray-400">{children}</p>;
}

/* ------------------------------------------------------------------ */
/* Home tab                                                            */
/* ------------------------------------------------------------------ */

export default function Home() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true); setLoadError(null);
      const checked = async (label, request) => {
        try { return await request(); }
        catch(error) {
          const status=error.response?.status;
          const detail=error.response?.data?.message;
          throw new Error(`${label} could not load${status ? ` (HTTP ${status})` : ''}. ${status===404 ? 'The backend may be running an older version. Restart or deploy the matching backend.' : status===401 ? 'Your admin session has expired. Sign in again.' : detail || 'Check that the backend is running and try again.'}`);
        }
      };
      try {
        const [o, c, p, alerts] = await Promise.all([
          checked('Orders',fetchOrders),
          checked('Customers',fetchCustomers),
          checked('Products',fetchProducts),
          checked('Stock alerts',fetchLowStockAlerts),
        ]);
        if (cancelled) return;
        setOrders(o);
        setCustomers(c);
        setProducts(p);
        setLowStockAlerts(alerts);
      } catch (error) {
        console.error(error);
        if (!cancelled) setLoadError(error.message || "Unable to load dashboard data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [retry]);

  // Only 'confirmed' orders represent an actual sale — see isRealOrder.
  const realOrders = useMemo(() => orders.filter(isRealOrder), [orders]);
  const activeProducts = useMemo(() => products.filter((p) => p.status === "active"), [products]);

  const totalRevenue = useMemo(
    () => realOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
    [realOrders]
  );

  const salesSeries = useMemo(() => {
    if (realOrders.length === 0) return [];
    const to = toISODate(new Date());
    const from = toISODate(new Date(Date.now() - 29 * 24 * 60 * 60 * 1000));
    const revenueByDay = new Map();
    realOrders.forEach((order) => {
      const day = String(order.created_at || "").slice(0, 10);
      revenueByDay.set(day, (revenueByDay.get(day) || 0) + Number(order.total_amount || 0));
    });
    return eachDay(from, to).map((day) => ({
      date: new Date(`${day}T00:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short" }),
      revenue: revenueByDay.get(day) || 0,
    }));
  }, [realOrders]);

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5),
    [orders]
  );

  const topProducts = useMemo(() => {
    const byProduct = new Map();
    realOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const existing = byProduct.get(item.product_id) || {
          name: item.title,
          revenue: 0,
          units: 0,
        };
        existing.revenue += Number(item.line_total || 0);
        existing.units += Number(item.quantity || 0);
        byProduct.set(item.product_id, existing);
      });
    });
    return [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 4);
  }, [realOrders]);

  const ordersThisMonth = useMemo(() => realOrders.filter((o) => isThisMonth(o.created_at)), [realOrders]);
  const revenueThisMonth = useMemo(
    () => ordersThisMonth.reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
    [ordersThisMonth]
  );
  const customersThisMonth = useMemo(
    () => customers.filter((c) => isThisMonth(c.created_at)).length,
    [customers]
  );

  const STORE_SUMMARY = [
    { icon: CheckCircle2, label: "Store Status", value: "Active", badge: true },
    { icon: Layers, label: "Active Theme", value: "Data not available yet" },
    { icon: Calendar, label: "Orders This Month", value: String(ordersThisMonth.length) },
    { icon: DollarSign, label: "Revenue This Month", value: formatUSD(revenueThisMonth) },
    { icon: UserPlus, label: "New Customers This Month", value: String(customersThisMonth) },
    { icon: AlertTriangle, label: "Low Stock Alerts", value: String(lowStockAlerts.length) },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading dashboard...
      </div>
    );
  }

  if (loadError) {
    return <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"><p>{loadError}</p><button type="button" onClick={()=>setRetry(value=>value+1)} className="mt-3 rounded-lg border border-red-200 px-4 py-2 font-medium">Retry dashboard</button></div>;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Orders" value={realOrders.length} icon={ShoppingBag} />
        <StatCard label="Total Revenue" value={formatUSD(totalRevenue)} icon={Wallet} />
        <StatCard label="Total Customers" value={customers.length} icon={Users} />
        <StatCard label="Total Products" value={activeProducts.length} icon={Package} />
      </div>

      {/* Sales overview + Recent orders */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <CardShell
          className="xl:col-span-2"
          title="Sales Overview"
          action={
            <span className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600">
              Last 30 days
              <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
            </span>
          }
        >
          {salesSeries.length === 0 ? (
            <NotAvailable>No confirmed orders yet — data not available yet.</NotAvailable>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesSeries} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00bfc7" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#00bfc7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#24364b" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#9CA3AF" }}
                    interval={4}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#9CA3AF" }}
                    tickFormatter={(v) => `$${v / 1000}K`}
                    width={48}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="revenue" stroke="#00e7e8" strokeWidth={2.5} fill="url(#salesFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardShell>

        <CardShell title="Recent Orders">
          {recentOrders.length === 0 ? (
            <NotAvailable />
          ) : (
            <ul className="flex flex-col divide-y divide-gray-50">
              {recentOrders.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-800">{order.order_number}</p>
                    <p className="truncate text-xs text-gray-400">{order.customer_name || "—"}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-medium text-gray-800">{formatUSD(order.total_amount)}</span>
                    <StatusBadge status={order.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardShell>
      </div>

      {/* Top selling products + Store summary */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <CardShell className="xl:col-span-2" title="Top Selling Products">
          {topProducts.length === 0 ? (
            <NotAvailable />
          ) : (
            <ul className="flex flex-col divide-y divide-gray-50">
              {topProducts.map((product) => (
                <li key={product.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-800">{product.name}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-medium text-gray-800">{formatUSD(product.revenue)}</p>
                    <p className="text-xs text-gray-400">{product.units} units</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardShell>

        <CardShell title="Store Summary">
          <ul className="flex flex-col divide-y divide-gray-50">
            {STORE_SUMMARY.map((row) => {
              const Icon = row.icon;
              const unavailable = row.value === "Data not available yet";
              return (
                <li key={row.label} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex items-center gap-2.5 text-sm text-gray-600">
                    <Icon className="h-4 w-4 text-gray-400" strokeWidth={1.9} />
                    {row.label}
                  </span>
                  {row.badge ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                      {row.value}
                    </span>
                  ) : (
                    <span className={`text-sm font-medium ${unavailable ? "text-gray-400" : "text-gray-800"}`}>
                      {row.value}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </CardShell>
      </div>
    </div>
  );
}
