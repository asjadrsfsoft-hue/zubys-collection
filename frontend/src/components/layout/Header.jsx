import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  LayoutDashboard,
} from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useStore } from '../../contexts/StoreContext';
import { drawerLeft } from '../../animations/variants';

const MEGA_MENUS = {
  ladies: {
    title: 'Ladies Collection',
    viewAll: '/ladies',
    image: '/images/campaigns/cat-ladies.webp',
    caption: 'Embroidered Pret & Unstitched Lawn',
    columns: [
      {
        heading: 'Collections',
        links: [
          { label: 'All Ladies Wear', to: '/ladies' },
          { label: 'Ladies Pret (Ready to Wear)', to: '/ladies/pret' },
          { label: 'Ladies Unstitched Fabrics', to: '/ladies/unstitched' },
          { label: 'New Arrivals', to: '/new-in' },
          { label: 'Festive & Formals', to: '/ladies/pret' },
        ],
      },
      {
        heading: 'Curated Edits',
        links: [
          { label: 'Designer Lawn Edit', to: '/ladies/unstitched' },
          { label: 'Up to 70% Off Sale', to: '/sale' },
          { label: 'Western Co-Ords', to: '/western' },
        ],
      },
    ],
  },
  gents: {
    title: 'Gents Collection',
    viewAll: '/gents',
    image: '/images/campaigns/cat-gents.webp',
    caption: 'Tailored Kurtas & Tropical Wool Suiting',
    columns: [
      {
        heading: 'Menswear',
        links: [
          { label: 'All Gents Wear', to: '/gents' },
          { label: 'Gents Kurtas & Shalwar Kameez', to: '/gents/kurtas' },
          { label: 'Gents Suits & Waistcoats', to: '/gents/suits' },
          { label: 'New Menswear Arrivals', to: '/new-in' },
        ],
      },
      {
        heading: 'Featured Edits',
        links: [
          { label: 'Lawrencepur & Gents Suiting', to: '/gents/suits' },
          { label: 'Smart-Casual Blazers', to: '/western' },
          { label: 'Menswear Sale', to: '/sale' },
        ],
      },
    ],
  },
};

export default function Header() {
  const { user, isAdmin } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { brands, settings, cmsPages } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  let navItems = [
    { label: 'New In', to: '/new-in', highlight: false },
    { label: 'Ladies', to: '/ladies', mega: 'ladies', highlight: false },
    { label: 'Gents', to: '/gents', mega: 'gents', highlight: false },
    { label: 'Brands', to: '/brands', mega: 'brands', highlight: false },
    { label: 'Western', to: '/western', highlight: false },
    { label: 'Sale', to: '/sale', highlight: true },
  ];
  if (settings.header_nav_links) {
    try {
      const parsed = JSON.parse(settings.header_nav_links);
      if (Array.isArray(parsed) && parsed.length > 0) navItems = parsed;
    } catch {
      // keep defaults
    }
  }
  const extraHeaderPages = (cmsPages || []).filter((p) => p.isPublished && p.showInHeader && !p.isSystemPage);

  const [scrolled, setScrolled] = useState(false);
  const [activeMega, setActiveMega] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setActiveMega(null);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchOpen(false);
  };

  const featuredBrands = brands.filter((b) => b.isFeatured).slice(0, 10);

  return (
    <>
      <header
        onMouseLeave={() => setActiveMega(null)}
        className={`sticky top-0 z-40 bg-white transition-shadow duration-300 border-b border-softgray ${
          scrolled ? 'shadow-md' : ''
        }`}
      >
        <div className="container-luxury">
          <div className="flex items-center justify-between h-16 sm:h-[74px] gap-4">
            {/* Mobile Menu Button + Logo */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 text-charcoal hover:text-burgundy transition-colors"
                aria-label="Open navigation menu"
              >
                <Menu className="w-6 h-6" />
              </button>
              <Link to="/" aria-label="Zuby's Collection Home">
                <Logo logoUrl={settings.logo_url} />
              </Link>
            </div>

            {/* Desktop Primary Navigation (Admin-managed via Settings + CMS Pages) */}
            <nav className="hidden lg:flex items-center gap-6 xl:gap-8" aria-label="Main navigation">
              {navItems.map((item) =>
                item.mega ? (
                  <div key={item.label + item.to} className="relative" onMouseEnter={() => setActiveMega(item.mega)}>
                    <Link
                      to={item.to}
                      className={`inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] transition-colors py-6 ${
                        activeMega === item.mega
                          ? 'text-burgundy'
                          : item.highlight
                            ? 'text-burgundy font-bold hover:text-burgundy-dark'
                            : 'text-charcoal hover:text-burgundy'
                      }`}
                    >
                      {item.label}
                      <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                    </Link>
                  </div>
                ) : (
                  <Link
                    key={item.label + item.to}
                    to={item.to}
                    className={`text-xs uppercase tracking-[0.14em] transition-colors py-6 ${
                      item.highlight
                        ? 'font-bold text-burgundy hover:text-burgundy-dark'
                        : 'font-semibold text-charcoal hover:text-burgundy'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              )}
              {extraHeaderPages.map((pg) => (
                <Link
                  key={pg.id}
                  to={`/page/${pg.slug}`}
                  className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal hover:text-burgundy transition-colors py-6"
                >
                  {pg.title}
                </Link>
              ))}
            </nav>

            {/* Right Utility Icons */}
            <div className="flex items-center gap-1 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="p-2 text-charcoal hover:text-burgundy transition-colors"
                aria-label="Search products"
              >
                <Search className="w-5 h-5" strokeWidth={1.7} />
              </button>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider bg-burgundy/10 text-burgundy hover:bg-burgundy hover:text-white transition-colors"
                  title="Admin Dashboard"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Admin</span>
                </Link>
              )}

              <Link
                to={user ? '/account' : '/login'}
                className="p-2 text-charcoal hover:text-burgundy transition-colors"
                aria-label={user ? 'My Account' : 'Sign In'}
                title={user ? `Account (${user.fullName})` : 'Sign In'}
              >
                <User className="w-5 h-5" strokeWidth={1.7} />
              </Link>

              <Link
                to="/wishlist"
                className="relative p-2 text-charcoal hover:text-burgundy transition-colors"
                aria-label="Wishlist"
              >
                <Heart className="w-5 h-5" strokeWidth={1.7} />
                {wishlistItems.length > 0 && (
                  <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-burgundy text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlistItems.length}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="relative p-2 text-charcoal hover:text-burgundy transition-colors"
                aria-label="Shopping bag"
              >
                <ShoppingBag className="w-5 h-5" strokeWidth={1.7} />
                <span className="absolute top-1 right-0 min-w-[17px] h-[17px] px-1 rounded-full bg-charcoal text-white text-[10px] font-bold flex items-center justify-center">
                  {cart.itemCount || 0}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Mega Menu Dropdown */}
        <AnimatePresence>
          {activeMega && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-softgray shadow-luxury z-50"
            >
              <div className="container-luxury py-8">
                {activeMega === 'brands' ? (
                  <div className="grid grid-cols-12 gap-8 items-start">
                    <div className="col-span-8">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-burgundy mb-4">
                        Featured Designer Directory
                      </p>
                      <div className="grid grid-cols-3 gap-x-6 gap-y-3">
                        {featuredBrands.map((brand) => (
                          <Link
                            key={brand.id}
                            to={`/brands/${brand.slug}`}
                            className="text-sm text-charcoal hover:text-burgundy transition-colors flex items-center justify-between py-1 border-b border-transparent hover:border-burgundy/20"
                          >
                            <span>{brand.name}</span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                          </Link>
                        ))}
                      </div>
                      <Link
                        to="/brands"
                        className="inline-flex items-center gap-2 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-burgundy hover:text-burgundy-dark"
                      >
                        Explore All Brands <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                    <div className="col-span-4 bg-ivory p-6 border border-softgray">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-burgundy mb-2">
                        Zuby&apos;s Signature Lines
                      </p>
                      <p className="text-xs text-neutral-600 leading-relaxed mb-4">
                        Explore in-stock editorial collections crafted in luxury Pakistani lawn, festive chiffon, Egyptian cotton, and wool suiting.
                      </p>
                      <div className="flex flex-col gap-2">
                        {brands
                          .filter((b) => b.isHouseBrand)
                          .map((hb) => (
                            <Link
                              key={hb.id}
                              to={`/brands/${hb.slug}`}
                              className="text-sm font-medium text-charcoal hover:text-burgundy"
                            >
                              {hb.name} →
                            </Link>
                          ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-12 gap-8 items-center">
                    <div className="col-span-7 grid grid-cols-2 gap-8">
                      {MEGA_MENUS[activeMega].columns.map((col) => (
                        <div key={col.heading}>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-burgundy mb-4">
                            {col.heading}
                          </p>
                          <ul className="space-y-2.5">
                            {col.links.map((item) => (
                              <li key={item.label}>
                                <Link
                                  to={item.to}
                                  className="text-sm text-charcoal hover:text-burgundy transition-colors"
                                >
                                  {item.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                    <div className="col-span-5">
                      <Link
                        to={MEGA_MENUS[activeMega].viewAll}
                        className="group relative block h-56 overflow-hidden bg-ivory-card"
                      >
                        <img
                          src={MEGA_MENUS[activeMega].image}
                          alt={MEGA_MENUS[activeMega].title}
                          className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent flex flex-col justify-end p-5 text-white">
                          <p className="text-xs uppercase tracking-[0.16em] opacity-90">
                            {MEGA_MENUS[activeMega].title}
                          </p>
                          <p className="font-serif text-xl">{MEGA_MENUS[activeMega].caption}</p>
                        </div>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Search Bar Overlay */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden border-t border-softgray bg-ivory"
            >
              <form onSubmit={handleSearchSubmit} className="container-luxury py-4 flex items-center gap-3">
                <Search className="w-5 h-5 text-neutral-400 shrink-0" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search embroidered lawn, gents kurta, tropical wool suit, co-ords..."
                  className="flex-1 bg-transparent text-sm sm:text-base text-charcoal placeholder:text-neutral-400 focus:outline-none"
                />
                <button type="submit" className="btn-primary py-2 px-5">
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-2 text-neutral-500 hover:text-charcoal"
                  aria-label="Close search"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            />
            <motion.aside
              variants={drawerLeft}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="relative w-[86vw] max-w-sm h-full bg-white flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-softgray">
                <Logo compact />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-charcoal hover:text-burgundy"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
                <Link to="/new-in" className="block py-3 border-b border-softgray text-sm font-semibold uppercase tracking-wider">
                  New In
                </Link>

                {/* Ladies Accordion */}
                <div className="border-b border-softgray">
                  <button
                    type="button"
                    onClick={() => setMobileExpanded(mobileExpanded === 'ladies' ? null : 'ladies')}
                    className="w-full flex items-center justify-between py-3 text-sm font-semibold uppercase tracking-wider"
                  >
                    <span>Ladies</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${mobileExpanded === 'ladies' ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {mobileExpanded === 'ladies' && (
                    <div className="pb-3 pl-3 space-y-2 text-sm text-neutral-600">
                      <Link to="/ladies" className="block py-1 hover:text-burgundy">All Ladies</Link>
                      <Link to="/ladies/pret" className="block py-1 hover:text-burgundy">Ladies Pret</Link>
                      <Link to="/ladies/unstitched" className="block py-1 hover:text-burgundy">Ladies Unstitched</Link>
                    </div>
                  )}
                </div>

                {/* Gents Accordion */}
                <div className="border-b border-softgray">
                  <button
                    type="button"
                    onClick={() => setMobileExpanded(mobileExpanded === 'gents' ? null : 'gents')}
                    className="w-full flex items-center justify-between py-3 text-sm font-semibold uppercase tracking-wider"
                  >
                    <span>Gents</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${mobileExpanded === 'gents' ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {mobileExpanded === 'gents' && (
                    <div className="pb-3 pl-3 space-y-2 text-sm text-neutral-600">
                      <Link to="/gents" className="block py-1 hover:text-burgundy">All Gents</Link>
                      <Link to="/gents/kurtas" className="block py-1 hover:text-burgundy">Gents Kurtas</Link>
                      <Link to="/gents/suits" className="block py-1 hover:text-burgundy">Gents Suits</Link>
                    </div>
                  )}
                </div>

                <Link to="/brands" className="block py-3 border-b border-softgray text-sm font-semibold uppercase tracking-wider">
                  Brands
                </Link>
                <Link to="/western" className="block py-3 border-b border-softgray text-sm font-semibold uppercase tracking-wider">
                  Western
                </Link>
                <Link to="/sale" className="block py-3 border-b border-softgray text-sm font-bold uppercase tracking-wider text-burgundy">
                  Sale — Up to 70% Off
                </Link>
                <Link to="/shop" className="block py-3 border-b border-softgray text-sm font-medium text-neutral-700">
                  Shop All Products
                </Link>
                <Link to="/track-order" className="block py-3 border-b border-softgray text-sm font-medium text-neutral-700">
                  Track Your Order
                </Link>
                {isAdmin && (
                  <Link to="/admin" className="block py-3 text-sm font-semibold text-burgundy">
                    Admin Dashboard →
                  </Link>
                )}
              </div>

              <div className="p-5 border-t border-softgray bg-ivory flex flex-col gap-2.5">
                <Link to={user ? '/account' : '/login'} className="btn-dark w-full">
                  {user ? `My Account (${user.fullName.split(' ')[0]})` : 'Sign In / Register'}
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
