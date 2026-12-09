import WhatsAppIcon from '@/components/WhatsAppIcon';
import { WHATSAPP_URL } from '@shared/siteSettings';

export default function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#d8aa68] bg-[#07110c] p-1 text-white shadow-[0_18px_45px_rgba(0,0,0,0.42),0_0_0_5px_rgba(37,211,102,0.12)] transition duration-200 hover:-translate-y-1 hover:scale-105 hover:border-[#f0ca8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:bottom-6 sm:right-6 sm:h-16 sm:w-16"
      title="Order on WhatsApp"
      aria-label="Order on WhatsApp"
    >
      <WhatsAppIcon className="h-full w-full object-contain" sizes="64px" />
      <span className="sr-only">Order on WhatsApp</span>
    </a>
  );
}
