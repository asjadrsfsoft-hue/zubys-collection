import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Scissors, Truck, ShieldCheck } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import SectionRenderer from '../../components/common/SectionRenderer';
import { api } from '../../services/api';

export default function AboutPage() {
  const [cms, setCms] = useState(null);
  const [sections, setSections] = useState([]);

  useEffect(() => {
    api
      .get('/pages/about')
      .then((res) => {
        setCms(res.page);
        setSections(res.sections || []);
      })
      .catch(() => {});
  }, []);

  const title = cms?.title || "Curating Pakistan's Finest Fashion Under One Roof";
  const subtitle = cms?.subtitle || 'Our Heritage & Vision';
  const heroImage = cms?.heroImage || '/images/campaigns/hero-desktop.webp';
  const body =
    cms?.body ||
    "Zuby's Collection was established with a singular purpose: to make timeless Pakistani craftsmanship, contemporary prêt-à-porter, tailored menswear, and versatile western styling effortlessly accessible to discerning shoppers across Pakistan.\n\nFrom intricately embroidered Swiss lawn and festive crinkle chiffon for women, to long-staple Egyptian cotton kurtas and structured tropical wool suiting for men, every piece in our catalog is selected for fabric authenticity, silhouette precision, and enduring seasonal value.";

  return (
    <>
      <SEO title={cms?.seoTitle || 'About Us'} description={cms?.seoDescription || subtitle} />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-10 sm:py-14">
          <Breadcrumbs items={[{ label: 'About Us' }]} />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-burgundy mt-5">
            {subtitle}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-charcoal mt-2 max-w-3xl leading-tight">
            {title}
          </h1>
        </div>
      </div>

      <div className="container-luxury py-14 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <img
              src={heroImage}
              alt={title}
              className="w-full aspect-[16/10] object-cover shadow-luxury"
            />
          </div>
          <div className="lg:col-span-6 space-y-4 text-sm sm:text-base text-neutral-600 leading-relaxed whitespace-pre-line">
            <h2 className="font-serif text-3xl font-semibold text-charcoal">
              Modern Elegance Meets Traditional Pakistani Craft
            </h2>
            <p>{body}</p>
            <div className="pt-3 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-primary">Explore Collection</Link>
              <Link to="/contact" className="btn-outline">Visit or Contact Us</Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Sparkles, title: 'Curated Authenticity', text: 'Every seasonal edit is inspected for fabric weave, colorfastness, and embroidery finishing.' },
            { icon: Scissors, title: 'Ladies, Gents & Western', text: 'A complete family wardrobe spanning unstitched lawn, festive formals, suiting, and casuals.' },
            { icon: Truck, title: 'Nationwide Delivery', text: 'Reliable tracked courier dispatch to every major city and town across Pakistan.' },
            { icon: ShieldCheck, title: 'Transparent Care', text: 'Honest pricing in PKR, clear 7-day exchange policies, and responsive client support.' },
          ].map((item) => (
            <div key={item.title} className="bg-white border border-softgray p-6">
              <item.icon className="w-6 h-6 text-burgundy mb-4" strokeWidth={1.6} />
              <h3 className="font-serif text-xl font-semibold text-charcoal mb-2">{item.title}</h3>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </div>

      {sections.length > 0 && <SectionRenderer sections={sections} />}
    </>
  );
}
