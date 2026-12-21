import bcrypt from 'bcrypt';
import { pool } from '../src/config/db.js';

const CATEGORIES = [
  { name: 'Mobile', slug: 'mobile', description: 'Smartphones, 5G flagships, and tablets in Bangladesh' },
  { name: 'Laptop', slug: 'laptop', description: 'Ultrabooks, gaming laptops, monitors, and workstations' },
  { name: 'TV', slug: 'tv', description: '4K Smart TVs, OLED, QLED, and projectors' },
  { name: 'Camera', slug: 'camera', description: 'DSLR, mirrorless cameras, action cams, and security cams' },
  { name: 'Audio', slug: 'audio', description: 'Wireless earbuds, ANC headphones, soundbars, and mics' },
  { name: 'Smart Watch', slug: 'smart-watch', description: 'Fitness bands and AMOLED smartwatches' },
  { name: 'Accessories', slug: 'accessories', description: 'Chargers, power banks, mechanical keyboards, mice, SSDs, and routers' },
  { name: 'Home Appliances', slug: 'home-appliances', description: 'Inverter ACs, refrigerators, air purifiers, and smart home gear' },
];

const BRANDS = [
  { name: 'Samsung', slug: 'samsung', description: 'Official Samsung electronics and mobile devices' },
  { name: 'Apple', slug: 'apple', description: 'iPhone, MacBook, Apple Watch, and AirPods' },
  { name: 'Xiaomi', slug: 'xiaomi', description: 'Smartphones, smart TVs, and IoT devices' },
  { name: 'ASUS', slug: 'asus', description: 'ROG, Zenbook, monitors, and networking gear' },
  { name: 'Sony', slug: 'sony', description: 'Alpha cameras, Bravia TVs, and WH-series audio' },
  { name: 'LG', slug: 'lg', description: 'OLED TVs, monitors, and inverter home appliances' },
  { name: 'HP', slug: 'hp', description: 'Pavilion, Envy, Victus laptops, and printers' },
  { name: 'Lenovo', slug: 'lenovo', description: 'IdeaPad, ThinkPad, Legion laptops, and tablets' },
  { name: 'Anker', slug: 'anker', description: 'GaN chargers, power banks, and Soundcore audio' },
  { name: 'Walton', slug: 'walton', description: 'Bangladesh home appliances, TVs, and laptops' },
  { name: 'Logitech', slug: 'logitech', description: 'Mechanical keyboards, wireless mice, and webcams' },
  { name: 'TP-Link', slug: 'tp-link', description: 'Wi-Fi 6 routers, mesh systems, and smart plugs' },
];

// Real online tech product images (Unsplash CDN) grouped by category
const CATEGORY_IMAGES = {
  Mobile: [
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=600&q=80',
  ],
  Laptop: [
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80',
  ],
  TV: [
    'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1571415060716-baff5f717c37?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1461151304267-38535e780c79?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1558888401-3cc1de77652d?auto=format&fit=crop&w=600&q=80',
  ],
  Camera: [
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1510127034890-ba27508e9f1c?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80',
  ],
  Audio: [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80',
  ],
  'Smart Watch': [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=600&q=80',
  ],
  Accessories: [
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=600&q=80',
  ],
  'Home Appliances': [
    'https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=600&q=80',
  ],
};

const TECH_TEMPLATES = {
  Mobile: {
    brands: ['Samsung', 'Apple', 'Xiaomi', 'Walton'],
    models: [
      'Galaxy S24 Ultra', 'Galaxy A55 5G', 'Galaxy Z Flip6', 'iPhone 16 Pro Max', 'iPhone 15',
      'Redmi Note 13 Pro', 'Poco X6 Pro', 'Xiaomi 14 Ultra', 'Primo ZX5', 'Galaxy Tab S9',
    ],
    variants: ['8GB/128GB', '8GB/256GB', '12GB/256GB', '12GB/512GB', '5G Edition', 'Global', 'Official BD'],
    priceRange: [14999, 185000],
    specs: [
      ['Display', 'AMOLED 120Hz'],
      ['RAM', '8GB / 12GB'],
      ['Storage', '256GB UFS 4.0'],
      ['Battery', '5000mAh Fast Charge'],
    ],
  },
  Laptop: {
    brands: ['Apple', 'ASUS', 'HP', 'Lenovo', 'Walton'],
    models: [
      'MacBook Air M3', 'MacBook Pro M4', 'Vivobook 15 OLED', 'ROG Strix G16', 'Zenbook 14',
      'Victus 15 Gaming', 'Pavilion 15', 'IdeaPad Slim 3', 'ThinkPad X1 Carbon', 'Legion 5 Pro',
    ],
    variants: ['Core i5 16GB/512GB', 'Core i7 16GB/1TB', 'Ryzen 5 RTX 4050', 'Ryzen 7 RTX 4060', 'M3 16GB/512GB', 'OLED Edition', 'FHD IPS'],
    priceRange: [44999, 245000],
    specs: [
      ['Processor', '13th/14th Gen or Apple Silicon'],
      ['RAM', '16GB DDR5'],
      ['Storage', '512GB NVMe SSD'],
      ['Display', '15.6" FHD / OLED'],
    ],
  },
  TV: {
    brands: ['Samsung', 'LG', 'Sony', 'Xiaomi', 'Walton'],
    models: [
      'Crystal 4K UHD TV', 'QLED 4K Smart TV', 'OLED Evo C4 TV', 'Bravia X75K Google TV',
      'TV A Pro QLED', 'Frameless Android TV', 'Mini-LED 4K TV', 'Smart Laser Projector',
    ],
    variants: ['43 Inch', '50 Inch', '55 Inch', '65 Inch', '75 Inch', 'Google TV Edition', 'Voice Remote'],
    priceRange: [26999, 195000],
    specs: [
      ['Resolution', '3840 x 2160 (4K UHD)'],
      ['Refresh Rate', '60Hz / 120Hz'],
      ['Smart OS', 'Google TV / Tizen / webOS'],
      ['Connectivity', '3x HDMI, Dual-Band Wi-Fi'],
    ],
  },
  Camera: {
    brands: ['Sony', 'Xiaomi', 'Anker'],
    models: [
      'Alpha A7 IV Mirrorless', 'ZV-E10 Vlogging Kit', 'Cyber-shot RX100 VII', 'Alpha A6700',
      'Smart Security Cam C400', 'Outdoor 2K Solar Cam', '4K Action Camera Pro', 'Gimbal Stabilizer Cam',
    ],
    variants: ['Body Only', '16-50mm Kit', '28-70mm Kit', '2.5K Indoor', 'IP67 Outdoor', 'Creator Bundle'],
    priceRange: [3499, 255000],
    specs: [
      ['Sensor', 'CMOS High-Sensitivity'],
      ['Video', '4K UHD Recording'],
      ['Connectivity', 'Wi-Fi & Bluetooth'],
      ['Storage', 'SD / microSDXC'],
    ],
  },
  Audio: {
    brands: ['Sony', 'Apple', 'Samsung', 'Anker'],
    models: [
      'WH-1000XM5 ANC', 'WF-1000XM5 Earbuds', 'AirPods Pro 2 USB-C', 'AirPods 4 ANC',
      'Galaxy Buds3 Pro', 'Soundcore Liberty 4 NC', 'Soundcore Motion+ Speaker', 'Dolby Atmos Soundbar',
    ],
    variants: ['Midnight Black', 'Silver', 'White', 'ANC Edition', 'Hi-Res LDAC', '300W Subwoofer'],
    priceRange: [2999, 48999],
    specs: [
      ['Noise Cancellation', 'Active ANC'],
      ['Bluetooth', 'v5.3 / v5.4 Multipoint'],
      ['Battery Life', 'Up to 30 Hours'],
      ['Charging', 'USB-C Fast Charge'],
    ],
  },
  'Smart Watch': {
    brands: ['Apple', 'Samsung', 'Xiaomi'],
    models: [
      'Watch Series 10', 'Watch Ultra 2', 'Galaxy Watch7', 'Galaxy Watch Ultra',
      'Galaxy Fit3', 'Xiaomi Watch S3', 'Smart Band 9', 'Redmi Watch 4',
    ],
    variants: ['40mm GPS', '44mm GPS', '46mm Aluminum', '49mm Titanium', 'AMOLED LTE', 'Sport Band'],
    priceRange: [3499, 98999],
    specs: [
      ['Display', 'AMOLED Always-On'],
      ['Water Resistance', '5ATM + IP68'],
      ['Sensors', 'Heart Rate, SpO2, GPS'],
      ['Battery', 'Up to 14 Days'],
    ],
  },
  Accessories: {
    brands: ['Anker', 'Apple', 'ASUS', 'Logitech', 'TP-Link', 'Samsung'],
    models: [
      'Prime 67W GaN Charger', 'PowerCore 20000mAh PD', '7-in-1 USB-C Hub', 'MX Master 3S Mouse',
      'G Pro X Mechanical Keyboard', 'Archer AX55 Wi-Fi 6 Router', 'Deco X50 Mesh 2-Pack', '990 PRO 1TB NVMe SSD',
      'T7 Shield 1TB Portable SSD', 'MagSafe 20W Adapter',
    ],
    variants: ['USB-C PD', 'Wireless RGB', 'AX3000 Dual-Band', '1TB PCIe 4.0', '2TB Edition', '100W GaN'],
    priceRange: [1299, 24999],
    specs: [
      ['Interface', 'USB-C / Wireless / PCIe'],
      ['Build', 'Premium Matte Finish'],
      ['Compatibility', 'Windows, macOS, Android, iOS'],
    ],
  },
  'Home Appliances': {
    brands: ['Walton', 'LG', 'Samsung', 'Xiaomi'],
    models: [
      'Inverter Split AC 1.5 Ton', 'Dual Inverter AC 2 Ton', 'Digital Inverter Fridge 345L',
      'Side-by-Side Smart Fridge', 'Front Load AI Washer 8kg', 'Smart Air Purifier 4',
      'Robot Vacuum Mop S10', 'Convection Microwave Oven 32L',
    ],
    variants: ['1.0 Ton', '1.5 Ton', '2.0 Ton', '345 Liters', '8 kg Steam', 'HEPA H13', 'Wi-Fi Smart'],
    priceRange: [11499, 135000],
    specs: [
      ['Energy Rating', '5-Star Inverter'],
      ['Voltage', '220V-240V (BD Standard)'],
      ['Smart Control', 'App / Remote Supported'],
    ],
  },
};

function generate500Products() {
  const products = [];
  const categoryNames = Object.keys(TECH_TEMPLATES);
  let counter = 1;

  // Generate 500 diverse tech products evenly across all 8 categories (~62-63 per category)
  while (products.length < 500) {
    const catName = categoryNames[(counter - 1) % categoryNames.length];
    const tpl = TECH_TEMPLATES[catName];
    const brandName = tpl.brands[(counter + Math.floor(counter / 8)) % tpl.brands.length];
    const model = tpl.models[(counter + Math.floor(counter / 5)) % tpl.models.length];
    const variant = tpl.variants[counter % tpl.variants.length];
    const editionNum = Math.floor(counter / 40) + 1;

    const name = `${brandName} ${model} ${variant}${editionNum > 1 ? ` (Gen ${editionNum})` : ''}`;
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${counter}`;
    const sku = `TT-${catName.slice(0, 3).toUpperCase()}-${String(counter).padStart(4, '0')}`;

    const [minP, maxP] = tpl.priceRange;
    const step = ((counter * 7919) % 100) / 100;
    const rawPrice = Math.round((minP + (maxP - minP) * step) / 100) * 100 - 1;
    const price = Math.max(999, rawPrice);

    const hasDiscount = counter % 5 !== 0; // ~80% or ~60% discounted; let's do ~45% discounted
    const discountPct = 5 + (counter % 18); // 5% - 22% off
    const discount_price =
      counter % 2 === 0 ? Math.round((price * (100 - discountPct)) / 100) : null;

    const isPreOrder = counter % 25 === 0; // 20 pre-order items
    const isLowStock = !isPreOrder && counter % 11 === 0;
    const stock = isPreOrder ? 15 : isLowStock ? (counter % 4) + 1 : 10 + (counter % 55);

    const warranty_months = catName === 'Home Appliances' ? 36 : catName === 'Laptop' ? 24 : 12;
    const warranty_type = counter % 7 === 0 ? 'unofficial' : 'official';
    const condition_type = counter % 17 === 0 ? 'refurbished' : counter % 23 === 0 ? 'used' : 'new';
    const is_featured = counter <= 24 ? 1 : 0;
    const status = isPreOrder ? 'pre_order' : 'active';

    const imgs = CATEGORY_IMAGES[catName];
    const image_url = imgs[counter % imgs.length];

    products.push({
      name,
      slug,
      description: `${name} — Genuine ${brandName} ${catName.toLowerCase()} product available at TicTech Bangladesh with ${warranty_type} ${warranty_months}-month warranty and fast nationwide delivery.`,
      price,
      discount_price,
      stock,
      sku,
      brand: brandName,
      category: catName,
      warranty_months,
      warranty_type,
      condition_type,
      is_featured,
      status,
      image_url,
      specs: tpl.specs,
    });

    counter += 1;
  }

  return products;
}

const BD_LOCATIONS = [
  ['Dhaka', 'Dhaka', 'Dhanmondi', 60],
  ['Dhaka', 'Dhaka', 'Gulshan', 60],
  ['Dhaka', 'Dhaka', 'Banani', 60],
  ['Dhaka', 'Dhaka', 'Mirpur', 60],
  ['Dhaka', 'Dhaka', 'Uttara', 60],
  ['Dhaka', 'Dhaka', 'Mohammadpur', 60],
  ['Dhaka', 'Dhaka', 'Motijheel', 60],
  ['Dhaka', 'Dhaka', 'Savar', 80],
  ['Dhaka', 'Gazipur', 'Gazipur Sadar', 100],
  ['Dhaka', 'Gazipur', 'Tongi', 90],
  ['Dhaka', 'Narayanganj', 'Narayanganj Sadar', 90],
  ['Dhaka', 'Tangail', 'Tangail Sadar', 120],
  ['Dhaka', 'Narsingdi', 'Narsingdi Sadar', 120],
  ['Chattogram', 'Chattogram', 'Kotwali', 120],
  ['Chattogram', 'Chattogram', 'Panchlaish', 120],
  ['Chattogram', 'Chattogram', 'Halishahar', 120],
  ['Chattogram', 'Chattogram', 'Agrabad', 120],
  ['Chattogram', 'Coxs Bazar', 'Coxs Bazar Sadar', 130],
  ['Chattogram', 'Cumilla', 'Cumilla Adarsha Sadar', 120],
  ['Chattogram', 'Feni', 'Feni Sadar', 120],
  ['Chattogram', 'Noakhali', 'Noakhali Sadar', 120],
  ['Rajshahi', 'Rajshahi', 'Boalia', 120],
  ['Rajshahi', 'Rajshahi', 'Motihar', 120],
  ['Rajshahi', 'Bogura', 'Bogura Sadar', 120],
  ['Rajshahi', 'Pabna', 'Pabna Sadar', 120],
  ['Rajshahi', 'Sirajganj', 'Sirajganj Sadar', 120],
  ['Khulna', 'Khulna', 'Khulna Sadar', 120],
  ['Khulna', 'Khulna', 'Sonadanga', 120],
  ['Khulna', 'Jashore', 'Jashore Sadar', 120],
  ['Khulna', 'Kushtia', 'Kushtia Sadar', 120],
  ['Sylhet', 'Sylhet', 'Sylhet Sadar', 120],
  ['Sylhet', 'Sylhet', 'Beanibazar', 130],
  ['Sylhet', 'Moulvibazar', 'Moulvibazar Sadar', 130],
  ['Sylhet', 'Habiganj', 'Habiganj Sadar', 130],
  ['Barishal', 'Barishal', 'Barishal Sadar', 120],
  ['Barishal', 'Patuakhali', 'Patuakhali Sadar', 130],
  ['Barishal', 'Bhola', 'Bhola Sadar', 130],
  ['Rangpur', 'Rangpur', 'Rangpur Sadar', 120],
  ['Rangpur', 'Dinajpur', 'Dinajpur Sadar', 130],
  ['Rangpur', 'Kurigram', 'Kurigram Sadar', 130],
  ['Mymensingh', 'Mymensingh', 'Mymensingh Sadar', 120],
  ['Mymensingh', 'Jamalpur', 'Jamalpur Sadar', 120],
  ['Mymensingh', 'Netrokona', 'Netrokona Sadar', 130],
];

const seed = async () => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Admin User
    const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
    await connection.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'admin')
       ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = 'admin'`,
      ['TicTech Admin', 'admin@electro.com', '01700000000', adminPasswordHash]
    );

    // 2. Categories
    for (let i = 0; i < CATEGORIES.length; i += 1) {
      const cat = CATEGORIES[i];
      await connection.query(
        `INSERT INTO categories (name, slug, description, sort_order)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), sort_order = VALUES(sort_order)`,
        [cat.name, cat.slug, cat.description, i + 1]
      );
    }

    // 3. Brands
    for (const brand of BRANDS) {
      await connection.query(
        `INSERT INTO brands (name, slug, description)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description)`,
        [brand.name, brand.slug, brand.description]
      );
    }

    const [catRows] = await connection.query('SELECT id, name FROM categories');
    const [brandRows] = await connection.query('SELECT id, name FROM brands');
    const categoryMap = new Map(catRows.map((r) => [r.name, r.id]));
    const brandMap = new Map(brandRows.map((r) => [r.name, r.id]));

    // 4. Seed 500 Tech Products in chunks
    const products = generate500Products();
    const CHUNK_SIZE = 100;

    for (let i = 0; i < products.length; i += CHUNK_SIZE) {
      const chunk = products.slice(i, i + CHUNK_SIZE);
      const values = chunk.map((item) => [
        item.name,
        item.slug,
        item.description,
        item.price,
        item.discount_price,
        item.stock,
        item.sku,
        brandMap.get(item.brand),
        categoryMap.get(item.category),
        item.warranty_months,
        item.warranty_type,
        item.condition_type,
        item.is_featured,
        item.status,
      ]);

      await connection.query(
        `INSERT INTO products
          (name, slug, description, price, discount_price, stock, sku, brand_id, category_id, warranty_months, warranty_type, condition_type, is_featured, status)
         VALUES ?
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           description = VALUES(description),
           price = VALUES(price),
           discount_price = VALUES(discount_price),
           stock = VALUES(stock),
           warranty_months = VALUES(warranty_months),
           warranty_type = VALUES(warranty_type),
           condition_type = VALUES(condition_type),
           is_featured = VALUES(is_featured),
           status = VALUES(status)`,
        [values]
      );
    }

    // Map SKUs -> product IDs for specs & primary images
    const [prodRows] = await connection.query('SELECT id, sku FROM products');
    const prodIdBySku = new Map(prodRows.map((r) => [r.sku, r.id]));

    // Refresh images & specs for seeded 500 SKUs
    const seededIds = products
      .map((p) => prodIdBySku.get(p.sku))
      .filter(Boolean);

    if (seededIds.length > 0) {
      await connection.query('DELETE FROM product_images WHERE product_id IN (?)', [seededIds]);
      await connection.query('DELETE FROM product_specs WHERE product_id IN (?)', [seededIds]);

      const imageRows = [];
      const specRows = [];
      for (const item of products) {
        const pid = prodIdBySku.get(item.sku);
        if (!pid) continue;
        imageRows.push([pid, item.image_url, item.name, 1, 1]);
        item.specs.forEach(([k, v], idx) => {
          specRows.push([pid, k, v, idx + 1]);
        });
      }

      for (let i = 0; i < imageRows.length; i += 200) {
        await connection.query(
          `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES ?`,
          [imageRows.slice(i, i + 200)]
        );
      }

      for (let i = 0; i < specRows.length; i += 500) {
        await connection.query(
          `INSERT INTO product_specs (product_id, spec_key, spec_value, sort_order) VALUES ?`,
          [specRows.slice(i, i + 500)]
        );
      }
    }

    // 5. Bangladesh Locations
    for (const [division, district, upazila, shippingFee] of BD_LOCATIONS) {
      await connection.query(
        `INSERT INTO bd_locations (division, district, upazila, shipping_fee)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE shipping_fee = VALUES(shipping_fee)`,
        [division, district, upazila, shippingFee]
      );
    }

    // 6. Sample Coupons
    await connection.query(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_discount_amount, is_active)
       VALUES ('TICTECH10', 'percentage', 10.00, 5000.00, 2000.00, 1)
       ON DUPLICATE KEY UPDATE discount_value = VALUES(discount_value), is_active = 1`
    );

    // 7. Store Settings
    await connection.query(
      `INSERT INTO settings (setting_key, setting_value, description)
       VALUES
         ('delivery_fee_inside_dhaka', '60', 'Delivery fee in BDT inside Dhaka district'),
         ('delivery_fee_outside_dhaka', '120', 'Delivery fee in BDT outside Dhaka district')
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`
    );

    // 8. Hero Banners
    const BANNERS = [
      [
        'Flagship 5G Smartphones in Bangladesh',
        'Official Samsung, Apple & Xiaomi phones with nationwide express delivery.',
        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1400&q=80',
        '/?category=mobile',
        'hero',
        1,
      ],
      [
        'Work & Gaming Laptops — Up to 20% Off',
        'MacBook Air M3, ASUS ROG & HP Victus starting from BDT 44,999.',
        'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1400&q=80',
        '/?category=laptop',
        'hero',
        2,
      ],
      [
        '4K OLED & QLED Smart TVs',
        'Upgrade your living room with LG, Sony Bravia & Samsung 4K TVs.',
        'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=1400&q=80',
        '/?category=tv',
        'hero',
        3,
      ],
      [
        'Deals of the Day — Audio & Accessories',
        'ANC headphones, GaN chargers, mechanical keyboards & Wi-Fi 6 routers.',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1400&q=80',
        '/?discount=true',
        'hero',
        4,
      ],
    ];

    await connection.query('DELETE FROM banners WHERE position = ?', ['hero']);
    await connection.query(
      `INSERT INTO banners (title, subtitle, image_url, link_url, position, sort_order, is_active)
       VALUES ?`,
      [BANNERS.map((b) => [...b, 1])]
    );

    await connection.commit();
    console.log(
      `Seed completed: 1 admin, ${CATEGORIES.length} categories, ${BRANDS.length} brands, ${products.length} tech products (with online images & specs), ${BD_LOCATIONS.length} BD locations.`
    );
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
};

seed().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exit(1);
});
