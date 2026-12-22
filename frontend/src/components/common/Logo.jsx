import { useStore } from '../../contexts/StoreContext';

export default function Logo({ dark = false, compact = false, logoUrl }) {
  let storeLogo = '';
  try {
    const store = useStore();
    storeLogo = store?.settings?.logo_url || '';
  } catch {
    storeLogo = '';
  }
  const src = logoUrl || storeLogo || '/images/logo.png';
  return (
    <div className={`inline-flex items-center select-none ${dark ? 'bg-white/95 px-3 py-1.5 rounded-md shadow-sm' : ''}`}>
      <img
        src={src}
        alt="Zuby's Collection — Ladies & Gents All Brands"
        className={`${compact ? 'h-9 sm:h-10' : 'h-11 sm:h-12'} w-auto object-contain`}
      />
    </div>
  );
}
