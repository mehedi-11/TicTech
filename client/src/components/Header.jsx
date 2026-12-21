import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiHeart,
  FiLogOut,
  FiMenu,
  FiSearch,
  FiShoppingCart,
  FiUser,
  FiX,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { useAuthStore } from '../store/authStore.js';
import { useCartStore } from '../store/cartStore.js';
import { useWishlistStore } from '../store/wishlistStore.js';
import { formatBDT } from '../utils/currency.js';

const FALLBACK_CATEGORIES = [
  { name: 'Mobile', slug: 'mobile' },
  { name: 'Laptop', slug: 'laptop' },
  { name: 'TV', slug: 'tv' },
  { name: 'Camera', slug: 'camera' },
  { name: 'Audio', slug: 'audio' },
  { name: 'Smart Watch', slug: 'smart-watch' },
  { name: 'Accessories', slug: 'accessories' },
  { name: 'Home Appliances', slug: 'home-appliances' },
];

export default function Header() {
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal, logout } = useAuthStore();
  const cartItems = useCartStore((s) => s.items);
  const cartCount = useCartStore((s) => s.getItemCount());
  const cartSubtotal = useCartStore((s) => s.getSubtotal());
  const openCartDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);

  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [miniCartOpen, setMiniCartOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/categories')
      .then(({ data }) => {
        if (active && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      })
      .catch(() => {
        // Keep fallback categories if API is offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions(null);
      return undefined;
    }

    const timer = setTimeout(() => {
      api
        .get('/search/suggestions', { params: { q: trimmed } })
        .then(({ data }) => {
          setSuggestions(data.suggestions);
          setShowSuggestions(true);
        })
        .catch(() => {
          setSuggestions(null);
        });
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    navigate(`/${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleLogout = async () => {
    await logout();
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-navy text-white">
      {/* Main Header Row */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-3 py-2.5 md:flex-nowrap md:gap-4 md:px-4">
        {/* Left: Hamburger (mobile) + Logo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded p-1.5 text-white transition-colors duration-150 hover:bg-navy-light md:hidden"
            aria-label="Open menu"
          >
            <FiMenu className="h-6 w-6" />
          </button>

          <Link
            to="/"
            className="flex items-center gap-1.5 rounded px-1 py-0.5 transition-colors duration-150 hover:bg-navy-light"
          >
            <span className="text-xl font-bold tracking-tight text-white">TicTech</span>
            <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-navy">
              BD
            </span>
          </Link>
        </div>

        {/* Right Actions (shown on top row on mobile, end of row on desktop) */}
        <div className="ml-auto flex items-center gap-2 md:order-3 md:gap-4">
          {/* Account */}
          <div className="relative">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="flex items-center gap-1.5 rounded px-2 py-1.5 text-left text-xs transition-colors duration-150 hover:bg-navy-light"
              >
                <FiUser className="h-5 w-5 shrink-0" />
                <div className="hidden leading-tight md:block">
                  <div className="text-[11px] text-gray-300">Hello, {user?.name?.split(' ')[0]}</div>
                  <div className="font-semibold text-white">Account</div>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="flex items-center gap-1.5 rounded px-2 py-1.5 text-left text-xs transition-colors duration-150 hover:bg-navy-light"
              >
                <FiUser className="h-5 w-5 shrink-0" />
                <div className="hidden leading-tight md:block">
                  <div className="text-[11px] text-gray-300">Sign In</div>
                  <div className="font-semibold text-white">Account</div>
                </div>
              </button>
            )}

            {accountMenuOpen && isAuthenticated && (
              <div className="animate-scale-in absolute right-0 mt-1 w-48 rounded border border-gray-200 bg-white py-1 text-sm text-gray-800 shadow-md">
                <Link
                  to="/account"
                  onClick={() => setAccountMenuOpen(false)}
                  className="block px-3.5 py-2 transition-colors duration-150 hover:bg-gray-100"
                >
                  My Profile
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setAccountMenuOpen(false)}
                  className="block px-3.5 py-2 transition-colors duration-150 hover:bg-gray-100"
                >
                  My Orders
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setAccountMenuOpen(false)}
                    className="block px-3.5 py-2 font-medium text-navy transition-colors duration-150 hover:bg-gray-100"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 border-t border-gray-200 px-3.5 py-2 text-left text-red-600 transition-colors duration-150 hover:bg-gray-100"
                >
                  <FiLogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Wishlist */}
          <Link
            to="/wishlist"
            className="relative flex items-center gap-1 rounded px-2 py-1.5 text-xs transition-colors duration-150 hover:bg-navy-light"
            aria-label="Wishlist"
          >
            <FiHeart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-navy">
                {wishlistCount}
              </span>
            )}
            <span className="hidden font-semibold md:inline">Wishlist</span>
          </Link>

          {/* Cart with Mini-Cart Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMiniCartOpen((prev) => !prev)}
              className="relative flex items-center gap-1.5 rounded px-2 py-1.5 text-xs transition-colors duration-150 hover:bg-navy-light"
              aria-label="Shopping Cart"
            >
              <div className="relative">
                <FiShoppingCart className="h-5 w-5" />
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-navy">
                  {cartCount}
                </span>
              </div>
              <span className="hidden font-semibold md:inline">Cart</span>
            </button>

            {miniCartOpen && (
              <div className="animate-scale-in absolute right-0 mt-1 w-72 rounded border border-gray-200 bg-white p-3 text-gray-900 shadow-md">
                <div className="mb-2 flex items-center justify-between border-b border-gray-200 pb-2 text-xs">
                  <span className="font-bold">Cart ({cartCount})</span>
                  <span className="font-bold text-navy">{formatBDT(cartSubtotal)}</span>
                </div>
                {cartItems.length === 0 ? (
                  <p className="py-3 text-center text-xs text-gray-500">
                    Your cart is empty
                  </p>
                ) : (
                  <ul className="max-h-48 divide-y divide-gray-100 overflow-y-auto text-xs">
                    {cartItems.slice(0, 4).map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                        <span className="truncate font-medium">{item.name}</span>
                        <span className="shrink-0 text-gray-600">
                          {item.quantity} × {formatBDT(item.unitPrice ?? item.price)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-gray-200 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMiniCartOpen(false);
                      openCartDrawer();
                    }}
                    className="rounded border border-gray-300 py-1.5 text-center text-xs font-semibold text-gray-800 hover:bg-gray-100"
                  >
                    Open Drawer
                  </button>
                  <Link
                    to="/cart"
                    onClick={() => setMiniCartOpen(false)}
                    className="rounded bg-accent py-1.5 text-center text-xs font-semibold text-navy hover:bg-accent-hover"
                  >
                    View Cart
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Big Search Bar with Category Dropdown */}
        <div className="relative w-full md:order-2 md:flex-1">
          <form
            onSubmit={handleSearchSubmit}
            className="flex h-10 w-full overflow-hidden rounded border border-gray-700 bg-white"
          >
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Select category"
              className="hidden border-r border-gray-300 bg-gray-100 px-2.5 text-xs font-medium text-gray-700 focus:outline-none sm:block"
            >
              <option value="">All</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => suggestions && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              placeholder="Search phones, laptops, TVs, brands..."
              className="w-full px-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none"
            />

            <button
              type="submit"
              aria-label="Search"
              className="flex items-center justify-center bg-accent px-4 text-navy transition-colors duration-150 hover:bg-accent-hover"
            >
              <FiSearch className="h-5 w-5" />
            </button>
          </form>

          {/* Search Autocomplete Dropdown */}
          {showSuggestions && suggestions && (
            <div className="animate-scale-in absolute left-0 right-0 top-11 z-40 rounded border border-gray-300 bg-white text-gray-900 shadow-md">
              {suggestions.products?.length > 0 ? (
                <ul className="divide-y divide-gray-100">
                  {suggestions.products.map((item) => (
                    <li key={item.id}>
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={() => setShowSuggestions(false)}
                        className="flex items-center justify-between px-3 py-2 text-sm transition-colors duration-150 hover:bg-gray-50"
                      >
                        <span className="truncate font-medium">
                          {item.name}{' '}
                          <span className="text-xs font-normal text-gray-500">
                            ({item.brand_name})
                          </span>
                        </span>
                        <span className="ml-3 shrink-0 text-xs font-semibold text-navy">
                          {formatBDT(item.discount_price || item.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-3 py-2.5 text-xs text-gray-500">
                  No matching products found.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Secondary Nav Bar: Top Categories */}
      <nav
        aria-label="Top categories"
        className="border-t border-gray-700 bg-navy-light text-xs text-gray-200"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-3 py-1.5 md:px-4">
          <Link
            to="/"
            className="shrink-0 rounded px-2.5 py-1 font-semibold text-white transition-colors duration-150 hover:bg-navy"
          >
            All Electronics
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/?category=${cat.slug}`}
              className="shrink-0 rounded px-2.5 py-1 transition-colors duration-150 hover:bg-navy hover:text-white"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile Hamburger Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="animate-fade-in fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="animate-slide-in-left relative z-10 flex h-dvh w-72 flex-col border-r border-gray-200 bg-white text-gray-900 shadow-md">
            <div className="flex shrink-0 items-center justify-between bg-navy px-4 py-3 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <FiUser className="h-4 w-4" />
                {isAuthenticated ? `Hello, ${user?.name}` : 'Welcome to TicTech'}
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded p-1 hover:bg-navy-light"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-10">
              <div className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                Categories
              </div>
              <ul className="space-y-0.5 text-sm">
                <li>
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded px-2.5 py-2 font-medium hover:bg-gray-100"
                  >
                    All Electronics
                  </Link>
                </li>
                {categories.map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      to={`/?category=${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded px-2.5 py-2 hover:bg-gray-100"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-4 border-t border-gray-200 pt-3">
                <div className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                  Account
                </div>
                {isAuthenticated ? (
                  <div className="space-y-1 text-sm">
                    <Link
                      to="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded px-2.5 py-2 hover:bg-gray-100"
                    >
                      My Profile
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded px-2.5 py-2 hover:bg-gray-100"
                    >
                      My Orders
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded px-2.5 py-2 hover:bg-gray-100"
                    >
                      Wishlist
                    </Link>
                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block rounded px-2.5 py-2 font-semibold text-navy hover:bg-gray-100"
                      >
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full rounded px-2.5 py-2 text-left text-red-600 hover:bg-gray-100"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2 px-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openAuthModal('login');
                      }}
                      className="flex-1 rounded bg-accent py-2 text-xs font-semibold text-navy"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openAuthModal('register');
                      }}
                      className="flex-1 rounded border border-gray-300 py-2 text-xs font-semibold text-gray-800"
                    >
                      Register
                    </button>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
