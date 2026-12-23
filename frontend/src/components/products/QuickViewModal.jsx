import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ShoppingBag, Heart, Check, Zap } from 'lucide-react';
import { formatPKR } from '../../utils/format';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { modalBackdrop, modalPanel } from '../../animations/variants';

export default function QuickViewModal({ product, onClose }) {
  const navigate = useNavigate();
  const { addToCart, buyNow } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const variants = product.variants || [];
  const [selectedVariant, setSelectedVariant] = useState(
    variants.find((v) => v.stockQuantity > 0) || variants[0] || null
  );
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  const hasSale = product.salePrice && product.salePrice > 0 && product.salePrice < product.price;
  const price = hasSale ? product.salePrice : product.price;
  const imgUrl = product.featuredImage || product.images?.[0]?.url;
  const availableStock = selectedVariant ? selectedVariant.stockQuantity : product.effectiveStock;

  const handleAdd = async () => {
    setAdding(true);
    const ok = await addToCart(product.id, selectedVariant?.id || null, qty, true);
    setAdding(false);
    if (ok) onClose();
  };

  const handleBuyNow = async () => {
    setBuyingNow(true);
    const ok = await buyNow(product.id, selectedVariant?.id || null, qty);
    setBuyingNow(false);
    if (ok) {
      onClose();
      navigate('/checkout');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          variants={modalBackdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        />
        <motion.div
          variants={modalPanel}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="relative bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl grid grid-cols-1 md:grid-cols-2"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 text-charcoal hover:bg-charcoal hover:text-white flex items-center justify-center transition-colors"
            aria-label="Close quick view"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="bg-ivory-card aspect-[3/4] md:aspect-auto">
            <img src={imgUrl} alt={product.name} className="w-full h-full object-cover object-top" />
          </div>

          <div className="p-6 sm:p-7 flex flex-col">
            <p className="text-[11px] uppercase tracking-[0.18em] text-burgundy font-semibold">
              {product.brand?.name}
            </p>
            <h2 className="font-serif text-2xl font-semibold text-charcoal mt-1">{product.name}</h2>
            <p className="text-xs text-neutral-500 mt-1">SKU: {selectedVariant?.sku || product.sku}</p>

            <div className="flex items-baseline gap-2.5 mt-4">
              <span className="text-xl font-bold text-charcoal">{formatPKR(price)}</span>
              {hasSale && (
                <>
                  <span className="text-sm text-neutral-400 line-through">{formatPKR(product.price)}</span>
                  <span className="text-xs font-semibold text-burgundy">{product.discountPercent}% OFF</span>
                </>
              )}
            </div>

            <p className="text-sm text-neutral-600 mt-4 leading-relaxed line-clamp-3">
              {product.shortDescription || product.description}
            </p>

            {variants.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-charcoal mb-2">
                  Select Size {selectedVariant?.color ? `— ${selectedVariant.color}` : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => {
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
                        className={`min-w-[44px] px-3 py-2 text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-charcoal text-white border-charcoal'
                            : oos
                              ? 'border-softgray text-neutral-300 line-through cursor-not-allowed'
                              : 'border-softgray text-charcoal hover:border-charcoal'
                        }`}
                      >
                        {v.size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              <div className="inline-flex items-center border border-softgray">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-10 text-charcoal hover:bg-ivory"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-medium">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, availableStock), q + 1))}
                  className="w-9 h-10 text-charcoal hover:bg-ivory"
                >
                  +
                </button>
              </div>
              <span className="text-xs text-neutral-500">
                {availableStock > 0 ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <Check className="w-3.5 h-3.5" /> In Stock ({availableStock})
                  </span>
                ) : (
                  <span className="text-rose-600 font-medium">Out of Stock</span>
                )}
              </span>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={availableStock <= 0 || buyingNow || adding}
                onClick={handleBuyNow}
                className="btn-primary w-full py-3"
              >
                <Zap className="w-4 h-4" />
                {availableStock <= 0 ? 'Out of Stock' : buyingNow ? 'Opening Checkout...' : 'Buy Now'}
              </button>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={availableStock <= 0 || adding || buyingNow}
                  onClick={handleAdd}
                  className="btn-dark flex-1"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {adding ? 'Adding...' : 'Add to Bag'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  className={`px-3.5 border transition-colors ${
                    isWishlisted(product.id)
                      ? 'border-burgundy text-burgundy bg-burgundy-50'
                      : 'border-softgray text-charcoal hover:border-charcoal'
                  }`}
                  aria-label="Toggle wishlist"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            <Link
              to={`/product/${product.slug}`}
              onClick={onClose}
              className="mt-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500 hover:text-burgundy underline underline-offset-4"
            >
              View Full Product Details
            </Link>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
