import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout.jsx';
import AnalyticsScripts from './components/AnalyticsScripts.jsx';
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import { useAuthStore } from './store/authStore.js';

// Code-split secondary, account, checkout, and admin pages
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage.jsx'));
const CatalogLandingPage = lazy(() => import('./pages/CatalogLandingPage.jsx'));
const ComparePage = lazy(() => import('./pages/ComparePage.jsx'));
const TrackOrderPage = lazy(() => import('./pages/TrackOrderPage.jsx'));
const CartPage = lazy(() => import('./pages/CartPage.jsx'));
const WishlistPage = lazy(() => import('./pages/WishlistPage.jsx'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage.jsx'));
const OrderSuccessPage = lazy(() => import('./pages/OrderSuccessPage.jsx'));
const PaymentFailedPage = lazy(() => import('./pages/PaymentFailedPage.jsx'));
const StaticPage = lazy(() => import('./pages/StaticPage.jsx'));
const AccountLayout = lazy(() => import('./components/AccountLayout.jsx'));
const AccountProfilePage = lazy(() => import('./pages/AccountProfilePage.jsx'));
const AccountAddressesPage = lazy(() => import('./pages/AccountAddressesPage.jsx'));
const ChangePasswordPage = lazy(() => import('./pages/ChangePasswordPage.jsx'));
const OrdersPage = lazy(() => import('./pages/OrdersPage.jsx'));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage.jsx'));
const AdminLayout = lazy(() => import('./components/AdminLayout.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage.jsx'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage.jsx'));
const AdminCatalogCrudPage = lazy(() => import('./pages/admin/AdminCatalogCrudPage.jsx'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage.jsx'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage.jsx'));
const AdminPaymentMethodsPage = lazy(() => import('./pages/admin/AdminPaymentMethodsPage.jsx'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage.jsx'));

const PageLoader = () => (
  <div className="min-h-[40vh] flex items-center justify-center text-xs text-gray-500">
    Loading...
  </div>
);

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  useEffect(() => {
    fetchMe();
    const onUnauthorized = () => clearAuth();
    window.addEventListener('tictech:unauthorized', onUnauthorized);
    return () => window.removeEventListener('tictech:unauthorized', onUnauthorized);
  }, [fetchMe, clearAuth]);

  return (
    <HelmetProvider>
      <BrowserRouter>
        <AnalyticsScripts />
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3000,
            style: {
              borderRadius: '6px',
              border: '1px solid #E5E7EB',
              fontSize: '13px',
            },
          }}
        />

        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<HomePage />} />
              <Route path="/product/:slug" element={<ProductDetailPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/categories" element={<HomePage />} />
              <Route path="/category/:slug" element={<CatalogLandingPage mode="category" />} />
              <Route path="/brand/:slug" element={<CatalogLandingPage mode="brand" />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />

              {/* Static Informational & Policy Pages */}
              <Route path="/about" element={<StaticPage pageKey="about" />} />
              <Route path="/contact" element={<StaticPage pageKey="contact" />} />
              <Route path="/privacy-policy" element={<StaticPage pageKey="privacy" />} />
              <Route path="/return-policy" element={<StaticPage pageKey="returns" />} />
              <Route path="/terms" element={<StaticPage pageKey="terms" />} />
              <Route path="/faq" element={<StaticPage pageKey="faq" />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-success/:orderNumber" element={<OrderSuccessPage />} />
                <Route path="/payment-failed/:orderNumber" element={<PaymentFailedPage />} />
                <Route element={<AccountLayout />}>
                  <Route path="/account" element={<AccountProfilePage />} />
                  <Route path="/account/addresses" element={<AccountAddressesPage />} />
                  <Route path="/account/wishlist" element={<WishlistPage />} />
                  <Route path="/account/password" element={<ChangePasswordPage />} />
                  <Route path="/orders" element={<OrdersPage />} />
                  <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
                </Route>
              </Route>
            </Route>

            {/* Admin Panel (Separate Layout) */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route
                  path="categories"
                  element={<AdminCatalogCrudPage resourceType="categories" />}
                />
                <Route
                  path="brands"
                  element={<AdminCatalogCrudPage resourceType="brands" />}
                />
                <Route
                  path="banners"
                  element={<AdminCatalogCrudPage resourceType="banners" />}
                />
                <Route
                  path="coupons"
                  element={<AdminCatalogCrudPage resourceType="coupons" />}
                />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="payment-methods" element={<AdminPaymentMethodsPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </HelmetProvider>
  );
}
