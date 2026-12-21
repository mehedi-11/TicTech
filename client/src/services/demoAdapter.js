import {
  DEMO_BANNERS,
  DEMO_BD_LOCATIONS,
  DEMO_BRANDS,
  DEMO_CATEGORIES,
  DEMO_COUPONS,
  DEMO_MANUAL_PAYMENT_METHODS,
  DEMO_PRODUCTS,
} from '../data/demoData.js';

const STORAGE_KEY = 'tictech_demo_db_v1';

const getInitialState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // ignore
  }

  return {
    products: DEMO_PRODUCTS,
    categories: DEMO_CATEGORIES,
    brands: DEMO_BRANDS,
    banners: DEMO_BANNERS,
    coupons: DEMO_COUPONS,
    paymentMethods: DEMO_MANUAL_PAYMENT_METHODS,
    settings: {
      delivery_fee_inside_dhaka: '60',
      delivery_fee_outside_dhaka: '120',
      store_name: 'TicTech Bangladesh (Demo)',
      store_phone: '01700000000',
      store_email: 'support@tictech.com.bd',
      store_address: 'Dhanmondi, Dhaka 1205, Bangladesh',
    },
    currentUser: null,
    addresses: [
      {
        id: 1,
        full_name: 'Rahim Ahmed',
        phone: '01712345678',
        division: 'Dhaka',
        district: 'Dhaka',
        upazila: 'Dhanmondi',
        street_address: 'House 12, Road 4, Dhanmondi',
        postal_code: '1205',
        is_default: 1,
      },
    ],
    cart: [],
    wishlist: [],
    orders: [
      {
        id: 1,
        order_number: 'ORD-20261221-0001',
        status: 'shipped',
        payment_method: 'cod',
        payment_status: 'pending',
        courier_name: 'Steadfast',
        courier_tracking_code: 'STE-908211',
        subtotal: 34999,
        discount_amount: 0,
        shipping_fee: 60,
        total: 35059,
        shipping_name: 'Rahim Ahmed',
        shipping_phone: '01712345678',
        shipping_division: 'Dhaka',
        shipping_district: 'Dhaka',
        shipping_upazila: 'Dhanmondi',
        shipping_address: 'House 12, Road 4, Dhanmondi',
        created_at: new Date().toISOString(),
        items: [
          {
            id: 1,
            product_id: 11,
            product_name: 'Sony WH-1000XM5 Wireless ANC Headphones',
            unit_price: 34999,
            quantity: 1,
            total_price: 34999,
          },
        ],
      },
    ],
    reviews: {
      1: [
        {
          id: 1,
          user_name: 'Tanvir Hasan',
          rating: 5,
          comment: '100% official unit, S Pen and 200MP camera are super crisp!',
          is_verified_purchase: 1,
          created_at: new Date().toISOString(),
        },
      ],
    },
    questions: {
      1: [
        {
          id: 1,
          product_name: 'Samsung Galaxy S24 Ultra 5G (12GB/256GB)',
          user_name: 'Nabil Khan',
          question: 'Does this come with official Samsung Bangladesh warranty?',
          answer: 'Yes! 12 months official Samsung Bangladesh warranty is included.',
          created_at: new Date().toISOString(),
        },
      ],
    },
  };
};

const saveState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
};

const parseBody = (data) => {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
};

const buildResponse = (config, status, data) => ({
  data,
  status,
  statusText: status >= 400 ? 'Error' : 'OK',
  headers: {},
  config,
});

const effectivePrice = (p) => Number(p.discount_price ?? p.price);

export const demoAdapter = async (config) => {
  const state = getInitialState();
  const method = (config.method || 'get').toUpperCase();
  const rawUrl = config.url || '/';
  const path = rawUrl.split('?')[0].replace(/^\/api/, '');
  const queryParams = { ...(config.params || {}) };
  if (rawUrl.includes('?')) {
    new URLSearchParams(rawUrl.split('?')[1]).forEach((v, k) => {
      queryParams[k] = v;
    });
  }
  const body = parseBody(config.data);

  // Small realistic delay (40ms)
  await new Promise((r) => setTimeout(r, 40));

  // Health
  if (path === '/health') {
    return buildResponse(config, 200, { success: true, status: 'ok', mode: 'demo' });
  }

  // Auth
  if (path === '/auth/login' && method === 'POST') {
    const id = (body.identifier || '').toLowerCase();
    const isAdmin = id.includes('admin');
    const user = {
      id: isAdmin ? 99 : 1,
      name: isAdmin ? 'TicTech Admin' : 'Rahim Ahmed',
      email: isAdmin ? 'admin@electro.com' : 'rahim@example.com',
      phone: isAdmin ? '01700000000' : '01712345678',
      role: isAdmin ? 'admin' : 'customer',
      is_phone_verified: 1,
      is_active: 1,
    };
    state.currentUser = user;
    saveState(state);
    return buildResponse(config, 200, { success: true, token: 'demo-jwt-token', user });
  }

  if (path === '/auth/register' && method === 'POST') {
    const user = {
      id: Date.now(),
      name: body.name || 'Demo User',
      email: body.email || 'demo@example.com',
      phone: body.phone || '01712345678',
      role: 'customer',
      is_phone_verified: 1,
      is_active: 1,
    };
    state.currentUser = user;
    saveState(state);
    return buildResponse(config, 201, { success: true, token: 'demo-jwt-token', user });
  }

  if (path === '/auth/logout' && method === 'POST') {
    state.currentUser = null;
    saveState(state);
    return buildResponse(config, 200, { success: true });
  }

  if (path === '/auth/me' && method === 'GET') {
    if (!state.currentUser) {
      return Promise.reject({ response: buildResponse(config, 401, { message: 'Not signed in' }) });
    }
    return buildResponse(config, 200, { success: true, user: state.currentUser });
  }

  if (path === '/auth/profile' && method === 'PUT') {
    if (state.currentUser) {
      state.currentUser = { ...state.currentUser, ...body };
      saveState(state);
    }
    return buildResponse(config, 200, { success: true, user: state.currentUser });
  }

  if (path === '/auth/change-password' && method === 'PUT') {
    return buildResponse(config, 200, { success: true, message: 'Password updated (Demo)' });
  }

  // Home
  if (path === '/home' && method === 'GET') {
    const active = state.products.filter((p) => p.status === 'active' || p.status === 'pre_order');
    const featured = active.filter((p) => p.is_featured).slice(0, 8);
    const dealsOfTheDay = active
      .filter((p) => p.discount_price && p.discount_price < p.price)
      .slice(0, 8);
    const newArrivals = [...active].reverse().slice(0, 8);
    return buildResponse(config, 200, {
      success: true,
      banners: state.banners.filter((b) => b.is_active),
      featured,
      dealsOfTheDay,
      newArrivals,
    });
  }

  // Categories & Brands & Locations
  if (path === '/categories' && method === 'GET') {
    return buildResponse(config, 200, { success: true, categories: state.categories });
  }
  if (path === '/brands' && method === 'GET') {
    return buildResponse(config, 200, { success: true, brands: state.brands });
  }
  if (path === '/locations' && method === 'GET') {
    return buildResponse(config, 200, {
      success: true,
      locations: DEMO_BD_LOCATIONS,
      deliveryFees: {
        insideDhaka: Number(state.settings.delivery_fee_inside_dhaka) || 60,
        outsideDhaka: Number(state.settings.delivery_fee_outside_dhaka) || 120,
      },
    });
  }

  // Search Suggestions
  if (path === '/search/suggestions' && method === 'GET') {
    const q = (queryParams.q || '').toLowerCase();
    const products = state.products
      .filter((p) => p.name.toLowerCase().includes(q) || p.brand_name.toLowerCase().includes(q))
      .slice(0, 6);
    return buildResponse(config, 200, { success: true, suggestions: { products } });
  }

  // Compare
  if (path === '/products/compare' && method === 'GET') {
    const ids = String(queryParams.ids || '')
      .split(',')
      .map(Number)
      .filter(Boolean);
    const products = state.products
      .filter((p) => ids.includes(p.id))
      .map((p) => ({
        ...p,
        effective_price: effectivePrice(p),
        specs: Object.fromEntries((p.specs || []).map((s) => [s.spec_key, s.spec_value])),
      }));
    return buildResponse(config, 200, { success: true, products });
  }

  // Products List
  if (path === '/products' && method === 'GET') {
    let list = state.products.filter((p) => p.status === 'active' || p.status === 'pre_order');
    const search = (queryParams.search || queryParams.q || '').toLowerCase();
    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.brand_name.toLowerCase().includes(search) ||
          p.category_name.toLowerCase().includes(search)
      );
    }
    if (queryParams.category) {
      list = list.filter((p) => p.category_slug === queryParams.category);
    }
    if (queryParams.brand) {
      const bSlugs = String(queryParams.brand).split(',');
      list = list.filter((p) => bSlugs.includes(p.brand_slug));
    }
    if (queryParams.minPrice) {
      list = list.filter((p) => effectivePrice(p) >= Number(queryParams.minPrice));
    }
    if (queryParams.maxPrice) {
      list = list.filter((p) => effectivePrice(p) <= Number(queryParams.maxPrice));
    }
    if (queryParams.rating) {
      list = list.filter((p) => Number(p.avg_rating) >= Number(queryParams.rating));
    }
    if (queryParams.inStock === 'true') {
      list = list.filter((p) => p.stock > 0);
    }
    if (queryParams.discount === 'true') {
      list = list.filter((p) => p.discount_price && p.discount_price < p.price);
    }
    if (queryParams.warranty) {
      list = list.filter((p) => p.warranty_months >= Number(queryParams.warranty));
    }

    const sort = queryParams.sort || 'newest';
    if (sort === 'price_asc') list.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    else if (sort === 'price_desc') list.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    else if (sort === 'rating') list.sort((a, b) => b.avg_rating - a.avg_rating);
    else if (sort === 'popularity') list.sort((a, b) => b.sold_count - a.sold_count);

    const page = Number(queryParams.page) || 1;
    const limit = Number(queryParams.limit) || 12;
    const total = list.length;
    const sliced = list.slice((page - 1) * limit, page * limit);

    return buildResponse(config, 200, {
      success: true,
      products: sliced,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  }

  // Product Detail & Subresources
  const prodReviewMatch = path.match(/^\/products\/([^/]+)\/reviews$/);
  if (prodReviewMatch) {
    const product = state.products.find((p) => p.slug === prodReviewMatch[1]);
    if (!product) return Promise.reject({ response: buildResponse(config, 404, { message: 'Not found' }) });
    const list = state.reviews[product.id] || [];
    if (method === 'POST') {
      const rev = {
        id: Date.now(),
        user_name: state.currentUser?.name || 'Demo Visitor',
        rating: Number(body.rating) || 5,
        comment: body.comment || '',
        is_verified_purchase: 1,
        created_at: new Date().toISOString(),
      };
      state.reviews[product.id] = [rev, ...list];
      saveState(state);
      return buildResponse(config, 201, { success: true, review: rev });
    }
    return buildResponse(config, 200, { success: true, reviews: list });
  }

  const prodQaMatch = path.match(/^\/products\/([^/]+)\/questions$/);
  if (prodQaMatch) {
    const product = state.products.find((p) => p.slug === prodQaMatch[1]);
    if (!product) return Promise.reject({ response: buildResponse(config, 404, { message: 'Not found' }) });
    const list = state.questions[product.id] || [];
    if (method === 'POST') {
      const q = {
        id: Date.now(),
        product_name: product.name,
        user_name: state.currentUser?.name || 'Demo Visitor',
        question: body.question,
        answer: null,
        created_at: new Date().toISOString(),
      };
      state.questions[product.id] = [q, ...list];
      saveState(state);
      return buildResponse(config, 201, { success: true, question: q });
    }
    return buildResponse(config, 200, { success: true, questions: list });
  }

  const prodNotifyMatch = path.match(/^\/products\/([^/]+)\/notify$/);
  if (prodNotifyMatch && method === 'POST') {
    return buildResponse(config, 201, {
      success: true,
      message: 'Subscribed! We will notify you (Demo).',
    });
  }

  const prodDetailMatch = path.match(/^\/products\/([^/]+)$/);
  if (prodDetailMatch && method === 'GET') {
    const product = state.products.find((p) => p.slug === prodDetailMatch[1]);
    if (!product) return Promise.reject({ response: buildResponse(config, 404, { message: 'Not found' }) });
    const revs = state.reviews[product.id] || [];
    const totalReviews = revs.length || product.review_count || 0;
    const avgRating = revs.length
      ? Number((revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1))
      : product.avg_rating;

    return buildResponse(config, 200, {
      success: true,
      product,
      images: [{ id: 1, image_url: product.primary_image, alt_text: product.name, is_primary: 1 }],
      specs: product.specs || [],
      variants: product.variants || [],
      relatedProducts: state.products
        .filter((p) => p.category_id === product.category_id && p.id !== product.id)
        .slice(0, 4),
      frequentlyBoughtTogether: state.products
        .filter((p) => p.category_slug === 'accessories' && p.id !== product.id)
        .slice(0, 3),
      reviewsSummary: {
        totalReviews,
        avgRating,
        breakdown: { 5: totalReviews, 4: 0, 3: 0, 2: 0, 1: 0 },
      },
    });
  }

  // Coupons
  if (path === '/coupons/validate' && method === 'POST') {
    const code = (body.code || '').toUpperCase();
    const coupon = state.coupons.find((c) => c.code === code && c.is_active);
    if (!coupon) {
      return Promise.reject({ response: buildResponse(config, 404, { message: 'Invalid coupon code (Try TICTECH10)' }) });
    }
    const subtotal = Number(body.subtotal) || 0;
    let discountAmount =
      coupon.discount_type === 'percentage'
        ? Math.round((subtotal * coupon.discount_value) / 100)
        : coupon.discount_value;
    if (coupon.max_discount_amount) {
      discountAmount = Math.min(discountAmount, coupon.max_discount_amount);
    }
    return buildResponse(config, 200, { success: true, coupon, discountAmount });
  }

  // Cart & Wishlist (in demo mode, store handles localStorage; DB endpoints return synced state)
  if (path === '/cart' && method === 'GET') {
    return buildResponse(config, 200, { success: true, items: state.cart });
  }
  if (path === '/cart/items' && method === 'POST') {
    const prod = state.products.find((p) => p.id === Number(body.productId));
    if (!prod) return Promise.reject({ response: buildResponse(config, 404, { message: 'Product not found' }) });
    const qty = Number(body.quantity) || 1;
    const existing = state.cart.find((i) => i.productId === prod.id);
    if (existing) existing.quantity += qty;
    else {
      state.cart.unshift({
        id: Date.now(),
        productId: prod.id,
        slug: prod.slug,
        name: prod.name,
        image: prod.primary_image,
        unitPrice: effectivePrice(prod),
        availableStock: prod.stock,
        quantity: qty,
      });
    }
    saveState(state);
    return buildResponse(config, 200, { success: true, items: state.cart });
  }
  if (path.startsWith('/cart/items/') && method === 'PUT') {
    const id = Number(path.split('/').pop());
    state.cart = state.cart.map((i) => (i.id === id ? { ...i, quantity: body.quantity } : i));
    saveState(state);
    return buildResponse(config, 200, { success: true, items: state.cart });
  }
  if (path.startsWith('/cart/items/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.cart = state.cart.filter((i) => i.id !== id);
    saveState(state);
    return buildResponse(config, 200, { success: true, items: state.cart });
  }
  if (path === '/cart' && method === 'DELETE') {
    state.cart = [];
    saveState(state);
    return buildResponse(config, 200, { success: true, items: [] });
  }
  if (path === '/cart/merge' && method === 'POST') {
    return buildResponse(config, 200, { success: true, items: state.cart });
  }

  if (path === '/wishlist' && method === 'GET') {
    return buildResponse(config, 200, { success: true, items: state.wishlist });
  }
  if (path === '/wishlist/toggle' && method === 'POST') {
    const prod = state.products.find((p) => p.id === Number(body.productId));
    const exists = state.wishlist.some((i) => i.id === Number(body.productId));
    state.wishlist = exists
      ? state.wishlist.filter((i) => i.id !== Number(body.productId))
      : prod
      ? [prod, ...state.wishlist]
      : state.wishlist;
    saveState(state);
    return buildResponse(config, 200, { success: true, added: !exists, items: state.wishlist });
  }

  // Payment manual methods
  if (path === '/payment/manual-methods' && method === 'GET') {
    return buildResponse(config, 200, {
      success: true,
      methods: state.paymentMethods.filter((m) => m.is_active),
    });
  }

  // Addresses
  if (path === '/addresses' && method === 'GET') {
    return buildResponse(config, 200, { success: true, addresses: state.addresses });
  }
  if (path === '/addresses' && method === 'POST') {
    const addr = {
      id: Date.now(),
      full_name: body.fullName,
      phone: body.phone,
      division: body.division,
      district: body.district,
      upazila: body.upazila,
      street_address: body.streetAddress,
      postal_code: body.postalCode || '',
      is_default: body.isDefault ? 1 : 0,
    };
    state.addresses.unshift(addr);
    saveState(state);
    return buildResponse(config, 201, { success: true, address: addr });
  }
  if (path.startsWith('/addresses/') && method === 'DELETE') {
    const id = Number(path.split('/')[2]);
    state.addresses = state.addresses.filter((a) => a.id !== id);
    saveState(state);
    return buildResponse(config, 200, { success: true });
  }

  // Orders & Tracking
  if (path === '/orders/track' && method === 'GET') {
    const found = state.orders.find(
      (o) =>
        o.order_number === queryParams.orderNumber &&
        o.shipping_phone === queryParams.phone
    );
    if (!found) {
      return Promise.reject({ response: buildResponse(config, 404, { message: 'Order not found (Demo sample: ORD-20261221-0001 / 01712345678)' }) });
    }
    return buildResponse(config, 200, { success: true, order: found, items: found.items || [] });
  }

  if (path === '/orders' && method === 'GET') {
    return buildResponse(config, 200, {
      success: true,
      orders: state.orders.map((o) => ({ ...o, item_count: o.items?.length || 1 })),
    });
  }

  if (path === '/orders' && method === 'POST') {
    const addr = body.addressId
      ? state.addresses.find((a) => a.id === Number(body.addressId))
      : {
          full_name: body.shippingAddress?.fullName || 'Demo Customer',
          phone: body.shippingAddress?.phone || '01712345678',
          division: body.shippingAddress?.division || 'Dhaka',
          district: body.shippingAddress?.district || 'Dhaka',
          upazila: body.shippingAddress?.upazila || 'Dhanmondi',
          street_address: body.shippingAddress?.streetAddress || 'Dhaka',
        };
    const items = state.cart.map((c) => ({
      id: c.id,
      product_id: c.productId,
      product_name: c.name,
      unit_price: c.unitPrice,
      quantity: c.quantity,
      total_price: c.unitPrice * c.quantity,
    }));
    const subtotal = items.reduce((s, i) => s + i.total_price, 0);
    const shipping_fee = addr?.district?.toLowerCase() === 'dhaka' ? 60 : 120;
    const orderNumber = `ORD-DEMO-${String(state.orders.length + 1).padStart(4, '0')}`;
    const newOrder = {
      id: Date.now(),
      order_number: orderNumber,
      status: 'pending',
      payment_method: body.paymentMethod || 'cod',
      payment_status: 'pending',
      payment_provider: body.manualPayment?.providerName || null,
      payment_sender_number: body.manualPayment?.senderNumber || null,
      payment_trx_id: body.manualPayment?.trxId || null,
      subtotal,
      discount_amount: 0,
      shipping_fee,
      total: subtotal + shipping_fee,
      shipping_name: addr.full_name,
      shipping_phone: addr.phone,
      shipping_division: addr.division,
      shipping_district: addr.district,
      shipping_upazila: addr.upazila,
      shipping_address: addr.street_address,
      created_at: new Date().toISOString(),
      items,
    };
    state.orders.unshift(newOrder);
    state.cart = [];
    saveState(state);
    return buildResponse(config, 201, { success: true, order: newOrder, items });
  }

  const ordDetailMatch = path.match(/^\/orders\/([^/]+)$/);
  if (ordDetailMatch && method === 'GET') {
    const found = state.orders.find((o) => o.order_number === ordDetailMatch[1]);
    if (!found) return Promise.reject({ response: buildResponse(config, 404, { message: 'Order not found' }) });
    return buildResponse(config, 200, { success: true, order: found, items: found.items || [] });
  }

  const ordCancelMatch = path.match(/^\/orders\/([^/]+)\/cancel$/);
  if (ordCancelMatch && method === 'POST') {
    state.orders = state.orders.map((o) =>
      o.order_number === ordCancelMatch[1] ? { ...o, status: 'cancelled' } : o
    );
    saveState(state);
    const found = state.orders.find((o) => o.order_number === ordCancelMatch[1]);
    return buildResponse(config, 200, { success: true, order: found, items: found?.items || [] });
  }

  // Admin endpoints in Demo Mode
  if (path === '/admin/dashboard' && method === 'GET') {
    const totalSales = state.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.total), 0);
    const lowStockProducts = state.products.filter((p) => p.stock <= 10);
    const revenueLast30Days = Array.from({ length: 30 }, (_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - idx));
      return {
        date: d.toISOString().slice(0, 10),
        revenue: idx === 29 ? totalSales : ((idx * 17321) % 85000) + 12000,
        orders: (idx % 5) + 1,
      };
    });
    return buildResponse(config, 200, {
      success: true,
      totalSales,
      ordersToday: state.orders.length,
      pendingOrders: state.orders.filter((o) => o.status === 'pending').length,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      revenueLast30Days,
      topSellingProducts: state.products.slice(0, 5).map((p) => ({
        ...p,
        units_sold: p.sold_count,
        total_revenue: effectivePrice(p) * p.sold_count,
      })),
    });
  }

  if (path === '/admin/products' && method === 'GET') {
    return buildResponse(config, 200, {
      success: true,
      products: state.products,
      pagination: { page: 1, limit: 30, total: state.products.length, totalPages: 1 },
    });
  }
  if (path === '/admin/categories') return buildResponse(config, 200, { success: true, categories: state.categories });
  if (path === '/admin/brands') return buildResponse(config, 200, { success: true, brands: state.brands });
  if (path === '/admin/banners') return buildResponse(config, 200, { success: true, banners: state.banners });
  if (path === '/admin/coupons') return buildResponse(config, 200, { success: true, coupons: state.coupons });
  if (path === '/admin/payment-methods') return buildResponse(config, 200, { success: true, methods: state.paymentMethods });
  if (path === '/admin/orders' && method === 'GET') return buildResponse(config, 200, { success: true, orders: state.orders });
  if (path.startsWith('/admin/orders/') && method === 'GET') {
    const num = path.split('/')[3];
    const found = state.orders.find((o) => o.order_number === num);
    return buildResponse(config, 200, { success: true, order: found, items: found?.items || [] });
  }
  if (path === '/admin/customers') {
    return buildResponse(config, 200, {
      success: true,
      customers: [
        {
          id: 1,
          name: 'Rahim Ahmed',
          email: 'rahim@example.com',
          phone: '01712345678',
          order_count: state.orders.length,
          total_spent: 35059,
          is_active: 1,
        },
      ],
    });
  }
  if (path === '/admin/reviews') {
    return buildResponse(config, 200, { success: true, reviews: [] });
  }
  if (path === '/admin/questions') {
    return buildResponse(config, 200, { success: true, questions: state.questions[1] || [] });
  }
  if (path === '/admin/settings') {
    return buildResponse(config, 200, { success: true, settings: state.settings });
  }

  return buildResponse(config, 200, { success: true });
};
