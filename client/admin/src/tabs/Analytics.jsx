import React, { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { TrendingUp, Users, ShoppingBag, Percent, Loader2 } from "lucide-react";

import { fetchOrders, fetchCustomers, fetchProducts, isRealOrder, orderDate } from "../toolkit/adminDataSource";
import { eachDay, toISODate } from "../toolkit/reportData";

const NOT_AVAILABLE = "Data not available yet";

function formatUSD(amount) {
  return `$${Number(amount || 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function NotAvailablePanel({ title, children = NOT_AVAILABLE }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-admin-panel p-5 sm:p-6">
      <h2 className="mb-4 text-[15px] font-semibold text-gray-900">{title}</h2>
      <p className="py-16 text-center text-sm text-gray-400">{children}</p>
    </div>
  );
}

export default function Analytics() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [o, c, p] = await Promise.all([fetchOrders(), fetchCustomers(), fetchProducts()]);
        if (cancelled) return;
        setOrders(o);
        setCustomers(c);
        setProducts(p);
      } catch (error) {
        console.error(error);
        if (!cancelled) setLoadError("Couldn't load analytics data. Please refresh and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const realOrders = useMemo(() => orders.filter(isRealOrder), [orders]);

  const aov = useMemo(() => {
    if (realOrders.length === 0) return null;
    const total = realOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    return total / realOrders.length;
  }, [realOrders]);

  const repeatCustomerRate = useMemo(() => {
    if (customers.length === 0) return null;
    const repeat = customers.filter((c) => Number(c.orders_count) > 1).length;
    return (repeat / customers.length) * 100;
  }, [customers]);

  const ordersSeries = useMemo(() => {
    if (realOrders.length === 0) return [];
    const to = toISODate(new Date());
    const from = toISODate(new Date(Date.now() - 29 * 24 * 60 * 60 * 1000));
    const countByDay = new Map();
    realOrders.forEach((order) => {
      const day = orderDate(order);
      countByDay.set(day, (countByDay.get(day) || 0) + 1);
    });
    return eachDay(from, to).map((day) => ({
      date: new Date(`${day}T00:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short" }),
      orders: countByDay.get(day) || 0,
    }));
  }, [realOrders]);

  // "Category" isn't a real field on products — only freeform tags are (see
  // ProductCard.jsx's filter sidebar). Revenue is attributed to every tag a
  // sold product carries, since that's the only real grouping available.
  const revenueByTag = useMemo(() => {
    const tagsByProduct = new Map(products.map((p) => [String(p.id), Array.isArray(p.tags) ? p.tags : []]));
    const totals = new Map();
    realOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const tags = tagsByProduct.get(String(item.product_id)) || [];
        tags.forEach((tag) => {
          totals.set(tag, (totals.get(tag) || 0) + Number(item.line_total || 0));
        });
      });
    });
    return [...totals.entries()]
      .map(([tag, revenue]) => ({ tag, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  }, [realOrders, products]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading analytics...
      </div>
    );
  }

  if (loadError) {
    return <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>;
  }

  const KPIS = [
    { label: "Conversion Rate", value: NOT_AVAILABLE, icon: Percent, unavailable: true },
    { label: "Avg. Order Value", value: aov == null ? NOT_AVAILABLE : formatUSD(aov), icon: TrendingUp, unavailable: aov == null },
    {
      label: "Repeat Customers",
      value: repeatCustomerRate == null ? NOT_AVAILABLE : `${repeatCustomerRate.toFixed(0)}%`,
      icon: Users,
      unavailable: repeatCustomerRate == null,
    },
    { label: "Cart Completion", value: NOT_AVAILABLE, icon: ShoppingBag, unavailable: true },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-gray-100 bg-admin-panel p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{kpi.label}</p>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50">
                <kpi.icon className="h-4 w-4 text-emerald-700" />
              </div>
            </div>
            <p className={`mt-3 text-2xl font-semibold ${kpi.unavailable ? "text-gray-400" : "text-gray-900"}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {ordersSeries.length === 0 ? (
          <NotAvailablePanel title="Orders Over Time">
            No confirmed orders yet — data not available yet.
          </NotAvailablePanel>
        ) : (
          <div className="rounded-2xl border border-gray-100 bg-admin-panel p-5 sm:p-6">
            <h2 className="text-[15px] font-semibold text-gray-900">Orders Over Time</h2>
            <p className="mb-4 text-xs text-gray-400">Visitor/traffic tracking isn't set up yet — this shows confirmed orders only.</p>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ordersSeries} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#24364b" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#9CA3AF" }} interval={4} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#9CA3AF" }} width={30} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="orders" stroke="#00e7e8" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {revenueByTag.length === 0 ? (
          <NotAvailablePanel title="Revenue by Tag">No confirmed orders yet — data not available yet.</NotAvailablePanel>
        ) : (
          <div className="rounded-2xl border border-gray-100 bg-admin-panel p-5 sm:p-6">
            <h2 className="mb-4 text-[15px] font-semibold text-gray-900">Revenue by Tag</h2>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByTag} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#24364b" />
                  <XAxis dataKey="tag" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#9CA3AF" }} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#9CA3AF" }} tickFormatter={(v) => `$${v / 1000}K`} width={44} />
                  <Tooltip formatter={(value) => formatUSD(value)} />
                  <Bar dataKey="revenue" fill="#00bfc7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
