import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiMapPin, FiPlus, FiTag, FiTruck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { useCartStore } from '../store/cartStore.js';
import { useAuthStore } from '../store/authStore.js';
import { formatBDT } from '../utils/currency.js';

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    items,
    coupon,
    setCoupon,
    clearCoupon,
    getSubtotal,
    fetchCart,
  } = useCartStore();

  const [locations, setLocations] = useState([]);
  const [deliveryFees, setDeliveryFees] = useState({ insideDhaka: 60, outsideDhaka: 120 });
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [loadingInit, setLoadingInit] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);

  const [newAddress, setNewAddress] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    division: '',
    district: '',
    upazila: '',
    streetAddress: '',
    postalCode: '',
  });
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [manualMethods, setManualMethods] = useState([]);
  const [selectedManualId, setSelectedManualId] = useState(null);
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [couponCode, setCouponCode] = useState(coupon?.code || '');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/locations'),
      api.get('/addresses'),
      api.get('/payment/manual-methods'),
      fetchCart(),
    ])
      .then(([locRes, addrRes, payRes]) => {
        if (!active) return;
        setLocations(locRes.data.locations || []);
        setDeliveryFees(
          locRes.data.deliveryFees || { insideDhaka: 60, outsideDhaka: 120 }
        );
        const mMethods = payRes.data.methods || [];
        setManualMethods(mMethods);
        if (mMethods.length > 0) setSelectedManualId(mMethods[0].id);
        const saved = addrRes.data.addresses || [];
        setAddresses(saved);
        if (saved.length > 0) {
          setSelectedAddressId(saved[0].id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => {
        if (active) setUseNewAddress(true);
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });

    return () => {
      active = false;
    };
  }, [fetchCart]);

  // Cascading Division -> District -> Upazila options
  const divisions = useMemo(
    () => [...new Set(locations.map((l) => l.division))],
    [locations]
  );

  const districts = useMemo(
    () => [
      ...new Set(
        locations
          .filter((l) => l.division === newAddress.division)
          .map((l) => l.district)
      ),
    ],
    [locations, newAddress.division]
  );

  const upazilas = useMemo(
    () =>
      locations
        .filter(
          (l) =>
            l.division === newAddress.division &&
            l.district === newAddress.district
        )
        .map((l) => l.upazila),
    [locations, newAddress.division, newAddress.district]
  );

  const activeDistrict = useMemo(() => {
    if (!useNewAddress && selectedAddressId) {
      const found = addresses.find((a) => a.id === selectedAddressId);
      return found?.district || '';
    }
    return newAddress.district;
  }, [useNewAddress, selectedAddressId, addresses, newAddress.district]);

  const subtotal = getSubtotal();
  const discountAmount = coupon ? Math.min(coupon.discountAmount, subtotal) : 0;
  const shippingFee = activeDistrict
    ? activeDistrict.trim().toLowerCase() === 'dhaka'
      ? deliveryFees.insideDhaka
      : deliveryFees.outsideDhaka
    : deliveryFees.outsideDhaka;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponCode.trim(),
        subtotal,
      });
      setCoupon({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
      });
      toast.success(`Coupon ${data.coupon.code} applied`);
    } catch (error) {
      clearCoupon();
      toast.error(error.response?.data?.message || 'Invalid coupon code');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    if (useNewAddress) {
      if (!BD_PHONE_REGEX.test(newAddress.phone.trim())) {
        toast.error('Enter a valid Bangladeshi phone number (01XXXXXXXXX)');
        return;
      }
      if (
        !newAddress.fullName.trim() ||
        !newAddress.division ||
        !newAddress.district ||
        !newAddress.upazila ||
        !newAddress.streetAddress.trim()
      ) {
        toast.error('Please complete all required shipping address fields');
        return;
      }
    } else if (!selectedAddressId) {
      toast.error('Please select or add a delivery address');
      return;
    }

    const selectedManual = manualMethods.find((m) => m.id === selectedManualId);
    if (paymentMethod === 'manual') {
      if (!selectedManual || !senderNumber.trim() || !trxId.trim()) {
        toast.error('Please enter your sender number and Transaction ID (TrxID)');
        return;
      }
    }

    setPlacingOrder(true);
    try {
      const payload = {
        paymentMethod,
        ...(paymentMethod === 'manual' && selectedManual
          ? {
              manualPayment: {
                providerName: `${selectedManual.provider_name} (${selectedManual.account_number})`,
                senderNumber: senderNumber.trim(),
                trxId: trxId.trim(),
              },
            }
          : {}),
        couponCode: coupon?.code || '',
        notes,
        ...(useNewAddress
          ? { shippingAddress: newAddress, saveAddress }
          : { addressId: selectedAddressId }),
      };

      const { data } = await api.post('/orders', payload);
      clearCoupon();
      await fetchCart();

      if (paymentMethod === 'sslcommerz') {
        const payRes = await api.post('/payment/sslcommerz/init', {
          orderNumber: data.order.order_number,
        });
        window.location.href = payRes.data.gatewayUrl;
        return;
      }

      toast.success('Order placed successfully!');
      navigate(`/order-success/${data.order.order_number}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
        Loading checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <section className="rounded border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-lg font-bold text-gray-900">Your Cart is Empty</h1>
        <p className="mt-1 text-xs text-gray-500">
          Add electronics to your cart before proceeding to checkout.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block rounded bg-accent px-5 py-2.5 text-xs font-semibold text-navy"
        >
          Back to Shop
        </Link>
      </section>
    );
  }

  return (
    <form onSubmit={handlePlaceOrder} className="space-y-4">
      <h1 className="text-lg font-bold text-gray-900 md:text-xl">Checkout</h1>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left: Shipping Address & Payment Method */}
        <div className="space-y-4 lg:col-span-8">
          {/* Delivery Address */}
          <section className="rounded border border-gray-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <FiMapPin className="h-4 w-4 text-accent-hover" />
                <span>1. Delivery Address</span>
              </div>

              {addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUseNewAddress((prev) => !prev)}
                  className="flex items-center gap-1 text-xs font-semibold text-accent-hover hover:underline"
                >
                  <FiPlus className="h-3.5 w-3.5" />
                  {useNewAddress ? 'Use Saved Address' : 'Add New Address'}
                </button>
              )}
            </div>

            {!useNewAddress && addresses.length > 0 ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const active = selectedAddressId === addr.id;
                  return (
                    <label
                      key={addr.id}
                      className={`cursor-pointer rounded border p-3 text-xs transition-colors duration-150 ${
                        active
                          ? 'border-accent bg-amber-50'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={active}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-0.5 accent-accent"
                        />
                        <div>
                          <div className="font-bold text-gray-900">{addr.full_name}</div>
                          <div className="text-gray-600">{addr.phone}</div>
                          <div className="mt-1 text-gray-700">
                            {addr.street_address}, {addr.upazila}, {addr.district},{' '}
                            {addr.division}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddress.fullName}
                    onChange={(e) =>
                      setNewAddress((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="w-full rounded border border-gray-300 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Phone Number (01XXXXXXXXX) *
                  </label>
                  <input
                    type="tel"
                    required
                    pattern="^01[3-9][0-9]{8}$"
                    title="Enter 11-digit Bangladeshi phone number (01XXXXXXXXX)"
                    value={newAddress.phone}
                    onChange={(e) =>
                      setNewAddress((p) => ({ ...p, phone: e.target.value }))
                    }
                    placeholder="01712345678"
                    className="w-full rounded border border-gray-300 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Division *
                  </label>
                  <select
                    required
                    value={newAddress.division}
                    onChange={(e) =>
                      setNewAddress((p) => ({
                        ...p,
                        division: e.target.value,
                        district: '',
                        upazila: '',
                      }))
                    }
                    className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  >
                    <option value="">Select Division</option>
                    {divisions.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    District *
                  </label>
                  <select
                    required
                    disabled={!newAddress.division}
                    value={newAddress.district}
                    onChange={(e) =>
                      setNewAddress((p) => ({
                        ...p,
                        district: e.target.value,
                        upazila: '',
                      }))
                    }
                    className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none disabled:bg-gray-100"
                  >
                    <option value="">Select District</option>
                    {districts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Upazila / Thana *
                  </label>
                  <select
                    required
                    disabled={!newAddress.district}
                    value={newAddress.upazila}
                    onChange={(e) =>
                      setNewAddress((p) => ({ ...p, upazila: e.target.value }))
                    }
                    className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none disabled:bg-gray-100"
                  >
                    <option value="">Select Upazila / Thana</option>
                    {upazilas.map((upz) => (
                      <option key={upz} value={upz}>
                        {upz}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Postal Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={newAddress.postalCode}
                    onChange={(e) =>
                      setNewAddress((p) => ({ ...p, postalCode: e.target.value }))
                    }
                    placeholder="e.g. 1205"
                    className="w-full rounded border border-gray-300 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Street Address / House &amp; Road *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    value={newAddress.streetAddress}
                    onChange={(e) =>
                      setNewAddress((p) => ({ ...p, streetAddress: e.target.value }))
                    }
                    placeholder="House #12, Road #4, Block B..."
                    className="w-full rounded border border-gray-300 px-3 py-2 text-xs focus:border-accent focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="rounded border-gray-300 accent-accent"
                  />
                  <span>Save this address to my account</span>
                </label>
              </div>
            )}
          </section>

          {/* Payment Method */}
          <section className="rounded border border-gray-200 bg-white p-4">
            <div className="mb-3 flex items-center gap-2 border-b border-gray-200 pb-2.5 text-sm font-bold text-gray-900">
              <FiTruck className="h-4 w-4 text-accent-hover" />
              <span>2. Payment Method</span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded border p-3 text-xs transition-colors duration-150 ${
                  paymentMethod === 'cod'
                    ? 'border-accent bg-amber-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-0.5 accent-accent"
                />
                <div>
                  <div className="font-bold text-navy">Cash on Delivery (COD)</div>
                  <div className="mt-0.5 text-gray-600">
                    Pay in cash (BDT) when your electronics order arrives.
                  </div>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded border p-3 text-xs transition-colors duration-150 ${
                  paymentMethod === 'sslcommerz'
                    ? 'border-accent bg-amber-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'sslcommerz'}
                  onChange={() => setPaymentMethod('sslcommerz')}
                  className="mt-0.5 accent-accent"
                />
                <div>
                  <div className="font-bold text-navy">
                    SSLCommerz (bKash, Nagad, Rocket, Cards)
                  </div>
                  <div className="mt-0.5 text-gray-600">
                    Pay securely online via mobile banking or Visa/Mastercard.
                  </div>
                </div>
              </label>

              {manualMethods.length > 0 && (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded border p-3 text-xs transition-colors duration-150 sm:col-span-2 ${
                    paymentMethod === 'manual'
                      ? 'border-accent bg-amber-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'manual'}
                    onChange={() => setPaymentMethod('manual')}
                    className="mt-0.5 accent-accent"
                  />
                  <div>
                    <div className="font-bold text-navy">
                      Manual Mobile Banking / Bank Transfer (Send Money)
                    </div>
                    <div className="mt-0.5 text-gray-600">
                      Send payment directly to our bKash, Nagad, Rocket, or Bank account and submit TrxID.
                    </div>
                  </div>
                </label>
              )}
            </div>

            {paymentMethod === 'manual' && manualMethods.length > 0 && (
              <div className="mt-3 space-y-3 rounded border border-gray-200 bg-gray-50 p-3 text-xs">
                <div>
                  <div className="mb-1.5 font-bold text-gray-800">Select Account to Pay:</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {manualMethods.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedManualId(m.id)}
                        className={`rounded border p-2.5 text-left transition-colors duration-150 ${
                          selectedManualId === m.id
                            ? 'border-navy bg-white font-semibold'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <div className="font-bold text-navy">
                          {m.provider_name} ({m.account_type})
                        </div>
                        <div className="mt-0.5 font-mono text-gray-800">{m.account_number}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {manualMethods.find((m) => m.id === selectedManualId)?.instructions && (
                  <div className="rounded border border-amber-200 bg-amber-50 p-2 text-amber-900">
                    {manualMethods.find((m) => m.id === selectedManualId).instructions}
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">
                      Your Sender Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">
                      Transaction ID (TrxID) *
                    </label>
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="e.g. 9A7B6C5D4E"
                      className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Order Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any delivery instructions..."
                className="w-full rounded border border-gray-300 p-2 text-xs focus:border-accent focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="space-y-4 rounded border border-gray-200 bg-white p-4 lg:col-span-4">
          <h2 className="border-b border-gray-200 pb-2.5 text-base font-bold text-gray-900">
            Order Summary
          </h2>

          <ul className="max-h-48 divide-y divide-gray-100 overflow-y-auto text-xs">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <div className="truncate font-medium text-gray-900">{item.name}</div>
                  <div className="text-gray-500">Qty: {item.quantity}</div>
                </div>
                <span className="shrink-0 font-semibold text-navy">
                  {formatBDT((item.unitPrice ?? item.price) * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {/* Coupon */}
          <div className="border-t border-gray-200 pt-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
              <FiTag className="h-3.5 w-3.5 text-accent-hover" />
              Coupon Code
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="TICTECH10"
                className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs uppercase focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                disabled={applyingCoupon}
                onClick={handleApplyCoupon}
                className="shrink-0 rounded border border-navy bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-light"
              >
                {applyingCoupon ? '...' : 'Apply'}
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-gray-200 pt-3 text-xs sm:text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-semibold text-gray-900">{formatBDT(subtotal)}</span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({coupon?.code})</span>
                <span className="font-semibold">-{formatBDT(discountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between text-gray-600">
              <span>
                Delivery Fee (
                {activeDistrict?.trim().toLowerCase() === 'dhaka'
                  ? 'Inside Dhaka'
                  : 'Outside Dhaka'}
                )
              </span>
              <span className="font-semibold text-gray-900">{formatBDT(shippingFee)}</span>
            </div>

            <div className="flex justify-between border-t border-gray-200 pt-2.5 text-base font-bold text-navy">
              <span>Total</span>
              <span>{formatBDT(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placingOrder}
            className="flex w-full items-center justify-center gap-2 rounded bg-accent py-2.5 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
          >
            <FiCheckCircle className="h-4 w-4" />
            {placingOrder
              ? paymentMethod === 'sslcommerz'
                ? 'Redirecting to SSLCommerz...'
                : 'Placing Order...'
              : paymentMethod === 'sslcommerz'
              ? `Pay Online (${formatBDT(total)})`
              : `Place Order (${formatBDT(total)})`}
          </button>
        </aside>
      </div>
    </form>
  );
}
