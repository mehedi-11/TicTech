import { Outlet } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import MobileBottomNav from './MobileBottomNav.jsx';
import AuthModal from './AuthModal.jsx';
import CartDrawer from './CartDrawer.jsx';
import CompareBar from './CompareBar.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-gray-900">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-20 md:px-4 md:pb-6">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
      <WhatsAppButton />
      <CompareBar />
      <CartDrawer />
      <AuthModal />
    </div>
  );
}
