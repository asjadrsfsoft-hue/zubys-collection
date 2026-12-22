import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Truck, RotateCcw, Shield, FileText } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import SectionRenderer from '../../components/common/SectionRenderer';
import { useStore } from '../../contexts/StoreContext';
import { api } from '../../services/api';
import { formatPKR } from '../../utils/format';

function useCmsSystemPage(slug) {
  const [data, setData] = useState({ page: null, sections: [] });
  useEffect(() => {
    api
      .get(`/pages/${slug}`)
      .then((res) => setData({ page: res.page, sections: res.sections || [] }))
      .catch(() => {});
  }, [slug]);
  return data;
}

function PolicyShell({ title, breadcrumb, subtitle, sections = [], children }) {
  return (
    <>
      <SEO title={title} description={subtitle} />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-10">
          <Breadcrumbs items={[{ label: breadcrumb }]} />
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-4">{title}</h1>
          {subtitle && <p className="text-sm text-neutral-500 mt-1.5 max-w-2xl">{subtitle}</p>}
        </div>
      </div>
      <div className="container-luxury py-12 max-w-4xl">{children}</div>
      {sections.length > 0 && <SectionRenderer sections={sections} />}
    </>
  );
}

const DEFAULT_FAQS = [
  {
    q: 'How long does delivery take across Pakistan?',
    a: 'Orders to major cities typically arrive within 2–4 working days after confirmation. Remote locations take 4–6 working days.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We support Cash on Delivery (COD) nationwide as well as verified Bank Transfer.',
  },
];

export function FaqsPage() {
  const { page, sections } = useCmsSystemPage('faqs');
  const [openIdx, setOpenIdx] = useState(0);

  let faqs = DEFAULT_FAQS;
  if (page?.body) {
    try {
      const parsed = JSON.parse(page.body);
      if (Array.isArray(parsed) && parsed.length > 0) faqs = parsed;
    } catch {
      // keep defaults
    }
  }

  return (
    <PolicyShell
      title={page?.title || 'Frequently Asked Questions'}
      breadcrumb="FAQs"
      subtitle={page?.subtitle || "Answers to the most common questions about ordering, sizing, shipping, and exchanges at Zuby's Collection."}
      sections={sections}
    >
      <div className="bg-white border border-softgray divide-y divide-softgray">
        {faqs.map((item, idx) => (
          <div key={item.q + idx} className="px-6 py-5">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="w-full flex items-center justify-between gap-4 text-left"
            >
              <span className="font-medium text-charcoal text-sm sm:text-base">{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-burgundy shrink-0 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`}
              />
            </button>
            {openIdx === idx && (
              <p className="mt-3 text-sm text-neutral-600 leading-relaxed">{item.a}</p>
            )}
          </div>
        ))}
      </div>
    </PolicyShell>
  );
}

export function ShippingPage() {
  const { settings } = useStore();
  const { page, sections } = useCmsSystemPage('shipping');
  const fee = parseFloat(settings.shipping_charges || '250');
  const threshold = parseFloat(settings.free_shipping_threshold || '5000');

  return (
    <PolicyShell
      title={page?.title || 'Shipping & Delivery'}
      breadcrumb="Shipping & Delivery"
      subtitle={page?.subtitle || 'Nationwide courier delivery rates, dispatch schedules, and order verification details across Pakistan.'}
      sections={sections}
    >
      <div className="bg-white border border-softgray p-7 sm:p-9 space-y-6 text-sm text-neutral-600 leading-relaxed">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-ivory p-5 border border-softgray">
            <Truck className="w-5 h-5 text-burgundy mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider text-charcoal">Standard Nationwide Rate</p>
            <p className="text-xl font-bold text-charcoal mt-1">{formatPKR(fee)}</p>
          </div>
          <div className="bg-ivory p-5 border border-softgray">
            <Shield className="w-5 h-5 text-burgundy mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider text-charcoal">Free Shipping Threshold</p>
            <p className="text-xl font-bold text-burgundy mt-1">Orders over {formatPKR(threshold)}</p>
          </div>
        </div>
        <div className="whitespace-pre-line">
          {page?.body ||
            'All Cash on Delivery orders are verified via phone or WhatsApp before dispatch. Standard transit time is 2–4 working days for major cities and 4–6 working days for other cities across Pakistan.'}
        </div>
        <p>
          Check live parcel progress anytime on our{' '}
          <Link to="/track-order" className="text-burgundy underline">Track Your Order</Link> page.
        </p>
      </div>
    </PolicyShell>
  );
}

export function ReturnsPage() {
  const { page, sections } = useCmsSystemPage('returns');
  return (
    <PolicyShell
      title={page?.title || 'Return & Exchange Policy'}
      breadcrumb="Returns & Exchanges"
      subtitle={page?.subtitle || 'Clear, fair exchange and return guidelines to ensure you shop with confidence.'}
      sections={sections}
    >
      <div className="bg-white border border-softgray p-7 sm:p-9 space-y-5 text-sm text-neutral-600 leading-relaxed">
        <div className="flex items-center gap-3 text-burgundy font-semibold text-xs uppercase tracking-wider">
          <RotateCcw className="w-5 h-5" /> 7-Day Exchange Window
        </div>
        <div className="whitespace-pre-line">
          {page?.body ||
            "Unworn, unwashed garments with original tags and packaging intact may be exchanged within 7 days of delivery. Contact our client care team with your order number to initiate an exchange."}
        </div>
        <p>
          Need assistance? Visit our <Link to="/contact" className="text-burgundy underline">Contact Us</Link> page.
        </p>
      </div>
    </PolicyShell>
  );
}

export function PrivacyPolicyPage() {
  const { page, sections } = useCmsSystemPage('privacy-policy');
  return (
    <PolicyShell
      title={page?.title || 'Privacy Policy'}
      breadcrumb="Privacy Policy"
      subtitle={page?.subtitle || "How Zuby's Collection collects, protects, and uses your personal information."}
      sections={sections}
    >
      <div className="bg-white border border-softgray p-7 sm:p-9 text-sm text-neutral-600 leading-relaxed whitespace-pre-line">
        {page?.body ||
          "Zuby's Collection safeguards your personal data and uses shipping details strictly to process deliveries and order updates."}
      </div>
    </PolicyShell>
  );
}

export function TermsPage() {
  const { page, sections } = useCmsSystemPage('terms');
  return (
    <PolicyShell
      title={page?.title || 'Terms & Conditions'}
      breadcrumb="Terms & Conditions"
      subtitle={page?.subtitle || "Terms governing purchases, pricing, product representation, and use of Zuby's Collection."}
      sections={sections}
    >
      <div className="bg-white border border-softgray p-7 sm:p-9 space-y-4 text-sm text-neutral-600 leading-relaxed">
        <div className="flex items-center gap-2 text-burgundy font-semibold text-xs uppercase tracking-wider">
          <FileText className="w-4 h-4" /> Storefront Terms of Service
        </div>
        <div className="whitespace-pre-line">
          {page?.body || 'All prices are listed in Pakistani Rupees (PKR) and validated server-side at checkout.'}
        </div>
      </div>
    </PolicyShell>
  );
}

export function NotFoundPage() {
  return (
    <>
      <SEO title="Page Not Found" />
      <div className="container-luxury py-24 text-center max-w-lg mx-auto">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-burgundy">404 Error</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-charcoal mt-3">
          Page Not Found
        </h1>
        <p className="text-sm text-neutral-500 mt-3 leading-relaxed">
          The page or piece you are looking for may have moved or sold out. Explore our latest collections instead.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">Back to Home</Link>
          <Link to="/shop" className="btn-outline">Shop All</Link>
        </div>
      </div>
    </>
  );
}
