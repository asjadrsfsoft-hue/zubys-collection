import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShoppingBag,
  Heart,
  Truck,
  RotateCcw,
  ShieldCheck,
  Star,
  Check,
  ChevronDown,
  ZoomIn,
  MessageCircle,
  Zap,
} from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import ProductCard from '../../components/products/ProductCard';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import { api } from '../../services/api';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useAuth } from '../../contexts/AuthContext';
import { useStore } from '../../contexts/StoreContext';
import { useToast } from '../../contexts/ToastContext';
import { formatPKR, formatDate, getRecentlyViewed, pushRecentlyViewed } from '../../utils/format';
import { getCompanyWhatsAppDigits, buildWhatsAppUrl, buildProductWhatsAppMessage } from '../../utils/whatsapp';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, buyNow } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { user } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50, active: false });
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [openAccordion, setOpenAccordion] = useState('specs');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review form
  const [reviewForm, setReviewForm] = useState({
    reviewerName: '',
    rating: 5,
    title: '',
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (user?.fullName) {
      setReviewForm((f) => ({ ...f, reviewerName: f.reviewerName || user.fullName }));
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get(`/products/slug/${slug}`);
        if (!active) return;
        const p = data.product;
        setProduct(p);
        setRelated(data.relatedProducts || []);
        setActiveImage(0);
        const firstAvailable = p.variants?.find((v) => v.stockQuantity > 0) || p.variants?.[0] || null;
        setSelectedVariant(firstAvailable);
        setQty(1);
        pushRecentlyViewed(p);
        setRecentlyViewed(getRecentlyViewed().filter((item) => item.slug !== p.slug).slice(0, 4));
      } catch (err) {
        if (active) setError(err.message || 'Product not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <PageLoader />;
  if (error || !product) {
    return (
      <div className="container-luxury py-20 text-center">
        <h1 className="font-serif text-3xl text-charcoal mb-3">Product Not Found</h1>
        <p className="text-sm text-neutral-500 mb-6">{error}</p>
        <Link to="/shop" className="btn-primary">Return to Shop</Link>
      </div>
    );
  }

  const images = product.images?.length
    ? product.images
    : [{ url: '/images/products/ladies-embroidered-lawn.webp', altText: product.name }];
  const currentImg = images[activeImage] || images[0];
  const hasSale = product.salePrice && product.salePrice > 0 && product.salePrice < product.price;
  const effectivePrice = (hasSale ? product.salePrice : product.price) + (selectedVariant?.priceModifier || 0);
  const availableStock = selectedVariant ? selectedVariant.stockQuantity : product.effectiveStock;

  const handleAddToCart = async () => {
    setAdding(true);
    await addToCart(product.id, selectedVariant?.id || null, qty, true);
    setAdding(false);
  };

  const handleBuyNow = async () => {
    setBuyingNow(true);
    const ok = await buyNow(product.id, selectedVariant?.id || null, qty);
    setBuyingNow(false);
    if (ok) navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await api.post('/reviews', {
        productId: product.id,
        ...reviewForm,
      });
      showToast(res.message || 'Review submitted for approval.');
      setReviewForm({ reviewerName: user?.fullName || '', rating: 5, title: '', comment: '' });
    } catch (err) {
      showToast(err.message || 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const productJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      image: images.map((i) => `${window.location.origin}${i.url}`),
      description: product.shortDescription || product.description,
      brand: { '@type': 'Brand', name: product.brand?.name || "Zuby's Collection" },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'PKR',
        price: effectivePrice,
        availability: availableStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: window.location.href,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: window.location.origin },
        { '@type': 'ListItem', position: 2, name: product.category?.name || 'Shop', item: `${window.location.origin}/${product.category?.slug || 'shop'}` },
        { '@type': 'ListItem', position: 3, name: product.name, item: window.location.href },
      ],
    },
  ];

  return (
    <>
      <SEO
        title={product.seoTitle || product.name}
        description={product.seoDescription || product.shortDescription}
        image={currentImg.url}
        type="product"
        jsonLd={productJsonLd}
      />

      <div className="container-luxury py-6 sm:py-10">
        <Breadcrumbs
          items={[
            { label: product.category?.name || 'Shop', to: `/${product.category?.slug || 'shop'}` },
            ...(product.subcategory
              ? [{ label: product.subcategory.name, to: `/shop` }]
              : []),
            { label: product.name },
          ]}
        />

        {/* Product Main Grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: Gallery with Interactive Zoom */}
          <div className="lg:col-span-6 space-y-3">
            <div
              className="relative aspect-[3/4] bg-ivory-card overflow-hidden border border-softgray cursor-zoom-in"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setZoomOrigin({ x, y, active: true });
              }}
              onMouseLeave={() => setZoomOrigin((z) => ({ ...z, active: false }))}
            >
              <motion.img
                key={currentImg.url}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                src={currentImg.url}
                alt={currentImg.altText || product.name}
                style={{
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transform: zoomOrigin.active ? 'scale(1.65)' : 'scale(1)',
                }}
                className="w-full h-full object-cover object-top transition-transform duration-200 ease-out"
              />
              {product.discountPercent > 0 && (
                <span className="absolute top-4 left-4 bg-burgundy text-white text-xs font-bold uppercase tracking-wider px-3 py-1">
                  {product.discountPercent}% OFF
                </span>
              )}
              <span className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-3 right-3 bg-white/85 backdrop-blur-sm px-2.5 py-1 text-[11px] text-neutral-600 pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5" /> Hover to zoom
              </span>
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                {images.map((img, i) => (
                  <button
                    key={img.id || i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`aspect-[3/4] overflow-hidden border-2 transition-all bg-ivory-card ${
                      i === activeImage ? 'border-burgundy' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt={img.altText || product.name} className="w-full h-full object-cover object-top" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Details & Purchase Controls */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="bg-white border border-softgray p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/brands/${product.brand?.slug || 'zubys-atelier'}`}
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-burgundy hover:underline"
                >
                  {product.brand?.name}
                </Link>
                <span className="text-xs text-neutral-400">SKU: {selectedVariant?.sku || product.sku}</span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-charcoal mt-2 leading-tight">
                {product.name}
              </h1>

              {/* Rating Summary */}
              {product.reviewCount > 0 && (
                <div className="flex items-center gap-2 mt-2.5">
                  <div className="flex items-center text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < Math.round(product.averageRating) ? 'fill-current' : 'text-neutral-300'}`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-neutral-500">
                    {product.averageRating} ({product.reviewCount} reviews)
                  </span>
                </div>
              )}

              {/* Price */}
              <div className="mt-5 pb-5 border-b border-softgray flex flex-wrap items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-bold text-charcoal">
                  {formatPKR(effectivePrice)}
                </span>
                {hasSale && (
                  <>
                    <span className="text-base text-neutral-400 line-through">
                      {formatPKR(product.price)}
                    </span>
                    <span className="bg-burgundy-50 text-burgundy text-xs font-bold px-2.5 py-0.5 uppercase tracking-wider">
                      Save {product.discountPercent}%
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-neutral-600 mt-5 leading-relaxed">{product.description}</p>

              {/* Color Swatches */}
              {product.availableColors?.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal mb-2.5">
                    Color: <span className="font-normal text-neutral-600">{selectedVariant?.color || product.availableColors[0].name}</span>
                  </p>
                  <div className="flex items-center gap-2.5">
                    {product.availableColors.map((c) => {
                      const active = selectedVariant?.color === c.name;
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => {
                            const match = product.variants.find((v) => v.color === c.name && v.stockQuantity > 0)
                              || product.variants.find((v) => v.color === c.name);
                            if (match) setSelectedVariant(match);
                          }}
                          title={c.name}
                          className={`w-8 h-8 rounded-full border-2 p-0.5 transition-all ${
                            active ? 'border-burgundy scale-105' : 'border-softgray'
                          }`}
                        >
                          <span
                            className="block w-full h-full rounded-full border border-black/10"
                            style={{ backgroundColor: c.hex }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Selector */}
              {product.variants?.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                      Select Size
                    </p>
                    <span className="text-xs text-neutral-500">
                      {availableStock > 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <Check className="w-3.5 h-3.5" /> In Stock ({availableStock} left)
                        </span>
                      ) : (
                        <span className="text-rose-600 font-medium">Out of Stock</span>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => {
                      const active = selectedVariant?.id === v.id;
                      const oos = v.stockQuantity <= 0;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={oos}
                          onClick={() => {
                            setSelectedVariant(v);
                            setQty(1);
                          }}
                          className={`min-w-[52px] px-4 py-2.5 text-xs font-semibold border transition-all ${
                            active
                              ? 'bg-charcoal text-white border-charcoal'
                              : oos
                                ? 'border-softgray text-neutral-300 line-through cursor-not-allowed bg-neutral-50'
                                : 'border-softgray text-charcoal hover:border-charcoal bg-white'
                          }`}
                        >
                          {v.size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & CTA Buttons */}
              <div className="mt-7 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="inline-flex items-center justify-between sm:justify-start border border-softgray bg-white">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-11 h-12 text-charcoal hover:bg-ivory font-medium"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-12 text-center text-sm font-semibold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(Math.max(1, availableStock), q + 1))}
                      className="w-11 h-12 text-charcoal hover:bg-ivory font-medium"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={availableStock <= 0 || adding || buyingNow}
                    onClick={handleAddToCart}
                    className="btn-dark flex-1 py-3.5"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {availableStock <= 0 ? 'Out of Stock' : adding ? 'Adding to Bag...' : 'Add to Bag'}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    className={`px-4 h-12 border flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                      isWishlisted(product.id)
                        ? 'border-burgundy bg-burgundy-50 text-burgundy'
                        : 'border-softgray text-charcoal hover:border-charcoal'
                    }`}
                    aria-label="Save to wishlist"
                  >
                    <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={availableStock <= 0 || buyingNow || adding}
                  onClick={handleBuyNow}
                  className="btn-primary w-full py-3.5 shadow-sm"
                >
                  <Zap className="w-4 h-4" />
                  {availableStock <= 0 ? 'Out of Stock' : buyingNow ? 'Opening Checkout...' : 'Buy Now — Instant Checkout'}
                </button>
              </div>

              {/* Direct Product WhatsApp Chat / Quick Order Button */}
              {settings.whatsapp_chat_enabled !== 'false' && (
                <a
                  href={buildWhatsAppUrl(
                    getCompanyWhatsAppDigits(settings),
                    buildProductWhatsAppMessage({ product, variant: selectedVariant, quantity: qty })
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 w-full py-3 px-5 bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2.5 transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  Order / Chat About This Product on WhatsApp
                </a>
              )}

              {/* Trust Badges */}
              <div className="mt-7 pt-6 border-t border-softgray grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-neutral-600">
                <div className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4 text-burgundy shrink-0" />
                  <span>Nationwide Delivery across Pakistan</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <RotateCcw className="w-4 h-4 text-burgundy shrink-0" />
                  <span>7-Day Easy Exchange Policy</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-burgundy shrink-0" />
                  <span>Cash on Delivery &amp; Bank Transfer</span>
                </div>
              </div>

              {/* Accordions: Specs, Shipping, Returns */}
              <div className="mt-7 divide-y divide-softgray border-t border-softgray">
                {[
                  {
                    id: 'specs',
                    label: 'Fabric & Product Specifications',
                    content: product.specifications ? (
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                        {Object.entries(product.specifications).map(([k, v]) => (
                          <div key={k} className="flex justify-between sm:block py-1 border-b border-softgray/60 sm:border-0">
                            <dt className="text-neutral-400 uppercase tracking-wider text-[10px]">{k}</dt>
                            <dd className="text-charcoal font-medium mt-0.5">{String(v)}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-xs text-neutral-600">Crafted with premium Pakistani textiles. Follow care instructions on garment label.</p>
                    ),
                  },
                  {
                    id: 'shipping',
                    label: 'Shipping & Delivery',
                    content: (
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        Orders within Rawalpindi, Islamabad, Lahore, and Karachi are typically delivered within 2–4 working days. Other cities across Pakistan take 3–6 working days. Free nationwide shipping applies automatically on qualifying orders.
                      </p>
                    ),
                  },
                  {
                    id: 'returns',
                    label: 'Return & Exchange Policy',
                    content: (
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        Unworn, unwashed articles with original tags intact may be exchanged within 7 days of delivery. Unstitched fabrics must remain uncut. Visit our{' '}
                        <Link to="/returns" className="text-burgundy underline">Returns Policy</Link> for full guidelines.
                      </p>
                    ),
                  },
                ].map((acc) => (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(openAccordion === acc.id ? '' : acc.id)}
                      className="w-full py-4 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
                    >
                      <span>{acc.label}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${openAccordion === acc.id ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {openAccordion === acc.id && <div className="pb-4">{acc.content}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="mt-16 pt-12 border-t border-softgray grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-2xl font-semibold text-charcoal mb-6">
              Customer Reviews ({product.reviews?.length || 0})
            </h2>
            {!product.reviews?.length ? (
              <div className="bg-white border border-softgray p-6 text-sm text-neutral-500">
                No approved reviews for this piece yet. Share your experience with fabric quality and fit!
              </div>
            ) : (
              <div className="space-y-4">
                {product.reviews.map((r) => (
                  <div key={r.id} className="bg-white border border-softgray p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-charcoal">{r.reviewerName}</span>
                        {r.isVerified && (
                          <span className="text-[10px] uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2 py-0.5 font-semibold">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-neutral-400">{formatDate(r.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-500 mt-1.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-current' : 'text-neutral-300'}`} />
                      ))}
                    </div>
                    {r.title && <p className="text-sm font-semibold text-charcoal mt-2">{r.title}</p>}
                    <p className="text-sm text-neutral-600 mt-1 leading-relaxed">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleReviewSubmit} className="bg-white border border-softgray p-6 space-y-4">
              <h3 className="font-serif text-xl font-semibold text-charcoal">Write a Review</h3>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Your Name *
                </label>
                <input
                  required
                  value={reviewForm.reviewerName}
                  onChange={(e) => setReviewForm((f) => ({ ...f, reviewerName: e.target.value }))}
                  className="input-luxury"
                  placeholder="Enter your name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Rating *
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                      className="p-1"
                    >
                      <Star
                        className={`w-5 h-5 ${star <= reviewForm.rating ? 'text-amber-500 fill-current' : 'text-neutral-300'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Review Title
                </label>
                <input
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                  className="input-luxury"
                  placeholder="e.g. Exquisite lawn & embroidery"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Review Comment *
                </label>
                <textarea
                  required
                  rows={3}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  className="input-luxury"
                  placeholder="Share thoughts on fabric quality, sizing, and stitching..."
                />
              </div>
              <button type="submit" disabled={submittingReview} className="btn-dark w-full">
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-softgray">
            <h2 className="section-heading text-center mb-8">YOU MAY ALSO LIKE</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <section className="mt-14 pt-10 border-t border-softgray">
            <h2 className="section-heading text-center mb-8">RECENTLY VIEWED</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewed.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
