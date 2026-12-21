import { Helmet } from 'react-helmet-async';

const PAGES = {
  about: {
    title: 'About TicTech Bangladesh',
    description: 'Learn about TicTech — Bangladesh’s trusted electronics marketplace.',
    sections: [
      {
        heading: 'Who We Are',
        body: 'TicTech is a Bangladesh-focused electronics e-commerce platform offering authentic smartphones, laptops, 4K TVs, cameras, audio gear, and home appliances in BDT.',
      },
      {
        heading: 'Our Promise',
        body: 'Every product clearly states its warranty type (Official or Unofficial) and condition (New, Used, or Refurbished), backed by transparent pricing and nationwide delivery.',
      },
    ],
  },
  contact: {
    title: 'Contact Us',
    description: 'Get in touch with TicTech Bangladesh customer support.',
    sections: [
      {
        heading: 'Customer Support',
        body: 'Email: support@tictech.com.bd | Phone: 01700-000000 (10:00 AM – 8:00 PM BST, Saturday–Thursday).',
      },
      {
        heading: 'Dhaka Office',
        body: 'House 12, Road 4, Dhanmondi, Dhaka 1205, Bangladesh.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    description: 'How TicTech collects, uses, and protects your personal information.',
    sections: [
      {
        heading: 'Data Collection',
        body: 'We collect only the information needed to process orders, verify your Bangladeshi phone number, and deliver electronics to your address.',
      },
      {
        heading: 'Security',
        body: 'Passwords are hashed using bcrypt, sessions use httpOnly JWT cookies, and online payments are processed securely via SSLCommerz without storing card details.',
      },
    ],
  },
  returns: {
    title: 'Return & Refund Policy',
    description: '7-day easy replacement and refund policy at TicTech Bangladesh.',
    sections: [
      {
        heading: '7-Day Replacement',
        body: 'If your electronics item arrives damaged or has a factory defect within 7 days of delivery, contact support with your order number for a free replacement or full refund.',
      },
      {
        heading: 'Warranty Claims',
        body: 'Products with Official Brand Warranty are serviced through authorized Bangladesh service centers.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    description: 'Terms of service for shopping on TicTech Bangladesh.',
    sections: [
      {
        heading: 'Orders & Pricing',
        body: 'All prices are listed in Bangladeshi Taka (BDT). Orders are confirmed subject to stock availability.',
      },
      {
        heading: 'Pre-Orders',
        body: 'Pre-order items ship on or after the estimated release date listed on the product page.',
      },
    ],
  },
  faq: {
    title: 'Frequently Asked Questions (FAQ)',
    description: 'Common questions about delivery, COD, SSLCommerz, and warranty at TicTech.',
    sections: [
      {
        heading: 'What are the delivery charges in Bangladesh?',
        body: 'Standard delivery is BDT 60 inside Dhaka district (1–2 days) and BDT 120 outside Dhaka across all 64 districts (2–4 days).',
      },
      {
        heading: 'What payment methods are accepted?',
        body: 'You can pay via Cash on Delivery (COD) or online through SSLCommerz (bKash, Nagad, Rocket, Visa, and Mastercard).',
      },
      {
        heading: 'How do I cancel an order?',
        body: 'You can cancel any order directly from My Account → My Orders while its status is Pending or Confirmed.',
      },
    ],
  },
};

export default function StaticPage({ pageKey }) {
  const page = PAGES[pageKey] || PAGES.about;

  return (
    <article className="mx-auto max-w-3xl space-y-5 rounded border border-gray-200 bg-white p-5 md:p-7">
      <Helmet>
        <title>{`${page.title} — TicTech Bangladesh`}</title>
        <meta name="description" content={page.description} />
      </Helmet>

      <header className="border-b border-gray-200 pb-3">
        <h1 className="text-xl font-bold text-gray-900 md:text-2xl">{page.title}</h1>
        <p className="mt-1 text-xs text-gray-500 sm:text-sm">{page.description}</p>
      </header>

      <div className="space-y-4">
        {page.sections.map((sec) => (
          <section key={sec.heading}>
            <h2 className="text-sm font-bold text-navy sm:text-base">{sec.heading}</h2>
            <p className="mt-1 text-xs leading-relaxed text-gray-700 sm:text-sm">
              {sec.body}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
