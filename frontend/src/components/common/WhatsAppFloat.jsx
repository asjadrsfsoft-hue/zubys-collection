import { useStore } from '../../contexts/StoreContext';
import { getCompanyWhatsAppDigits, buildWhatsAppUrl } from '../../utils/whatsapp';

function WhatsAppIcon({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.004 3C8.83 3 3 8.828 3 16.002c0 2.293.6 4.53 1.738 6.5L3 29l6.678-1.716a12.94 12.94 0 0 0 6.326 1.652h.006C23.18 28.936 29 23.106 29 15.934 29 12.46 27.648 9.194 25.19 6.736 22.732 4.28 19.47 3 16.004 3zm7.588 18.43c-.318.896-1.86 1.714-2.57 1.816-.656.098-1.486.14-2.402-.152-.554-.176-1.266-.41-2.178-.804-3.832-1.654-6.334-5.512-6.526-5.768-.19-.256-1.556-2.07-1.556-3.95 0-1.88.984-2.804 1.334-3.188.35-.384.764-.48 1.018-.48.254 0 .51.002.732.014.236.012.552-.09.864.66.318.768 1.082 2.648 1.178 2.84.096.192.16.416.032.672-.128.256-.192.416-.382.64-.192.224-.402.5-.574.672-.19.19-.39.396-.168.78.222.384.992 1.638 2.132 2.654 1.466 1.308 2.702 1.714 3.084 1.906.382.192.604.16.828-.096.222-.256.954-1.114 1.21-1.498.254-.384.51-.32.86-.192.35.128 2.228 1.052 2.61 1.244.382.192.636.288.732.448.096.16.096.928-.222 1.824z" />
    </svg>
  );
}

export default function WhatsAppFloat() {
  const { settings } = useStore();
  if (settings.whatsapp_chat_enabled === 'false') return null;

  const companyDigits = getCompanyWhatsAppDigits(settings);
  const greeting =
    settings.whatsapp_default_greeting ||
    "Assalam-o-Alaikum Zuby's Collection! I would like assistance with your collection.";
  const href = buildWhatsAppUrl(companyDigits, greeting);

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Zuby's Collection on WhatsApp"
      style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
      className="md:hidden fixed right-4 z-40 no-print group inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] active:scale-95 text-white shadow-[0_8px_24px_rgba(37,211,102,0.45)] transition-transform duration-200"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-[#25D366]/45 animate-ping [animation-duration:2.4s]"
      />
      <WhatsAppIcon className="relative w-7 h-7" />
    </a>
  );
}
