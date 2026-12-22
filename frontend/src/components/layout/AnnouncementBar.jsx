import { Link } from 'react-router-dom';
import { useStore } from '../../contexts/StoreContext';

export default function AnnouncementBar() {
  const { settings } = useStore();
  if (settings.announcement_enabled === 'false') return null;

  const text =
    settings.announcement_text ||
    'UP TO 70% OFF ON ALL BRANDS | FREE NATIONWIDE DELIVERY | SHOP THE SALE';
  const url = settings.announcement_url || '/sale';

  return (
    <div className="bg-burgundy text-white text-[11px] sm:text-xs font-medium tracking-[0.12em] uppercase overflow-hidden relative z-40">
      <Link to={url} className="block py-2 hover:bg-burgundy-dark transition-colors">
        <div className="hidden md:block text-center px-4 truncate">{text}</div>
        <div className="md:hidden overflow-hidden whitespace-nowrap">
          <div className="animate-marquee">
            <span className="px-8">{text}</span>
            <span className="px-8">{text}</span>
            <span className="px-8">{text}</span>
            <span className="px-8">{text}</span>
          </div>
        </div>
      </Link>
    </div>
  );
}
