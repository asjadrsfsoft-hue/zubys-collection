import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Youtube, MapPin, Phone, Clock, MessageCircle } from 'lucide-react';
import Logo from '../common/Logo';
import { useStore } from '../../contexts/StoreContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../services/api';

export default function Footer() {
  const { settings, cmsPages } = useStore();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const extraFooterPages = (cmsPages || []).filter((p) => p.isPublished && p.showInFooter && !p.isSystemPage);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/newsletter/subscribe', { email: email.trim() });
      showToast(res.message || 'Subscribed successfully!');
      setEmail('');
    } catch (err) {
      showToast(err.message || 'Could not subscribe at this time.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-charcoal text-neutral-300 mt-auto">
      {/* Newsletter Strip matching reference */}
      <div className="border-b border-white/10">
        <div className="container-luxury py-8 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-base sm:text-lg font-semibold uppercase tracking-[0.14em] text-white">
              {settings.newsletter_heading || 'STAY IN THE KNOW'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              {settings.newsletter_subtitle || 'Subscribe for exclusive brand offers, seasonal drops, and private sale access.'}
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex w-full md:w-auto md:min-w-[420px]">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              aria-label="Email address for newsletter"
              className="flex-1 bg-white text-charcoal px-4 py-3 text-sm placeholder:text-neutral-400 focus:outline-none min-w-0"
            />
            <button
              type="submit"
              disabled={submitting}
              className="bg-burgundy hover:bg-burgundy-dark text-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors shrink-0 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </div>

      {/* Main 4-Column Footer */}
      <div className="container-luxury py-12 sm:py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Col 1: Brand */}
        <div className="lg:col-span-4 space-y-4">
          <Link to="/" className="inline-block">
            <Logo dark logoUrl={settings.logo_url} />
          </Link>
          <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-xs">
            {settings.store_description ||
              "Pakistan's luxury fashion destination curating designer ladies pret, unstitched lawn, tailored gents suiting, and contemporary western wear."}
          </p>
          <div className="flex items-center gap-3 pt-1">
            {settings.social_facebook && (
              <a
                href={settings.social_facebook}
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-neutral-300 hover:bg-burgundy hover:border-burgundy hover:text-white transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" />
              </a>
            )}
            {settings.social_instagram && (
              <a
                href={settings.social_instagram}
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-neutral-300 hover:bg-burgundy hover:border-burgundy hover:text-white transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
            {settings.social_youtube && (
              <a
                href={settings.social_youtube}
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-neutral-300 hover:bg-burgundy hover:border-burgundy hover:text-white transition-colors"
                aria-label="YouTube"
              >
                <Youtube className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Col 2: SHOP */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white mb-4">
            SHOP
          </h3>
          <ul className="space-y-2.5 text-sm text-neutral-400">
            <li><Link to="/new-in" className="hover:text-white transition-colors">New In</Link></li>
            <li><Link to="/ladies/pret" className="hover:text-white transition-colors">Ladies Pret</Link></li>
            <li><Link to="/ladies/unstitched" className="hover:text-white transition-colors">Unstitched</Link></li>
            <li><Link to="/gents/suits" className="hover:text-white transition-colors">Gents Suits</Link></li>
            <li><Link to="/western" className="hover:text-white transition-colors">Western</Link></li>
            <li><Link to="/sale" className="hover:text-burgundy-100 text-rose-300 transition-colors">Sale</Link></li>
          </ul>
        </div>

        {/* Col 3: CUSTOMER CARE */}
        <div className="lg:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white mb-4">
            CUSTOMER CARE
          </h3>
          <ul className="space-y-2.5 text-sm text-neutral-400">
            <li><Link to="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
            <li><Link to="/shipping" className="hover:text-white transition-colors">Shipping &amp; Delivery</Link></li>
            <li><Link to="/returns" className="hover:text-white transition-colors">Returns &amp; Exchanges</Link></li>
            <li><Link to="/faqs" className="hover:text-white transition-colors">FAQs</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            {extraFooterPages.map((pg) => (
              <li key={pg.id}>
                <Link to={`/page/${pg.slug}`} className="hover:text-white transition-colors">
                  {pg.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 4: VISIT OUR STORE */}
        <div className="lg:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white mb-4">
            VISIT OUR STORE
          </h3>
          <ul className="space-y-3 text-sm text-neutral-400">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-burgundy shrink-0 mt-0.5" />
              <span>{settings.store_address || 'Store address configurable in Admin Settings'}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-burgundy shrink-0" />
              <span>{settings.store_phone || 'Phone configurable in Admin Settings'}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4 text-burgundy shrink-0" />
              <span>WhatsApp: {settings.store_whatsapp || 'Configurable in Admin Settings'}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-burgundy shrink-0" />
              <span>{settings.business_hours || 'Mon – Sat: 11:00 AM – 9:00 PM PKT'}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="container-luxury py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] uppercase tracking-[0.12em] text-neutral-500">
          <p>© {new Date().getFullYear()} {settings.footer_copyright || `${settings.store_name || "ZUBY'S COLLECTION"}. ALL RIGHTS RESERVED.`}</p>
          <div className="flex items-center gap-5">
            <Link to="/privacy-policy" className="hover:text-neutral-300 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-neutral-300 transition-colors">Terms &amp; Conditions</Link>
            <Link to="/admin/login" className="hover:text-neutral-300 transition-colors">Admin Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
