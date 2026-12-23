import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Eye, ShoppingBag, MessageCircle, Zap } from 'lucide-react';
import { formatPKR } from '../../utils/format';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useStore } from '../../contexts/StoreContext';
import { getCompanyWhatsAppDigits, buildWhatsAppUrl, buildProductWhatsAppMessage } from '../../utils/whatsapp';
import QuickViewModal from './QuickViewModal';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart, buyNow } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { settings } = useStore();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const hasSale = product.salePrice && product.salePrice > 0 && product.salePrice < product.price;
  const displayPrice = hasSale ? product.salePrice : product.price;
  const imgUrl = product.featuredImage || product.images?.[0]?.url || '/images/products/ladies-embroidered-lawn.webp';
  const waDigits = getCompanyWhatsAppDigits(settings);
  const waEnabled = settings.whatsapp_chat_enabled !== 'false' && Boolean(waDigits);
  const waUrl = waEnabled
    ? buildWhatsAppUrl(waDigits, buildProductWhatsAppMessage({ product, variant: product.variants?.[0] || null, quantity: 1 }))
    : '';

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!product.inStock) return;
    setAdding(true);
    const defaultVariant = product.variants?.find((v) => v.stockQuantity > 0) || product.variants?.[0];
    await addToCart(product.id, defaultVariant?.id || null, 1, true);
    setAdding(false);
  };

  const handleBuyNow = async (e) => {
    e.preventDefault();
    if (!product.inStock) return;
    setBuyingNow(true);
    const defaultVariant = product.variants?.find((v) => v.stockQuantity > 0) || product.variants?.[0];
    const ok = await buyNow(product.id, defaultVariant?.id || null, 1);
    setBuyingNow(false);
    if (ok) navigate('/checkout');
  };

  return (
    <>
      <motion.article
        whileHover={{ y: -3 }}
        transition={{ duration: 0.25 }}
        className="group bg-white border border-softgray flex flex-col transition-shadow duration-300 hover:shadow-luxury"
      >
        {/* Product Image Container */}
        <div className="relative aspect-[3/4] overflow-hidden bg-ivory-card">
          <Link to={`/product/${product.slug}`} className="block w-full h-full">
            <img
              src={imgUrl}
              alt={product.name}
              loading="lazy"
              className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </Link>

          {/* Top Left Badges */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 pointer-events-none">
            {product.discountPercent > 0 && (
              <span className="bg-burgundy text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                {product.discountPercent}% OFF
              </span>
            )}
            {product.isNewArrival && !product.discountPercent && (
              <span className="bg-charcoal text-white text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5">
                NEW
              </span>
            )}
            {!product.inStock && (
              <span className="bg-neutral-800/90 text-white text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5">
                SOLD OUT
              </span>
            )}
          </div>

          {/* Top Right Actions (Wishlist + Quick View) */}
          <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              onClick={() => toggleWishlist(product)}
              className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors ${
                wishlisted
                  ? 'bg-burgundy text-white'
                  : 'bg-white/90 text-charcoal hover:bg-burgundy hover:text-white'
              }`}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
            </motion.button>
            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              className="w-8 h-8 rounded-full bg-white/90 text-charcoal hover:bg-charcoal hover:text-white flex items-center justify-center shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
              aria-label={`Quick view ${product.name}`}
            >
              <Eye className="w-4 h-4" />
            </button>
            {waEnabled && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="w-8 h-8 rounded-full bg-[#25D366] text-white hover:bg-[#1EBE5D] flex items-center justify-center shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                aria-label={`Chat on WhatsApp about ${product.name}`}
                title="Order / Chat on WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Product Info */}
        <div className="p-3.5 sm:p-4 flex flex-col flex-1">
          <Link to={`/product/${product.slug}`} className="group/title">
            <h3 className="text-sm font-medium text-charcoal line-clamp-1 group-hover/title:text-burgundy transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-neutral-500 mt-0.5">
            {product.brand?.name || "Zuby's Collection"}
          </p>

          {/* Price Row */}
          <div className="mt-2 mb-3.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-sm font-bold text-charcoal">{formatPKR(displayPrice)}</span>
            {hasSale && (
              <>
                <span className="text-xs text-neutral-400 line-through">{formatPKR(product.price)}</span>
                <span className="text-[11px] font-semibold text-burgundy">
                  {product.discountPercent}% OFF
                </span>
              </>
            )}
          </div>

          <div className="mt-auto space-y-1.5">
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!product.inStock || buyingNow || adding}
              className="w-full py-2.5 bg-burgundy text-white text-[11px] font-semibold uppercase tracking-[0.14em] transition-all duration-300 hover:bg-burgundy-dark disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              {!product.inStock ? 'Out of Stock' : buyingNow ? 'Opening Checkout...' : 'Buy Now'}
            </button>
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={!product.inStock || adding || buyingNow}
              className="w-full py-2 border border-charcoal/70 text-charcoal text-[11px] font-semibold uppercase tracking-[0.14em] transition-all duration-300 hover:bg-charcoal hover:text-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {adding ? 'Adding...' : 'Add to Bag'}
            </button>
          </div>
        </div>
      </motion.article>

      {quickViewOpen && (
        <QuickViewModal product={product} onClose={() => setQuickViewOpen(false)} />
      )}
    </>
  );
}
