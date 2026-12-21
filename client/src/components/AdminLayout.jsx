import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  FiArrowLeft,
  FiBarChart2,
  FiBox,
  FiCreditCard,
  FiGrid,
  FiImage,
  FiMenu,
  FiMessageSquare,
  FiPackage,
  FiSettings,
  FiTag,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { useAuthStore } from '../store/authStore.js';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: FiBarChart2, exact: true },
  { to: '/admin/products', label: 'Products', icon: FiBox },
  { to: '/admin/orders', label: 'Orders', icon: FiPackage },
  { to: '/admin/categories', label: 'Categories', icon: FiGrid },
  { to: '/admin/brands', label: 'Brands', icon: FiTag },
  { to: '/admin/banners', label: 'Banners', icon: FiImage },
  { to: '/admin/coupons', label: 'Coupons', icon: FiTag },
  { to: '/admin/customers', label: 'Customers', icon: FiUsers },
  { to: '/admin/reviews', label: 'Reviews', icon: FiMessageSquare },
  { to: '/admin/payment-methods', label: 'Payment Methods', icon: FiCreditCard },
  { to: '/admin/settings', label: 'Settings', icon: FiSettings },
];

export default function AdminLayout() {
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (link) =>
    link.exact ? pathname === link.to : pathname.startsWith(link.to);

  const navContent = (
    <div className="flex h-full flex-col bg-navy text-gray-200">
      <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3.5">
        <Link to="/admin" className="flex items-center gap-1.5">
          <span className="text-lg font-bold text-white">TicTech</span>
          <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-navy">
            ADMIN
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded p-1 text-gray-400 hover:text-white md:hidden"
          aria-label="Close sidebar"
        >
          <FiX className="h-5 w-5" />
        </button>
      </div>

      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain p-2.5 text-xs font-medium">
        {ADMIN_LINKS.map((link) => {
          const Icon = link.icon;
          const active = isActive(link);
          return (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-2.5 rounded px-3 py-2 transition-colors duration-150 ${
                active
                  ? 'bg-accent font-semibold text-navy'
                  : 'text-gray-300 hover:bg-navy-light hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-800 p-3">
        <Link
          to="/"
          className="flex items-center gap-2 rounded border border-gray-700 px-3 py-2 text-xs font-semibold text-gray-200 transition-colors duration-150 hover:bg-navy-light"
        >
          <FiArrowLeft className="h-4 w-4" />
          Back to Storefront
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-gray-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-56 shrink-0 md:block">{navContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-dvh w-60">{navContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded border border-gray-300 p-1.5 text-gray-700 md:hidden"
              aria-label="Open admin menu"
            >
              <FiMenu className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-gray-900">Admin Panel</span>
          </div>

          <div className="text-xs text-gray-600">
            Signed in as <strong className="text-navy">{user?.name}</strong>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
