import { useState } from 'react';
import { FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore.js';

export default function AuthModal() {
  const {
    isAuthModalOpen,
    authModalTab,
    closeAuthModal,
    setAuthModalTab,
    login,
    register,
  } = useAuthStore();

  const [submitting, setSubmitting] = useState(false);
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  if (!isAuthModalOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(loginForm);
      toast.success('Signed in to TicTech');
      setLoginForm({ identifier: '', password: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(registerForm);
      toast.success('Account created successfully');
      setRegisterForm({ name: '', email: '', phone: '', password: '' });
    } catch (error) {
      const apiErr = error.response?.data;
      const firstFieldErr = apiErr?.errors
        ? Object.values(apiErr.errors).flat()[0]
        : null;
      toast.error(firstFieldErr || apiErr?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
    >
      <div className="animate-scale-in w-full max-w-md rounded-md border border-gray-300 bg-white shadow-md">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-bold tracking-tight text-navy">TicTech</span>
            <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-navy">
              BD
            </span>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="rounded p-1 text-gray-500 transition-colors duration-150 hover:bg-gray-100 hover:text-gray-900"
            aria-label="Close modal"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-gray-200 bg-gray-50 text-sm font-medium">
          <button
            type="button"
            onClick={() => setAuthModalTab('login')}
            className={`py-2.5 transition-colors duration-150 ${
              authModalTab === 'login'
                ? 'border-b-2 border-accent bg-white text-navy font-semibold'
                : 'text-gray-600 hover:text-navy'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setAuthModalTab('register')}
            className={`py-2.5 transition-colors duration-150 ${
              authModalTab === 'register'
                ? 'border-b-2 border-accent bg-white text-navy font-semibold'
                : 'text-gray-600 hover:text-navy'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Forms */}
        <div className="p-5">
          {authModalTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Email or Mobile Number (01XXXXXXXXX)
                </label>
                <input
                  type="text"
                  required
                  value={loginForm.identifier}
                  onChange={(e) =>
                    setLoginForm((prev) => ({ ...prev, identifier: e.target.value }))
                  }
                  placeholder="you@example.com or 01712345678"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) =>
                    setLoginForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="Enter your password"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-accent px-4 py-2.5 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>

              {import.meta.env.VITE_DEMO_MODE === 'true' && (
                <div className="space-y-2 border-t border-gray-200 pt-3">
                  <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Quick Demo Access (No Backend Needed)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await login({ identifier: 'rahim@example.com', password: 'demo' });
                        toast.success('Signed in as Demo Customer');
                      }}
                      className="rounded border border-gray-300 bg-gray-50 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-100"
                    >
                      Demo Customer
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await login({ identifier: 'admin@electro.com', password: 'demo' });
                        toast.success('Signed in as Demo Admin');
                      }}
                      className="rounded border border-navy bg-navy py-2 text-xs font-semibold text-white hover:bg-navy-light"
                    >
                      Demo Admin
                    </button>
                  </div>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={registerForm.name}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Rahim Ahmed"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={registerForm.email}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="rahim@example.com"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Bangladeshi Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  pattern="^01[3-9][0-9]{8}$"
                  title="Enter 11-digit Bangladeshi number starting with 01 (e.g. 01712345678)"
                  value={registerForm.phone}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="01712345678"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={registerForm.password}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="At least 6 characters"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-accent px-4 py-2.5 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
              >
                {submitting ? 'Creating account...' : 'Create TicTech Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
