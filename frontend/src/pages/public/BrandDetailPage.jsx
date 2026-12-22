import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Store, ArrowRight } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import ProductCard from '../../components/products/ProductCard';
import { ProductGridSkeleton, PageLoader } from '../../components/common/LoadingSkeleton';
import { api } from '../../services/api';

export default function BrandDetailPage() {
  const { slug } = useParams();
  const [brand, setBrand] = useState(null);
  const [products, setProducts] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [brandRes, prodRes] = await Promise.all([
          api.get(`/brands/${slug}`),
          api.get(`/products?brand=${encodeURIComponent(slug)}&limit=24`),
        ]);
        if (!active) return;
        setBrand(brandRes.brand);
        setProducts(prodRes.products || []);
        if ((prodRes.products || []).length === 0) {
          const recRes = await api.get('/products?bestseller=true&limit=4');
          if (active) setRecommended(recRes.products || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Brand not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <PageLoader />;
  if (error || !brand) {
    return (
      <div className="container-luxury py-20 text-center">
        <h1 className="font-serif text-3xl text-charcoal mb-3">Brand Not Found</h1>
        <p className="text-sm text-neutral-500 mb-6">{error}</p>
        <Link to="/brands" className="btn-primary">Back to Brands</Link>
      </div>
    );
  }

  return (
    <>
      <SEO title={brand.name} description={brand.description} />

      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-10 sm:py-12">
          <Breadcrumbs items={[{ label: 'Brands', to: '/brands' }, { label: brand.name }]} />
          <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-burgundy">
                {brand.isHouseBrand ? "Zuby's Collection Signature Line" : 'Brand Directory'}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-1">
                {brand.name}
              </h1>
              {brand.description && (
                <p className="text-sm text-neutral-600 mt-2 max-w-2xl leading-relaxed">
                  {brand.description}
                </p>
              )}
            </div>
            <Link to="/shop" className="btn-outline self-start">
              Browse Full Store
            </Link>
          </div>
        </div>
      </div>

      <div className="container-luxury py-10 sm:py-12">
        {products.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="space-y-12">
            <div className="bg-white border border-softgray p-8 sm:p-10 text-center max-w-2xl mx-auto">
              <Store className="w-10 h-10 text-burgundy mx-auto mb-3" strokeWidth={1.5} />
              <h2 className="font-serif text-2xl font-semibold text-charcoal">
                {brand.name} Online Stock Updating
              </h2>
              <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                Authentic {brand.name} inventory is added directly by our merchandising team once verified studio photography and stock counts are received. Contact our store team for current boutique availability, or explore our ready-to-ship collections below.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/contact" className="btn-primary">Inquire In-Store Stock</Link>
                <Link to="/shop" className="btn-outline">Shop Ready-to-Ship</Link>
              </div>
            </div>

            {recommended.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-serif text-2xl font-semibold text-charcoal">
                    Recommended Ready-to-Ship Pieces
                  </h3>
                  <Link to="/shop" className="text-xs font-semibold uppercase tracking-wider text-burgundy inline-flex items-center gap-1">
                    View All <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  {recommended.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
