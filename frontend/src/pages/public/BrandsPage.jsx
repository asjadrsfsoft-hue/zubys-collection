import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import { useStore } from '../../contexts/StoreContext';

export default function BrandsPage() {
  const { brands } = useStore();
  const houseBrands = brands.filter((b) => b.isHouseBrand);
  const designerDirectory = brands.filter((b) => !b.isHouseBrand);

  return (
    <>
      <SEO
        title="Our Brands"
        description="Explore Pakistani designer labels and Zuby's Collection signature house lines."
      />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-9 sm:py-12">
          <Breadcrumbs items={[{ label: 'Brands' }]} />
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-4">
            Our Brands Directory
          </h1>
          <p className="text-sm text-neutral-500 mt-2 max-w-2xl">
            Browse Zuby&apos;s Collection signature studio lines alongside our multi-brand Pakistani fashion directory.
          </p>
        </div>
      </div>

      <div className="container-luxury py-12 space-y-14">
        {/* House Lines */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-burgundy mb-2">
            Signature In-Stock Lines
          </p>
          <h2 className="font-serif text-2xl font-semibold text-charcoal mb-6">
            Zuby&apos;s Collection House Labels
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {houseBrands.map((b) => (
              <Link
                key={b.id}
                to={`/brands/${b.slug}`}
                className="group bg-white border border-softgray p-7 hover:border-burgundy/40 hover:shadow-luxury transition-all flex flex-col justify-between"
              >
                <div>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-burgundy font-semibold">
                    {b._count?.products || 0} Pieces Available
                  </span>
                  <h3 className="font-serif text-2xl font-semibold text-charcoal mt-2 group-hover:text-burgundy transition-colors">
                    {b.name}
                  </h3>
                  <p className="text-sm text-neutral-600 mt-3 leading-relaxed">{b.description}</p>
                </div>
                <span className="inline-flex items-center gap-2 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal group-hover:text-burgundy">
                  Shop Collection <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Designer Directory */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-burgundy mb-2">
            Pakistani Fashion Directory
          </p>
          <h2 className="font-serif text-2xl font-semibold text-charcoal mb-2">
            Featured Multi-Brand Labels
          </h2>
          <p className="text-xs text-neutral-500 mb-6 max-w-2xl">
            Zuby&apos;s Collection is an independent multi-brand retailer. Brand listings below reflect our curated catalog organization and are managed through our store inventory; listing a brand does not imply an official partnership or authorization.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {designerDirectory.map((b) => (
              <Link
                key={b.id}
                to={`/brands/${b.slug}`}
                className="group bg-white border border-softgray p-6 hover:border-charcoal/40 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-xl font-semibold text-charcoal group-hover:text-burgundy transition-colors">
                      {b.name}
                    </h3>
                    <span className="text-[11px] text-neutral-500">
                      {b._count?.products || 0} Online SKUs
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-2.5 leading-relaxed">
                    {b.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-burgundy">
                  View Brand Page <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
