import { Link } from 'react-router-dom';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <footer className="bg-navy text-gray-300">
      <button
        type="button"
        onClick={scrollToTop}
        className="w-full border-b border-gray-700 bg-navy-light py-2.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-gray-700"
      >
        Back to top
      </button>

      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 text-xs md:grid-cols-4">
        <div>
          <h3 className="mb-2.5 text-sm font-semibold text-white">TicTech Bangladesh</h3>
          <p className="leading-relaxed text-gray-400">
            Authentic electronics delivered across all 8 divisions of Bangladesh.
          </p>
          <ul className="mt-2.5 space-y-1">
            <li>
              <Link to="/about" className="hover:text-white">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-white">
                FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-2.5 text-sm font-semibold text-white">Top Categories</h3>
          <ul className="space-y-1.5">
            <li>
              <Link to="/?category=mobile" className="hover:text-white">
                Mobile Phones
              </Link>
            </li>
            <li>
              <Link to="/?category=laptop" className="hover:text-white">
                Laptops
              </Link>
            </li>
            <li>
              <Link to="/?category=tv" className="hover:text-white">
                Smart TVs
              </Link>
            </li>
            <li>
              <Link to="/?category=audio" className="hover:text-white">
                Audio &amp; Headphones
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-2.5 text-sm font-semibold text-white">Customer Care</h3>
          <ul className="space-y-1.5">
            <li>
              <Link to="/track-order" className="hover:text-white">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link to="/wishlist" className="hover:text-white">
                Wishlist
              </Link>
            </li>
            <li>
              <Link to="/account" className="hover:text-white">
                Your Account
              </Link>
            </li>
            <li>
              <Link to="/?discount=true" className="hover:text-white">
                Deals of the Day
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-2.5 text-sm font-semibold text-white">Policies &amp; Payments</h3>
          <ul className="space-y-1.5 text-gray-400">
            <li>
              <Link to="/privacy-policy" className="hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/return-policy" className="hover:text-white">
                Return &amp; Refund Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-white">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>Currency: BDT &middot; COD &amp; SSLCommerz</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-400">
        &copy; {new Date().getFullYear()} TicTech. All rights reserved.
      </div>
    </footer>
  );
}
