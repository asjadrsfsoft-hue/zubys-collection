import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  ShoppingCart,
  Users,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import SEO from '../../components/common/SEO';
import StatCard from '../../components/dashboard/StatCard';
import { api } from '../../services/api';
import { formatPKR, formatDate, ORDER_STATUS_META } from '../../utils/format';

const CHART_COLORS = ['#981B32', '#202020', '#C58B43', '#2E6F5E', '#6B4C7A', '#8C6E58'];

function ChartEmpty({ title }) {
  return (
    <div className="h-64 flex flex-col items-center justify-center text-center bg-ivory/50 rounded-lg border border-dashed border-softgray px-6">
      <BarChart3 className="w-8 h-8 text-neutral-300 mb-2" />
      <p className="text-sm font-medium text-charcoal">{title}</p>
      <p className="text-xs text-neutral-500 mt-1 max-w-xs">
        Real analytics will populate automatically from SQLite as soon as customer orders are placed.
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period });
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      const res = await api.get(`/admin/dashboard?${params.toString()}`);
      setData(res);
    } catch (err) {
      console.error('Dashboard stats error:', err);
    } finally {
      setLoading(false);
    }
  }, [period, fromDate, toDate]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const kpis = data?.kpis || {
    totalRevenue: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    lowStockCount: 0,
  };
  const charts = data?.charts || {
    revenueSeries: [],
    monthlySales: [],
    orderStatusBreakdown: [],
    topSellingProducts: [],
    salesByCategory: [],
  };

  return (
    <>
      <SEO title="Admin Dashboard" />
      <div className="space-y-6">
        {/* Header & Period Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">
              Store Analytics Overview
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500">
              Live metrics computed directly from SQLite orders, customers, and inventory records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['all', 'daily', 'weekly', 'monthly', 'yearly'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPeriod(p);
                  setFromDate('');
                  setToDate('');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
                  period === p && !fromDate
                    ? 'bg-burgundy text-white'
                    : 'bg-white border border-softgray text-charcoal hover:border-burgundy'
                }`}
              >
                {p}
              </button>
            ))}
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-white border border-softgray rounded-lg px-2.5 py-1.5 text-xs"
              aria-label="From date"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-white border border-softgray rounded-lg px-2.5 py-1.5 text-xs"
              aria-label="To date"
            />
          </div>
        </div>

        {/* 8 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Revenue" value={kpis.totalRevenue} formattedValue={formatPKR} icon={Banknote} accent="burgundy" />
          <StatCard label="Total Orders" value={kpis.totalOrders} icon={ShoppingCart} accent="charcoal" />
          <StatCard label="Total Customers" value={kpis.totalCustomers} icon={Users} accent="sky" />
          <StatCard label="Total Products" value={kpis.totalProducts} icon={Package} accent="charcoal" />
          <StatCard label="Pending Orders" value={kpis.pendingOrders} icon={Clock} accent="amber" />
          <StatCard label="Completed Orders" value={kpis.completedOrders} icon={CheckCircle2} accent="emerald" />
          <StatCard label="Cancelled Orders" value={kpis.cancelledOrders} icon={XCircle} accent="rose" />
          <StatCard label="Low Stock Alerts" value={kpis.lowStockCount} icon={AlertTriangle} accent="amber" subtext="5 or fewer units" />
        </div>

        {/* Row 1 Charts: Revenue Line + Order Status Donut */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-softgray rounded-xl p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-4">
              Revenue Overview (PKR)
            </h2>
            {loading ? (
              <div className="h-64 bg-ivory animate-pulse rounded-lg" />
            ) : charts.revenueSeries.length === 0 ? (
              <ChartEmpty title="No revenue data yet" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.revenueSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E4" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(val) => formatPKR(val)} />
                    <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#981B32" strokeWidth={2.5} dot={{ r: 4, fill: '#981B32' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-softgray rounded-xl p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-4">
              Order Status Distribution
            </h2>
            {loading ? (
              <div className="h-64 bg-ivory animate-pulse rounded-lg" />
            ) : charts.orderStatusBreakdown.length === 0 ? (
              <ChartEmpty title="No orders recorded yet" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.orderStatusBreakdown}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {charts.orderStatusBreakdown.map((entry, idx) => (
                        <Cell key={entry.status} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Row 2 Charts: Monthly Sales + Top Products + Sales by Category */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-softgray rounded-xl p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-4">
              Monthly Sales (PKR)
            </h2>
            {charts.monthlySales.length === 0 ? (
              <ChartEmpty title="No monthly sales yet" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.monthlySales}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E4" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatPKR(val)} />
                    <Bar dataKey="revenue" name="Sales" fill="#981B32" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-softgray rounded-xl p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-4">
              Top Selling Products
            </h2>
            {charts.topSellingProducts.length === 0 ? (
              <ChartEmpty title="No product sales yet" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.topSellingProducts} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E4" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(val) => formatPKR(val)} />
                    <Bar dataKey="revenue" name="Revenue" fill="#202020" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-softgray rounded-xl p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-4">
              Sales by Category
            </h2>
            {charts.salesByCategory.length === 0 ? (
              <ChartEmpty title="No category sales yet" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.salesByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E4" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatPKR(val)} />
                    <Bar dataKey="revenue" name="Revenue" fill="#C58B43" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Tables: Recent Orders & Recent Customers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-softgray rounded-xl p-6 shadow-sm overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">Recent Orders</h2>
              <Link to="/admin/orders" className="text-xs font-semibold text-burgundy hover:underline">
                View All →
              </Link>
            </div>
            {!data?.recentOrders?.length ? (
              <p className="text-sm text-neutral-500 py-6 text-center">No customer orders placed yet.</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] uppercase tracking-wider text-neutral-400 border-b border-softgray">
                  <tr>
                    <th className="pb-2.5">Order #</th>
                    <th className="pb-2.5">Customer</th>
                    <th className="pb-2.5">Status</th>
                    <th className="pb-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-softgray">
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-ivory/60">
                      <td className="py-3 font-semibold text-charcoal">{o.orderNumber}</td>
                      <td className="py-3">
                        <p className="text-charcoal">{o.customerName}</p>
                        <p className="text-xs text-neutral-400">{o.city}</p>
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 text-[11px] font-semibold border rounded ${ORDER_STATUS_META[o.status]?.color || ''}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold">{formatPKR(o.grandTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-softgray rounded-xl p-6 shadow-sm overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">Recent Customers</h2>
              <Link to="/admin/customers" className="text-xs font-semibold text-burgundy hover:underline">
                Manage →
              </Link>
            </div>
            {!data?.recentCustomers?.length ? (
              <p className="text-sm text-neutral-500 py-6 text-center">No registered customers yet.</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] uppercase tracking-wider text-neutral-400 border-b border-softgray">
                  <tr>
                    <th className="pb-2.5">Customer</th>
                    <th className="pb-2.5">Joined</th>
                    <th className="pb-2.5 text-right">Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-softgray">
                  {data.recentCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-ivory/60">
                      <td className="py-3">
                        <p className="font-medium text-charcoal">{c.fullName}</p>
                        <p className="text-xs text-neutral-400">{c.email}</p>
                      </td>
                      <td className="py-3 text-xs text-neutral-500">{formatDate(c.createdAt)}</td>
                      <td className="py-3 text-right font-semibold">{c.orderCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
