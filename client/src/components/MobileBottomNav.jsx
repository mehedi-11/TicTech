import { Link, useLocation } from 'react-router-dom';
import { FiGrid, FiHome, FiShoppingCart, FiUser } from 'react-icons/fi';
import { useAuthStore } from '../store/authStore.js';
import { useCartStore } from '../store/cartStore.js';

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const { isAuthenticated, openAuthModal } = useAuthStore();
  const cartCount = useCartStore((s) => s.getItemCount());

  const navItemClass = (active) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors duration-150 ${
      active ? 'text-accent' : 'text-gray-600 hover:text-navy'
    }`;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-gray-200 bg-white md:hidden"
    >
      <Link to="/" className={navItemClass(pathname === '/')}>
        <FiHome className="h-5 w-5" />
        <span>Home</span>
      </Link>

      <Link to="/categories" className={navItemClass(pathname === '/categories')}>
        <FiGrid className="h-5 w-5" />
        <span>Categories</span>
      </Link>

      <Link to="/cart" className={`relative ${navItemClass(pathname === '/cart')}`}>
        <div className="relative">
          <FiShoppingCart className="h-5 w-5" />
          {cartCount > 0 && (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-navy">
              {cartCount}
            </span>
          )}
        </div>
        <span>Cart</span>
      </Link>

      {isAuthenticated ? (
        <Link to="/account" className={navItemClass(pathname === '/account')}>
          <FiUser className="h-5 w-5" />
          <span>Account</span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className={navItemClass(false)}
        >
          <FiUser className="h-5 w-5" />
          <span>Account</span>
        </button>
      )}
    </nav>
  );
}
