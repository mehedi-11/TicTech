import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

const DEFAULT_SLIDES = [
  {
    id: 's1',
    title: 'Official Smartphones & Flagships',
    subtitle: 'Up to 15% off on Samsung, Apple & Xiaomi with official BD warranty.',
    cta: 'Shop Mobiles',
    link_url: '/?category=mobile',
    badge: 'MEGA TECH SALE',
  },
  {
    id: 's2',
    title: 'Work & Gaming Laptops in BDT',
    subtitle: 'MacBook Air M3, ASUS OLED & HP Victus starting from BDT 46,999.',
    cta: 'Shop Laptops',
    link_url: '/?category=laptop',
    badge: 'NEW ARRIVALS',
  },
  {
    id: 's3',
    title: '4K Smart TVs & Home Appliances',
    subtitle: 'Express delivery across Dhaka (BDT 60) and all 64 districts.',
    cta: 'View Deals',
    link_url: '/?discount=true',
    badge: 'DEALS OF THE DAY',
  },
];

export default function HeroSlider({ banners = [] }) {
  const slides =
    banners.length > 0
      ? banners.map((b) => ({
          id: b.id,
          title: b.title,
          subtitle: b.subtitle,
          cta: 'Shop Now',
          link_url: b.link_url || '/?discount=true',
          badge: 'FEATURED',
          image_url: b.image_url,
        }))
      : DEFAULT_SLIDES;

  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const current = slides[index] || slides[0];

  return (
    <section className="relative overflow-hidden rounded border border-gray-200 bg-navy text-white">
      {current.image_url && (
        <>
          <img
            src={current.image_url}
            alt={current.title}
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-navy/60" />
        </>
      )}

      <div
        key={current.id}
        className="animate-fade-in relative z-10 flex min-h-[190px] flex-col justify-center px-6 py-7 sm:min-h-[230px] sm:px-12 md:min-h-[260px]"
      >
        <span className="inline-block w-fit rounded bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
          {current.badge}
        </span>
        <h1 className="mt-2 max-w-xl text-xl font-bold leading-tight sm:text-2xl md:text-3xl">
          {current.title}
        </h1>
        {current.subtitle && (
          <p className="mt-1.5 max-w-lg text-xs text-gray-300 sm:text-sm">
            {current.subtitle}
          </p>
        )}
        <div className="mt-4">
          <Link
            to={current.link_url}
            className="inline-block rounded bg-accent px-4 py-2 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover sm:text-sm"
          >
            {current.cta}
          </Link>
        </div>
      </div>

      {/* Prev / Next */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
            aria-label="Previous slide"
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded border border-gray-700 bg-navy-light p-1.5 text-white transition-colors duration-150 hover:bg-gray-700"
          >
            <FiChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
            aria-label="Next slide"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-gray-700 bg-navy-light p-1.5 text-white transition-colors duration-150 hover:bg-gray-700"
          >
            <FiChevronRight className="h-4 w-4" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === index ? 'w-5 bg-accent' : 'w-2 bg-gray-500'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
