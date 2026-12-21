import { Link, Outlet, useLocation } from 'react-router-dom';
import { FiHeart, FiLock, FiMapPin, FiPackage, FiUser } from 'react-icons/fi';

const NAV_ITEMS = [
  { to: '/account', label: 'My Profile', icon: FiUser },
  { to: '/account/addresses', label: 'Saved Addresses', icon: FiMapPin },
  { to: '/orders', label: 'My Orders', icon: FiPackage },
  { to: '/account/wishlist', label: 'Wishlist', icon: FiHeart },
  { to: '/account/password', label: 'Change Password', icon: FiLock },
];

export default function AccountLayout() {
  const { pathname } = useLocation();

  const isActive = (to) => {
    if (to === '/orders') return pathname.startsWith('/orders');
    return pathname === to;
  };

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start">
      {/* Sidebar (Desktop) / Horizontal Nav (Mobile) */}
      <aside className="w-full shrink-0 rounded border border-gray-200 bg-white p-2 md:w-60 md:p-3">
        <div className="hidden px-2 pb-2 text-xs font-bold uppercase tracking-wider text-gray-500 md:block">
          My Account
        </div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex shrink-0 items-center gap-2 rounded px-3 py-2 text-xs font-semibold transition-colors duration-150 sm:text-sm ${
                  active
                    ? 'bg-amber-50 text-navy border border-accent'
                    : 'text-gray-700 hover:bg-gray-100 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 text-accent-hover" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Account Content */}
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
