import { MessageCircle } from 'lucide-react';
import { useStore } from '../../contexts/StoreContext';
import { getCompanyWhatsAppDigits, buildWhatsAppUrl } from '../../utils/whatsapp';

export default function WhatsAppFloat() {
  const { settings } = useStore();
  if (settings.whatsapp_chat_enabled === 'false') return null;

  const companyDigits = getCompanyWhatsAppDigits(settings);
  if (!companyDigits) return null;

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
      className="fixed bottom-5 left-5 z-40 no-print group inline-flex items-center gap-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white px-4 py-3 rounded-full shadow-xl transition-all duration-300 hover:scale-105"
    >
      <MessageCircle className="w-5 h-5 fill-current" />
      <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider">
        WhatsApp Us
      </span>
    </a>
  );
}
