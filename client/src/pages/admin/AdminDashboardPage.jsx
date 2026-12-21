import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/axios.js';
import { formatBDT } from '../../utils/currency.js';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/dashboard')
      .then(({ data }) => {
        if (active) setStats(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
        Loading dashboard...
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-red-600">
        Could not load dashboard metrics.
      </div>
    );
  }

  const maxRev = Math.max(
    1,
    ...(stats.revenueLast30Days || []).map((d) => d.revenue)
  );

  return (
    <div className="space-y-5">
      <h1 className="text-lg font-bold text-gray-900 md:text-xl">Dashboard Overview</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-gray-200 bg-white p-4">
          <div className="text-xs font-medium text-gray-500">Total Sales</div>
          <div className="mt-1 text-xl font-bold text-navy">
            {formatBDT(stats.totalSales)}
          </div>
        </div>

        <div className="rounded border border-gray-200 bg-white p-4">
          <div className="text-xs font-medium text-gray-500">Orders Today</div>
          <div className="mt-1 text-xl font-bold text-navy">{stats.ordersToday}</div>
        </div>

        <div className="rounded border border-gray-200 bg-white p-4">
          <div className="text-xs font-medium text-gray-500">Pending Orders</div>
          <div className="mt-1 text-xl font-bold text-accent-hover">
            {stats.pendingOrders}
          </div>
        </div>

        <div className="rounded border border-gray-200 bg-white p-4">
          <div className="text-xs font-medium text-gray-500">Low Stock Alerts (&le;10)</div>
          <div className="mt-1 text-xl font-bold text-red-600">
            {stats.lowStockCount}
          </div>
        </div>
      </div>

      {/* Revenue Chart (Last 30 Days) */}
      <section className="rounded border border-gray-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">
            Revenue — Last 30 Days (BDT)
          </h2>
          <span className="text-xs text-gray-500">Daily totals</span>
        </div>

        <div className="flex h-44 items-end gap-1 border-b border-l border-gray-200 px-2 pt-4">
          {(stats.revenueLast30Days || []).map((day) => {
            const heightPct = Math.max(2, Math.round((day.revenue / maxRev) * 100));
            return (
              <div
                key={day.date}
                title={`${day.date}: ${formatBDT(day.revenue)} (${day.orders} orders)`}
                className="group relative flex flex-1 flex-col items-center justify-end h-full"
              >
                <div
                  style={{ height: `${day.revenue > 0 ? heightPct : 2}%` }}
                  className={`w-full rounded-t transition-colors duration-150 ${
                    day.revenue > 0
                      ? 'bg-accent hover:bg-accent-hover'
                      : 'bg-gray-200'
                  }`}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-gray-500">
          <span>{stats.revenueLast30Days?.[0]?.date}</span>
          <span>{stats.revenueLast30Days?.[stats.revenueLast30Days.length - 1]?.date}</span>
        </div>
      </section>

      {/* Low Stock & Top Selling */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded border border-gray-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">Low Stock Alerts</h2>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-accent-hover hover:underline"
            >
              Manage Stock
            </Link>
          </div>
          {stats.lowStockProducts?.length === 0 ? (
            <p className="text-xs text-gray-500">All active products have healthy stock.</p>
          ) : (
            <ul className="divide-y divide-gray-200 text-xs">
              {stats.lowStockProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold text-gray-900">{p.name}</div>
                    <div className="text-gray-500">SKU: {p.sku}</div>
                  </div>
                  <span className="rounded bg-red-50 px-2 py-0.5 font-bold text-red-700">
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-bold text-gray-900">Top Selling Products</h2>
          {stats.topSellingProducts?.length === 0 ? (
            <p className="text-xs text-gray-500">No sales recorded yet.</p>
          ) : (
            <ul className="divide-y divide-gray-200 text-xs">
              {stats.topSellingProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-semibold text-gray-900">{p.name}</div>
                    <div className="text-gray-500">{p.units_sold} units sold</div>
                  </div>
                  <span className="font-bold text-navy">
                    {formatBDT(p.total_revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
