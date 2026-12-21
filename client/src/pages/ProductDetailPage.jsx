import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  FiBarChart2,
  FiCheckCircle,
  FiHeart,
  FiShield,
  FiShoppingCart,
  FiTruck,
  FiZoomIn,
} from 'react-icons/fi';
import { FaHeart, FaStar } from 'react-icons/fa';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { formatBDT } from '../utils/currency.js';
import RatingStars from '../components/RatingStars.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useCartStore } from '../store/cartStore.js';
import { useWishlistStore } from '../store/wishlistStore.js';
import { useAuthStore } from '../store/authStore.js';
import { useCompareStore } from '../store/compareStore.js';
import { useRecentlyViewedStore } from '../store/recentlyViewedStore.js';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const addItem = useCartStore((s) => s.addItem);
  const { isWishlisted, toggleItem } = useWishlistStore();
  const { isAuthenticated, openAuthModal } = useAuthStore();
  const { isCompared, toggleCompare } = useCompareStore();
  const { items: recentlyViewed, addViewed } = useRecentlyViewedStore();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [fbtSelected, setFbtSelected] = useState({});

  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const [notifyContact, setNotifyContact] = useState('');
  const [submittingNotify, setSubmittingNotify] = useState(false);

  const [questions, setQuestions] = useState([]);
  const [questionText, setQuestionText] = useState('');
  const [submittingQuestion, setSubmittingQuestion] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    try {
      const [prodRes, revRes, qaRes] = await Promise.all([
        api.get(`/products/${slug}`),
        api.get(`/products/${slug}/reviews`, { params: { page: 1, limit: 10 } }),
        api.get(`/products/${slug}/questions`),
      ]);
      setData(prodRes.data);
      setReviews(revRes.data.reviews || []);
      setQuestions(qaRes.data.questions || []);
      setSelectedImage(0);
      setSelectedVariant(prodRes.data.variants?.[0] || null);
      setQuantity(1);
      if (prodRes.data?.product) {
        addViewed(prodRes.data.product);
        const fbtInit = { [prodRes.data.product.id]: true };
        (prodRes.data.frequentlyBoughtTogether || []).forEach((item) => {
          fbtInit[item.id] = true;
        });
        setFbtSelected(fbtInit);
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [slug]);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-4 w-48 rounded bg-gray-200" />
        <div className="grid gap-6 rounded border border-gray-200 bg-white p-4 md:grid-cols-2">
          <div className="aspect-square w-full rounded bg-gray-200" />
          <div className="space-y-3">
            <div className="h-6 w-3/4 rounded bg-gray-200" />
            <div className="h-4 w-1/3 rounded bg-gray-200" />
            <div className="h-8 w-36 rounded bg-gray-200" />
            <div className="h-24 w-full rounded bg-gray-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="rounded border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-lg font-bold text-gray-900">Product not found</h1>
        <p className="mt-1 text-sm text-gray-600">
          The requested product is unavailable or may have been removed.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block rounded bg-accent px-4 py-2 text-xs font-semibold text-navy"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const {
    product,
    images = [],
    specs = [],
    variants = [],
    reviewsSummary,
    relatedProducts = [],
    frequentlyBoughtTogether = [],
  } = data;
  const gallery =
    images.length > 0
      ? images
      : [
          {
            id: 'fallback',
            image_url: product.primary_image || 'https://placehold.co/600x600?text=TicTech',
            alt_text: product.name,
          },
        ];

  const activePrice = selectedVariant
    ? Number(selectedVariant.price)
    : Number(product.discount_price || product.price);
  const originalPrice = Number(product.price);
  const hasDiscount =
    !selectedVariant &&
    product.discount_price !== null &&
    Number(product.discount_price) < originalPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - activePrice) / originalPrice) * 100)
    : 0;

  const activeStock = selectedVariant ? Number(selectedVariant.stock) : Number(product.stock);
  const isPreOrder = product.status === 'pre_order';
  const lowStock = activeStock > 0 && activeStock <= 5;
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);

  const handleMouseMove = (e) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  const handleAddToCart = async () => {
    if (activeStock <= 0) return;
    try {
      await addItem(product, quantity, selectedVariant);
      toast.success(`Added ${quantity} × "${product.name}" to cart`);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Could not add to cart');
    }
  };

  const handleBuyNow = async () => {
    if (activeStock <= 0) return;
    try {
      await addItem(product, quantity, selectedVariant);
      navigate('/cart');
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Could not add to cart');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post(`/products/${slug}/reviews`, reviewForm);
      toast.success('Review submitted');
      setReviewForm({ rating: 5, comment: '' });
      await loadProduct();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const productJsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    image: gallery.map((g) => g.image_url),
    description: product.description || product.name,
    sku: selectedVariant?.sku || product.sku,
    brand: {
      '@type': 'Brand',
      name: product.brand_name,
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: activePrice,
      availability:
        activeStock > 0
          ? isPreOrder
            ? 'https://schema.org/PreOrder'
            : 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    ...(reviewsSummary?.totalReviews > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: reviewsSummary.avgRating,
        reviewCount: reviewsSummary.totalReviews,
      },
    }),
  };

  return (
    <div className="space-y-6">
      <Helmet>
        <title>{`${product.name} — TicTech Bangladesh`}</title>
        <meta
          name="description"
          content={product.description || `${product.name} by ${product.brand_name} in Bangladesh.`}
        />
        <meta property="og:title" content={`${product.name} — TicTech`} />
        <meta property="og:description" content={product.description || product.name} />
        <meta property="og:type" content="product" />
        <meta property="og:image" content={gallery[0]?.image_url || ''} />
        <script type="application/ld+json">{JSON.stringify(productJsonLd)}</script>
      </Helmet>

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
        <Link to="/" className="hover:text-navy">
          Home
        </Link>
        <span>/</span>
        <Link to={`/category/${product.category_slug}`} className="hover:text-navy">
          {product.category_name}
        </Link>
        <span>/</span>
        <span className="font-medium text-gray-900">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <section className="grid gap-6 rounded border border-gray-200 bg-white p-4 md:grid-cols-12 md:p-6">
        {/* Left: Image Gallery with Zoom */}
        <div className="md:col-span-5">
          <div
            onMouseEnter={() => setIsZoomed(true)}
            onMouseLeave={() => setIsZoomed(false)}
            onMouseMove={handleMouseMove}
            onClick={() => setIsZoomed((prev) => !prev)}
            className="relative aspect-square cursor-zoom-in overflow-hidden rounded border border-gray-200 bg-gray-50"
          >
            <img
              src={gallery[selectedImage]?.image_url}
              alt={gallery[selectedImage]?.alt_text || product.name}
              style={{ transformOrigin: zoomOrigin }}
              className={`h-full w-full object-contain p-4 transition-transform duration-150 ${
                isZoomed ? 'scale-150' : 'scale-100'
              }`}
            />
            <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded border border-gray-200 bg-white px-2 py-1 text-[11px] text-gray-600">
              <FiZoomIn className="h-3.5 w-3.5" />
              Hover/Tap to zoom
            </span>
          </div>

          {gallery.length > 1 && (
            <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
              {gallery.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded border p-1 transition-colors duration-150 ${
                    selectedImage === idx
                      ? 'border-accent bg-amber-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt={img.alt_text || product.name}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Center/Right: Details, Variants, CTA, Delivery */}
        <div className="space-y-4 md:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                to={`/brand/${product.brand_slug}`}
                className="rounded border border-gray-200 bg-gray-50 px-2 py-0.5 font-semibold text-navy hover:border-gray-300"
              >
                {product.brand_name}
              </Link>
              <span className="rounded border border-gray-200 bg-gray-50 px-2 py-0.5 font-semibold capitalize text-gray-700">
                {product.condition_type || 'new'}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-semibold capitalize ${
                  product.warranty_type === 'official'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {product.warranty_type === 'none'
                  ? 'No Warranty'
                  : `${product.warranty_type || 'official'} Warranty (${product.warranty_months}m)`}
              </span>
              {isPreOrder && (
                <span className="rounded bg-navy px-2 py-0.5 font-bold text-accent">
                  PRE-ORDER
                </span>
              )}
              <span className="text-gray-400">SKU: {selectedVariant?.sku || product.sku}</span>
            </div>

            <h1 className="mt-2 text-xl font-bold text-gray-900 md:text-2xl">
              {product.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <RatingStars
                rating={reviewsSummary?.avgRating ?? product.avg_rating}
                count={reviewsSummary?.totalReviews ?? product.review_count}
                size="md"
              />
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
                  activeStock > 0
                    ? lowStock
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-emerald-50 text-emerald-700'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                <FiCheckCircle className="h-3.5 w-3.5" />
                {activeStock > 0
                  ? lowStock
                    ? `Only ${activeStock} left in stock!`
                    : isPreOrder
                    ? `Pre-Order Open (${activeStock} slots)`
                    : `In Stock (${activeStock} available)`
                  : 'Out of Stock'}
              </span>
              {isPreOrder && product.preorder_release_date && (
                <span className="text-xs text-gray-500">
                  Est. Release: {new Date(product.preorder_release_date).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>

          {/* Price */}
          <div className="border-y border-gray-200 py-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-2xl font-bold text-navy md:text-3xl">
                {formatBDT(activePrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-sm text-gray-400 line-through">
                    {formatBDT(originalPrice)}
                  </span>
                  <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                    Save {discountPercent}%
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500">Inclusive of VAT. Official Bangladesh warranty included.</p>
          </div>

          {/* Description */}
          {product.description && (
            <p className="text-sm leading-relaxed text-gray-700">{product.description}</p>
          )}

          {/* Variants */}
          {variants.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-gray-700">
                Select Variant
              </div>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const active = selectedVariant?.id === v.id;
                  const label = [v.color, v.storage].filter(Boolean).join(' / ') || v.sku;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`rounded border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        active
                          ? 'border-accent bg-amber-50 text-navy'
                          : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      {label} &mdash; {formatBDT(v.price)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart + Buy Now + Wishlist */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <div className="flex items-center rounded border border-gray-300 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100"
              >
                -
              </button>
              <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))}
                className="px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded bg-accent px-5 py-2.5 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
            >
              <FiShoppingCart className="h-4 w-4" />
              {isPreOrder ? 'Pre-Order Now' : 'Add to Cart'}
            </button>

            <button
              type="button"
              disabled={activeStock <= 0}
              onClick={handleBuyNow}
              className="flex-1 rounded border border-navy bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-navy-light disabled:cursor-not-allowed disabled:border-gray-300 disabled:bg-gray-200 disabled:text-gray-500"
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={() => {
                const res = toggleCompare(product);
                if (res.limitReached) toast.error('Max 4 products in compare');
                else toast.success(res.added ? 'Added to compare' : 'Removed from compare');
              }}
              aria-label="Compare product"
              title="Compare"
              className={`rounded border p-2.5 transition-colors duration-150 ${
                compared
                  ? 'border-navy bg-navy text-white'
                  : 'border-gray-300 text-gray-700 hover:border-gray-400'
              }`}
            >
              <FiBarChart2 className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={async () => {
                try {
                  const added = await toggleItem(product);
                  toast.success(added ? 'Added to wishlist' : 'Removed from wishlist');
                } catch {
                  toast.error('Could not update wishlist');
                }
              }}
              aria-label="Toggle wishlist"
              className="rounded border border-gray-300 p-2.5 text-gray-700 transition-colors duration-150 hover:border-gray-400"
            >
              {wishlisted ? (
                <FaHeart className="h-5 w-5 text-red-600" />
              ) : (
                <FiHeart className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Stock / Price Drop Alert ("Notify Me") */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!notifyContact.trim()) return;
              setSubmittingNotify(true);
              try {
                const res = await api.post(`/products/${slug}/notify`, {
                  contactValue: notifyContact.trim(),
                  alertType: activeStock <= 0 ? 'back_in_stock' : 'price_drop',
                });
                toast.success(res.data.message);
                setNotifyContact('');
              } catch (error) {
                toast.error(error.response?.data?.message || 'Could not subscribe');
              } finally {
                setSubmittingNotify(false);
              }
            }}
            className="flex flex-wrap items-center gap-2 rounded border border-gray-200 bg-gray-50 p-2.5 text-xs"
          >
            <span className="font-semibold text-gray-700">
              {activeStock <= 0 ? 'Notify me when back in stock:' : 'Price Drop Alert:'}
            </span>
            <input
              type="text"
              required
              value={notifyContact}
              onChange={(e) => setNotifyContact(e.target.value)}
              placeholder="Email or 01XXXXXXXXX"
              className="flex-1 rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingNotify}
              className="rounded border border-navy bg-navy px-3 py-1.5 font-semibold text-white hover:bg-navy-light disabled:opacity-60"
            >
              {submittingNotify ? '...' : 'Notify Me'}
            </button>
          </form>

          {/* Delivery & Warranty Info */}
          <div className="grid gap-2.5 rounded border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <FiTruck className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
              <div>
                <div className="font-semibold text-gray-900">Bangladesh Delivery</div>
                <div>Dhaka City: {formatBDT(60)} (1–2 days) &middot; Outside Dhaka: {formatBDT(120)} (2–4 days)</div>
                <div className="text-gray-500">Cash on Delivery &amp; SSLCommerz supported</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <FiShield className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
              <div>
                <div className="font-semibold text-gray-900">Warranty &amp; Returns</div>
                <div>{product.warranty_months} Months Official Brand Warranty</div>
                <div className="text-gray-500">7-day easy replacement for factory defects</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Bought Together */}
      {frequentlyBoughtTogether.length > 0 && (
        <section className="rounded border border-gray-200 bg-white p-4 md:p-6">
          <h2 className="mb-3 text-base font-bold text-gray-900 md:text-lg">
            Frequently Bought Together
          </h2>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="grid flex-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {[product, ...frequentlyBoughtTogether].map((item, idx) => {
                const checked = Boolean(fbtSelected[item.id]);
                const itemPrice = Number(item.discount_price || item.price);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-center gap-2.5 rounded border p-2.5 text-xs ${
                      checked ? 'border-accent bg-amber-50' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setFbtSelected((prev) => ({
                          ...prev,
                          [item.id]: e.target.checked,
                        }))
                      }
                      className="accent-accent"
                    />
                    <img
                      src={item.primary_image || 'https://placehold.co/100x100?text=T'}
                      alt={item.name}
                      className="h-12 w-12 shrink-0 object-contain"
                    />
                    <div className="min-w-0">
                      <div className="line-clamp-2 font-semibold text-gray-900">
                        {idx === 0 ? `This item: ${item.name}` : item.name}
                      </div>
                      <div className="font-bold text-navy">{formatBDT(itemPrice)}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="shrink-0 rounded border border-gray-200 bg-gray-50 p-3.5 text-xs md:w-56">
              <div className="text-gray-600">Combined Total:</div>
              <div className="mt-0.5 text-lg font-bold text-navy">
                {formatBDT(
                  [product, ...frequentlyBoughtTogether]
                    .filter((i) => fbtSelected[i.id])
                    .reduce((sum, i) => sum + Number(i.discount_price || i.price), 0)
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const selected = [product, ...frequentlyBoughtTogether].filter(
                    (i) => fbtSelected[i.id]
                  );
                  if (selected.length === 0) return;
                  try {
                    for (const item of selected) {
                      await addItem(item, 1);
                    }
                    toast.success(`Added ${selected.length} item(s) to cart`);
                  } catch (error) {
                    toast.error(error.response?.data?.message || error.message);
                  }
                }}
                className="mt-2.5 w-full rounded bg-accent py-2 font-semibold text-navy hover:bg-accent-hover"
              >
                Add Selected to Cart
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Specifications Table */}
      {specs.length > 0 && (
        <section className="rounded border border-gray-200 bg-white p-4 md:p-6">
          <h2 className="mb-3 text-base font-bold text-gray-900 md:text-lg">
            Technical Specifications
          </h2>
          <div className="overflow-hidden rounded border border-gray-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <tbody className="divide-y divide-gray-200">
                {specs.map((spec, idx) => (
                  <tr key={spec.id} className={idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                    <th className="w-1/3 px-3.5 py-2.5 font-semibold text-gray-700">
                      {spec.spec_key}
                    </th>
                    <td className="px-3.5 py-2.5 text-gray-900">{spec.spec_value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Customer Reviews & Rating Breakdown */}
      <section className="rounded border border-gray-200 bg-white p-4 md:p-6">
        <h2 className="mb-4 text-base font-bold text-gray-900 md:text-lg">
          Customer Reviews ({reviewsSummary?.totalReviews || 0})
        </h2>

        <div className="grid gap-6 md:grid-cols-12">
          {/* Rating Breakdown */}
          <div className="space-y-3 md:col-span-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-navy">
                {reviewsSummary?.avgRating || 0}
              </span>
              <span className="text-xs text-gray-500">out of 5</span>
            </div>
            <RatingStars rating={reviewsSummary?.avgRating || 0} size="md" />

            <div className="space-y-1.5 pt-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const total = reviewsSummary?.totalReviews || 0;
                const count = reviewsSummary?.breakdown?.[star] || 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-medium text-gray-700">{star} ★</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded bg-gray-200">
                      <div
                        className="h-full bg-accent"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-gray-500">{count}</span>
                  </div>
                );
              })}
            </div>

            {/* Write Review Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="mt-4 space-y-2.5 border-t border-gray-200 pt-4"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Write a Review
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                    className="p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <FaStar
                      className={`h-5 w-5 ${
                        star <= reviewForm.rating ? 'text-accent' : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={reviewForm.comment}
                onChange={(e) =>
                  setReviewForm((f) => ({ ...f, comment: e.target.value }))
                }
                placeholder="Share your experience with this product..."
                className="w-full rounded border border-gray-300 p-2 text-xs focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded bg-accent py-2 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
              >
                {isAuthenticated
                  ? submittingReview
                    ? 'Submitting...'
                    : 'Submit Review'
                  : 'Sign In to Review'}
              </button>
            </form>
          </div>

          {/* Review List */}
          <div className="space-y-3 md:col-span-8">
            {reviews.length === 0 ? (
              <div className="rounded border border-gray-200 bg-gray-50 p-6 text-center text-xs text-gray-500">
                No reviews yet. Be the first to review this product!
              </div>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded border border-gray-200 p-3.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">{rev.user_name}</span>
                      {rev.is_verified_purchase === 1 && (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-1">
                    <RatingStars rating={rev.rating} />
                  </div>
                  {rev.comment && (
                    <p className="mt-2 text-xs leading-relaxed text-gray-700 sm:text-sm">
                      {rev.comment}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Product Q&A Section */}
      <section className="rounded border border-gray-200 bg-white p-4 md:p-6">
        <h2 className="mb-3 text-base font-bold text-gray-900 md:text-lg">
          Questions &amp; Answers ({questions.length})
        </h2>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!isAuthenticated) {
              openAuthModal('login');
              return;
            }
            if (!questionText.trim()) return;
            setSubmittingQuestion(true);
            try {
              await api.post(`/products/${slug}/questions`, { question: questionText.trim() });
              toast.success('Question posted');
              setQuestionText('');
              await loadProduct();
            } catch (error) {
              toast.error(error.response?.data?.message || 'Could not post question');
            } finally {
              setSubmittingQuestion(false);
            }
          }}
          className="mb-4 flex gap-2"
        >
          <input
            type="text"
            required
            minLength={5}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Ask a question about specs, warranty, or compatibility..."
            className="flex-1 rounded border border-gray-300 px-3 py-2 text-xs focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={submittingQuestion}
            className="shrink-0 rounded bg-accent px-4 py-2 text-xs font-semibold text-navy hover:bg-accent-hover disabled:opacity-60"
          >
            {isAuthenticated ? (submittingQuestion ? 'Posting...' : 'Ask Question') : 'Sign In to Ask'}
          </button>
        </form>

        {questions.length === 0 ? (
          <p className="text-xs text-gray-500">No questions yet. Ask the first question!</p>
        ) : (
          <ul className="divide-y divide-gray-200 text-xs">
            {questions.map((q) => (
              <li key={q.id} className="py-3">
                <div className="font-semibold text-gray-900">
                  Q: {q.question}{' '}
                  <span className="font-normal text-gray-400">by {q.user_name}</span>
                </div>
                {q.answer ? (
                  <div className="mt-1 text-gray-700">
                    <strong className="text-navy">A (TicTech):</strong> {q.answer}
                  </div>
                ) : (
                  <div className="mt-1 italic text-gray-400">Awaiting seller answer...</div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="rounded border border-gray-200 bg-white p-4 md:p-6">
          <h2 className="mb-3 text-base font-bold text-gray-900 md:text-lg">
            Related Electronics
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {recentlyViewed.filter((r) => r.id !== product.id).length > 0 && (
        <section className="rounded border border-gray-200 bg-white p-4 md:p-6">
          <h2 className="mb-3 text-base font-bold text-gray-900 md:text-lg">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {recentlyViewed
              .filter((r) => r.id !== product.id)
              .slice(0, 4)
              .map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
