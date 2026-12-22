import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Truck, ShieldCheck, RotateCcw, Sparkles, Star, Award } from 'lucide-react';
import ProductCard from '../products/ProductCard';
import { ProductGridSkeleton } from '../common/LoadingSkeleton';
import { useStore } from '../../contexts/StoreContext';
import { api } from '../../services/api';
import { fadeUp, staggerContainer, staggerItem, EASE_LUXURY } from '../../animations/variants';

const BRAND_TYPOGRAPHY = {
  khaadi: 'font-sans font-extrabold tracking-[0.22em] text-sm sm:text-base',
  'sana-safinaz': 'font-serif font-semibold tracking-[0.2em] text-xs sm:text-sm',
  lawrencepur: 'font-serif italic font-semibold tracking-[0.06em] text-sm sm:text-base',
  'gul-ahmed': 'font-sans font-bold tracking-[0.04em] text-sm sm:text-base',
  'j-dot': 'font-serif font-bold text-xl sm:text-2xl',
  outfitters: 'font-serif italic font-bold tracking-tight text-base sm:text-lg',
  nishat: 'font-sans font-black tracking-[0.14em] text-sm sm:text-base',
  'bonanza-satrangi': 'font-serif font-semibold tracking-[0.12em] text-xs sm:text-sm',
  limelight: 'font-sans font-light tracking-[0.28em] text-xs sm:text-sm',
  sapphire: 'font-serif font-semibold tracking-[0.22em] text-xs sm:text-sm',
};

const ICON_MAP = {
  truck: Truck,
  shield: ShieldCheck,
  returns: RotateCcw,
  sparkles: Sparkles,
  award: Award,
  star: Star,
};

function bgToneClass(tone = 'ivory') {
  switch (tone) {
    case 'white':
      return 'bg-white text-charcoal';
    case 'charcoal':
      return 'bg-charcoal text-white';
    case 'burgundy':
      return 'bg-burgundy text-white';
    default:
      return 'bg-ivory text-charcoal';
  }
}

function filterBootstrapProducts(allProducts, categories, c) {
  if (!Array.isArray(allProducts) || allProducts.length === 0) return [];
  const limit = Number(c.limit) || 4;
  let filtered = allProducts;

  if (c.source === 'bestseller') {
    filtered = allProducts.filter((p) => p.isBestseller);
  } else if (c.source === 'newArrival') {
    filtered = allProducts.filter((p) => p.isNewArrival);
  } else if (c.source === 'onSale') {
    filtered = [...allProducts]
      .filter((p) => (p.discountPercent || 0) > 0)
      .sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
  } else if (c.source === 'featured') {
    filtered = allProducts.filter((p) => p.isFeatured);
  } else if (c.source === 'category' && c.categorySlug) {
    const slug = String(c.categorySlug).trim().toLowerCase();
    const matchedCat = (categories || []).find((cat) => cat.slug === slug);
    const validIds = new Set();
    if (matchedCat) {
      validIds.add(matchedCat.id);
      (matchedCat.children || []).forEach((ch) => validIds.add(ch.id));
    }
    filtered = allProducts.filter(
      (p) =>
        p.category?.slug === slug ||
        p.subcategory?.slug === slug ||
        validIds.has(p.categoryId) ||
        validIds.has(p.subcategoryId)
    );
  }

  return (filtered.length > 0 ? filtered : allProducts).slice(0, limit);
}

function FeaturedProductsBlock({ section }) {
  const c = section.content || {};
  const { catalogProducts, categories, loading: storeLoading } = useStore();
  const preloaded = useMemo(
    () => filterBootstrapProducts(catalogProducts, categories, c),
    [catalogProducts, categories, c.source, c.categorySlug, c.limit]
  );
  const [fallbackProducts, setFallbackProducts] = useState([]);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (preloaded.length > 0 || storeLoading) return;
    let active = true;
    async function load() {
      setFetching(true);
      try {
        const params = new URLSearchParams({ limit: String(c.limit || 4) });
        if (c.source === 'bestseller') {
          params.set('bestseller', 'true');
          params.set('sort', 'bestseller');
        } else if (c.source === 'newArrival') {
          params.set('newArrival', 'true');
          params.set('sort', 'newest');
        } else if (c.source === 'onSale') {
          params.set('onSale', 'true');
          params.set('sort', 'discount');
        } else if (c.source === 'featured') {
          params.set('featured', 'true');
        } else if (c.source === 'category' && c.categorySlug) {
          params.set('category', c.categorySlug);
        }
        const res = await api.get(`/products?${params.toString()}`);
        if (!active) return;
        if (res.products?.length > 0) {
          setFallbackProducts(res.products);
        } else {
          const fallback = await api.get(`/products?limit=${c.limit || 4}`);
          if (active) setFallbackProducts(fallback.products || []);
        }
      } catch (err) {
        console.error('Section products load error:', err);
      } finally {
        if (active) setFetching(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [preloaded.length, storeLoading, c.source, c.categorySlug, c.limit]);

  const products = preloaded.length > 0 ? preloaded : fallbackProducts;
  const loading = products.length === 0 && (storeLoading || fetching);

  const isDark = c.bgTone === 'charcoal' || c.bgTone === 'burgundy';

  return (
    <section className={`py-14 sm:py-18 lg:py-20 ${bgToneClass(c.bgTone)}`}>
      <div className="container-luxury">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          variants={fadeUp}
          className="text-center mb-10 sm:mb-12"
        >
          <h2 className={`section-heading ${isDark ? 'text-white' : ''}`}>{section.title}</h2>
          {section.subtitle && (
            <p className={`text-xs sm:text-[13px] font-medium uppercase tracking-[0.18em] mt-1.5 ${isDark ? 'text-white/75' : 'text-neutral-500'}`}>
              {section.subtitle}
            </p>
          )}
        </motion.div>

        {loading ? (
          <ProductGridSkeleton count={c.limit || 4} />
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6"
          >
            {products.map((product) => (
              <motion.div key={product.id} variants={staggerItem}>
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>
        )}

        {c.ctaText && (
          <div className="text-center mt-10">
            <Link to={c.ctaUrl || '/shop'} className={isDark ? 'btn-white px-8 py-3' : 'btn-outline px-8 py-3'}>
              {c.ctaText} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

function HeroBannerBlock({ section }) {
  const c = section.content || {};
  const isSliderMode = c.mode === 'slider' && Array.isArray(c.slides) && c.slides.length > 0;

  const slides = useMemo(() => {
    if (isSliderMode) {
      return c.slides.map((s) => ({
        title: s.title || section.title,
        subtitle: s.subtitle !== undefined && s.subtitle !== '' ? s.subtitle : section.subtitle,
        description: s.description !== undefined ? s.description : c.description,
        ctaText: s.ctaText !== undefined ? s.ctaText : c.ctaText,
        ctaUrl: s.ctaUrl || c.ctaUrl || '/sale',
        align: s.align || c.align || 'left',
        desktopImage: s.desktopImage || c.desktopImage || '/images/campaigns/hero-desktop.webp',
        mobileImage: s.mobileImage || s.desktopImage || c.mobileImage || '',
      }));
    }
    return [
      {
        title: section.title,
        subtitle: section.subtitle,
        description: c.description,
        ctaText: c.ctaText,
        ctaUrl: c.ctaUrl || '/sale',
        align: c.align || 'left',
        desktopImage: c.desktopImage || '/images/campaigns/hero-desktop.webp',
        mobileImage: c.mobileImage || '',
      },
    ];
  }, [isSliderMode, c, section.title, section.subtitle]);

  const totalSlides = slides.length;
  const hasMultiple = totalSlides > 1;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    if (activeIndex >= totalSlides) setActiveIndex(0);
  }, [totalSlides, activeIndex]);

  const autoplayEnabled = hasMultiple && c.autoplay !== false;
  const intervalMs = Math.max(2000, Number(c.autoplayInterval) || 5000);

  useEffect(() => {
    if (!autoplayEnabled || paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoplayEnabled, paused, totalSlides, intervalMs]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % totalSlides);

  const handleTouchStart = (e) => {
    if (!hasMultiple) return;
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (!hasMultiple || touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const current = slides[activeIndex] || slides[0];
  const alignRight = current.align === 'right';
  const alignCenter = current.align === 'center';
  const showArrows = hasMultiple && c.showArrows !== false;
  const showDots = hasMultiple && c.showDots !== false;

  return (
    <section
      className="relative w-full overflow-hidden bg-[#C7BCB0] select-none"
      onMouseEnter={() => hasMultiple && setPaused(true)}
      onMouseLeave={() => hasMultiple && setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-roledescription={hasMultiple ? 'carousel' : undefined}
      aria-label={section.title || 'Hero banner'}
    >
      <div className="relative min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] xl:min-h-[650px] flex items-center">
        <AnimatePresence mode="sync" initial={false}>
          <motion.picture
            key={`hero-img-${activeIndex}-${current.desktopImage}`}
            initial={{ scale: 1.04, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: EASE_LUXURY }}
            className="absolute inset-0 w-full h-full"
          >
            {current.mobileImage && <source media="(max-width: 767px)" srcSet={current.mobileImage} />}
            <img
              src={current.desktopImage}
              alt={current.title}
              fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
              decoding="async"
              className="w-full h-full object-cover object-[72%_top] md:object-center"
            />
          </motion.picture>
        </AnimatePresence>

        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent md:from-black/45 md:via-black/15 md:to-transparent pointer-events-none" />

        <div
          className={`container-luxury relative z-10 py-16 sm:py-20 flex ${
            alignCenter ? 'justify-center text-center' : alignRight ? 'justify-end text-right' : 'justify-start text-left'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`hero-copy-${activeIndex}`}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }}
              className="max-w-xl text-white"
            >
              {current.subtitle && (
                <motion.p
                  variants={fadeUp}
                  custom={0.05}
                  className="text-xs sm:text-sm md:text-base font-medium uppercase tracking-[0.22em] text-white/95 mb-2.5"
                >
                  {current.subtitle}
                </motion.p>
              )}
              <motion.h1
                variants={fadeUp}
                custom={0.14}
                className="font-sans text-4xl sm:text-5xl md:text-6xl lg:text-[64px] font-bold uppercase tracking-[0.04em] leading-[1.05] text-white"
              >
                {current.title}
              </motion.h1>
              {current.description && (
                <motion.p
                  variants={fadeUp}
                  custom={0.22}
                  className={`mt-4 text-xs sm:text-sm md:text-[15px] font-medium uppercase tracking-[0.14em] text-white/90 max-w-md leading-relaxed ${
                    alignCenter ? 'mx-auto' : ''
                  }`}
                >
                  {current.description}
                </motion.p>
              )}
              {current.ctaText && (
                <motion.div variants={fadeUp} custom={0.3} className="mt-7">
                  <Link
                    to={current.ctaUrl || '/sale'}
                    className="inline-flex items-center gap-3 bg-charcoal hover:bg-burgundy text-white px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition-all duration-300 shadow-lg group"
                  >
                    <span>{current.ctaText}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slider Arrows */}
        {showArrows && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/35 hover:bg-burgundy text-white backdrop-blur-sm flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/35 hover:bg-burgundy text-white backdrop-blur-sm flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Slider Pagination Dots */}
        {showDots && (
          <div className="absolute bottom-5 inset-x-0 z-20 flex items-center justify-center gap-2">
            {slides.map((_, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive ? 'w-8 bg-white shadow' : 'w-2 bg-white/55 hover:bg-white/85'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default function SectionRenderer({ sections = [] }) {
  const { brands } = useStore();
  const featuredBrands = brands.filter((b) => b.isFeatured);

  return (
    <>
      {sections.map((section) => {
        const c = section.content || {};

        switch (section.sectionType) {
          case 'HERO':
            return <HeroBannerBlock key={section.id} section={section} />;

          case 'CATEGORY_GRID': {
            const cards = Array.isArray(c.cards) ? c.cards : [];
            const cols = cards.length === 2 ? 'md:grid-cols-2' : cards.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3';
            return (
              <section key={section.id} className={`py-14 sm:py-18 lg:py-20 ${bgToneClass(c.bgTone)}`}>
                <div className="container-luxury">
                  <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.25 }}
                    variants={fadeUp}
                    className="text-center mb-10 sm:mb-12"
                  >
                    <h2 className="section-heading">{section.title}</h2>
                    {section.subtitle && (
                      <p className="text-xs sm:text-sm text-neutral-500 mt-1.5">{section.subtitle}</p>
                    )}
                  </motion.div>

                  <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.15 }}
                    className={`grid grid-cols-1 ${cols} gap-6 lg:gap-7`}
                  >
                    {cards.map((card, idx) => (
                      <motion.div key={(card.title || '') + idx} variants={staggerItem}>
                        <Link
                          to={card.to || '/shop'}
                          className="group relative block aspect-[4/4.3] rounded-xl overflow-hidden bg-ivory-card shadow-luxury"
                        >
                          <img
                            src={card.image || '/images/campaigns/cat-ladies.webp'}
                            alt={card.title}
                            loading="lazy"
                            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-center flex flex-col items-center">
                            <h3 className="text-white text-sm sm:text-base font-semibold uppercase tracking-[0.12em] drop-shadow-sm">
                              {card.title}
                            </h3>
                            <span className="mt-3.5 inline-flex items-center justify-center bg-charcoal/95 group-hover:bg-burgundy text-white px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300">
                              {card.ctaText || 'EXPLORE'}
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              </section>
            );
          }

          case 'FEATURED_PRODUCTS':
            return <FeaturedProductsBlock key={section.id} section={section} />;

          case 'PROMO_SPLIT': {
            const pair = [c.left, c.right].filter(Boolean);
            return (
              <section key={section.id} className="w-full grid grid-cols-1 md:grid-cols-2">
                {pair.map((item, idx) => (
                  <motion.div
                    key={(item.title || '') + idx}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.6 }}
                    className="group relative h-[300px] sm:h-[360px] lg:h-[400px] overflow-hidden bg-charcoal"
                  >
                    <img
                      src={item.image || '/images/campaigns/promo-lawn.webp'}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors duration-300 flex flex-col items-center justify-center text-center px-6">
                      <h2 className="text-white text-xl sm:text-2xl lg:text-[26px] font-semibold uppercase tracking-[0.12em] drop-shadow">
                        {item.title}
                      </h2>
                      {item.ctaText && (
                        <Link
                          to={item.ctaUrl || '/shop'}
                          className="mt-5 inline-flex items-center gap-2 bg-white hover:bg-burgundy hover:text-white text-charcoal px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] transition-all duration-300"
                        >
                          <span>{item.ctaText}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </motion.div>
                ))}
              </section>
            );
          }

          case 'BRANDS_STRIP': {
            const sliderBrands = featuredBrands.length > 0 ? featuredBrands : brands;
            const tone = c.bgTone || 'ivory';
            const fadeFrom =
              tone === 'white'
                ? 'from-white'
                : tone === 'charcoal'
                  ? 'from-charcoal'
                  : tone === 'burgundy'
                    ? 'from-burgundy'
                    : 'from-ivory';
            const isDark = tone === 'charcoal' || tone === 'burgundy';
            const speedSec = Number(c.sliderSpeed) || 28;

            const renderBrandTrack = (trackKey) => (
              <div key={trackKey} className="flex items-stretch gap-4 sm:gap-5 pr-4 sm:pr-5 shrink-0">
                {sliderBrands.map((brand) => (
                  <Link
                    key={`${trackKey}-${brand.id}`}
                    to={`/brands/${brand.slug}`}
                    className="group w-[165px] sm:w-[205px] h-[76px] sm:h-[84px] shrink-0 bg-white/90 hover:bg-white border border-softgray/80 hover:border-burgundy/40 px-4 flex items-center justify-center text-center transition-all duration-300 hover:shadow-luxury hover:-translate-y-0.5"
                  >
                    {brand.logoUrl ? (
                      <img
                        src={brand.logoUrl}
                        alt={brand.name}
                        className="h-8 max-w-[140px] object-contain opacity-80 group-hover:opacity-100 transition-opacity"
                      />
                    ) : (
                      <span
                        className={`uppercase text-charcoal/85 group-hover:text-burgundy transition-colors whitespace-nowrap ${
                          BRAND_TYPOGRAPHY[brand.slug] || 'font-serif font-semibold tracking-[0.14em] text-sm'
                        }`}
                      >
                        {brand.name}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            );

            return (
              <section key={section.id} className={`py-14 sm:py-16 border-t border-softgray ${bgToneClass(tone)}`}>
                <div className="container-luxury">
                  <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.25 }}
                    variants={fadeUp}
                    className="text-center mb-9"
                  >
                    <h2 className={`section-heading ${isDark ? 'text-white' : ''}`}>{section.title}</h2>
                    {section.subtitle && (
                      <p className={`text-xs mt-1.5 max-w-xl mx-auto ${isDark ? 'text-white/75' : 'text-neutral-500'}`}>
                        {section.subtitle}
                      </p>
                    )}
                  </motion.div>
                </div>

                {/* Seamless Continuous Horizontal Brands Slider */}
                {sliderBrands.length > 0 && (
                  <div className="relative overflow-hidden py-1">
                    <div
                      className={`pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 z-10 bg-gradient-to-r ${fadeFrom} to-transparent`}
                    />
                    <div
                      className={`pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 z-10 bg-gradient-to-l ${fadeFrom} to-transparent`}
                    />
                    <div
                      className="animate-brands-slider"
                      style={{ animationDuration: `${speedSec}s` }}
                      aria-label="Featured brands carousel"
                    >
                      {renderBrandTrack('a')}
                      {renderBrandTrack('b')}
                    </div>
                  </div>
                )}

                {c.disclaimer && (
                  <div className="container-luxury">
                    <p className={`text-[11px] text-center mt-6 ${isDark ? 'text-white/60' : 'text-neutral-400'}`}>
                      {c.disclaimer}
                    </p>
                  </div>
                )}
              </section>
            );
          }

          case 'EDITORIAL_STORY': {
            const imgRight = c.imagePosition === 'right';
            const isDark = c.bgTone === 'charcoal' || c.bgTone === 'burgundy';
            return (
              <section key={section.id} className={`py-14 sm:py-20 ${bgToneClass(c.bgTone)}`}>
                <div className="container-luxury grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className={`lg:col-span-6 ${imgRight ? 'lg:order-2' : ''}`}>
                    <img
                      src={c.image || '/images/campaigns/hero-desktop.webp'}
                      alt={section.title}
                      loading="lazy"
                      className="w-full aspect-[4/3] object-cover shadow-luxury rounded-lg"
                    />
                  </div>
                  <div className={`lg:col-span-6 space-y-4 ${imgRight ? 'lg:order-1' : ''}`}>
                    {section.subtitle && (
                      <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${isDark ? 'text-white/80' : 'text-burgundy'}`}>
                        {section.subtitle}
                      </p>
                    )}
                    <h2 className={`font-serif text-3xl sm:text-4xl font-semibold leading-tight ${isDark ? 'text-white' : 'text-charcoal'}`}>
                      {section.title}
                    </h2>
                    {c.body && (
                      <div className={`text-sm sm:text-base leading-relaxed whitespace-pre-line ${isDark ? 'text-white/85' : 'text-neutral-600'}`}>
                        {c.body}
                      </div>
                    )}
                    {c.ctaText && (
                      <div className="pt-2">
                        <Link to={c.ctaUrl || '/shop'} className={isDark ? 'btn-white' : 'btn-primary'}>
                          {c.ctaText} <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          case 'PROMO_BANNER_FULL':
            return (
              <section key={section.id} className="relative overflow-hidden bg-charcoal">
                {c.image && (
                  <img
                    src={c.image}
                    alt={section.title}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/45 to-black/65" />
                <div className="container-luxury relative z-10 py-16 sm:py-24 text-center text-white max-w-3xl">
                  {section.subtitle && (
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/85 mb-2">
                      {section.subtitle}
                    </p>
                  )}
                  <h2 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight">
                    {section.title}
                  </h2>
                  {c.description && (
                    <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed">
                      {c.description}
                    </p>
                  )}
                  {c.ctaText && (
                    <div className="mt-7">
                      <Link to={c.ctaUrl || '/sale'} className="btn-white hover:bg-burgundy hover:text-white">
                        {c.ctaText} <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  )}
                </div>
              </section>
            );

          case 'FEATURES_BAR': {
            const items = Array.isArray(c.items) ? c.items : [];
            const isDark = c.bgTone === 'charcoal' || c.bgTone === 'burgundy';
            return (
              <section key={section.id} className={`py-12 sm:py-14 border-y border-softgray ${bgToneClass(c.bgTone || 'white')}`}>
                <div className="container-luxury">
                  {section.title && (
                    <h2 className={`section-heading text-center mb-8 ${isDark ? 'text-white' : ''}`}>
                      {section.title}
                    </h2>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {items.map((item, i) => {
                      const IconComp = ICON_MAP[item.icon] || Sparkles;
                      return (
                        <div key={(item.title || '') + i} className={`p-5 border ${isDark ? 'border-white/15 bg-white/5' : 'border-softgray bg-ivory/60'}`}>
                          <IconComp className={`w-6 h-6 mb-3 ${isDark ? 'text-white' : 'text-burgundy'}`} strokeWidth={1.6} />
                          <h3 className={`font-serif text-lg font-semibold ${isDark ? 'text-white' : 'text-charcoal'}`}>
                            {item.title}
                          </h3>
                          <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-white/75' : 'text-neutral-600'}`}>
                            {item.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          case 'TESTIMONIALS': {
            const items = Array.isArray(c.items) ? c.items : [];
            return (
              <section key={section.id} className={`py-14 sm:py-20 ${bgToneClass(c.bgTone || 'ivory')}`}>
                <div className="container-luxury">
                  <div className="text-center mb-10">
                    <h2 className="section-heading">{section.title}</h2>
                    {section.subtitle && <p className="text-xs text-neutral-500 mt-1.5">{section.subtitle}</p>}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {items.map((t, i) => (
                      <div key={(t.author || '') + i} className="bg-white border border-softgray p-6 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex gap-0.5 text-amber-500 mb-3">
                            {Array.from({ length: Number(t.rating || 5) }).map((_, s) => (
                              <Star key={s} className="w-3.5 h-3.5 fill-current" />
                            ))}
                          </div>
                          <p className="text-sm text-neutral-600 italic leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                        </div>
                        <div className="mt-5 pt-3 border-t border-softgray">
                          <p className="text-sm font-semibold text-charcoal">{t.author}</p>
                          {t.location && <p className="text-xs text-neutral-400">{t.location}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case 'CUSTOM_CONTENT': {
            const isDark = c.bgTone === 'charcoal' || c.bgTone === 'burgundy';
            return (
              <section key={section.id} className={`py-14 sm:py-18 ${bgToneClass(c.bgTone || 'white')}`}>
                <div className="container-luxury max-w-4xl text-center space-y-4">
                  {section.subtitle && (
                    <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${isDark ? 'text-white/80' : 'text-burgundy'}`}>
                      {section.subtitle}
                    </p>
                  )}
                  <h2 className={`font-serif text-3xl sm:text-4xl font-semibold ${isDark ? 'text-white' : 'text-charcoal'}`}>
                    {section.title}
                  </h2>
                  {c.body && (
                    <div className={`text-sm sm:text-base leading-relaxed whitespace-pre-line ${isDark ? 'text-white/85' : 'text-neutral-600'}`}>
                      {c.body}
                    </div>
                  )}
                  {c.image && (
                    <img src={c.image} alt={section.title} loading="lazy" className="mx-auto max-h-96 object-cover rounded-lg shadow-luxury mt-4" />
                  )}
                  {c.ctaText && (
                    <div className="pt-3">
                      <Link to={c.ctaUrl || '/shop'} className={isDark ? 'btn-white' : 'btn-primary'}>
                        {c.ctaText} <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          default:
            return null;
        }
      })}
    </>
  );
}
