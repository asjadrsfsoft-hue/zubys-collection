import { Heart } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import ProductCard from '../../components/products/ProductCard';
import EmptyState from '../../components/common/EmptyState';
import { useWishlist } from '../../contexts/WishlistContext';

export default function WishlistPage() {
  const { items, loading } = useWishlist();

  return (
    <>
      <SEO title="My Wishlist" description="Your saved fashion pieces at Zuby's Collection." />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-9">
          <Breadcrumbs items={[{ label: 'Wishlist' }]} />
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-4">
            Saved Wishlist ({items.length})
          </h1>
        </div>
      </div>

      <div className="container-luxury py-12">
        {loading ? (
          <p className="text-sm text-neutral-500">Loading your wishlist...</p>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart icon on any piece you love to save it here for later."
            actionLabel="Explore Collection"
            actionTo="/shop"
          />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
