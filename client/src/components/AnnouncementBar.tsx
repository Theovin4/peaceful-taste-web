import WhatsAppIcon from '@/components/WhatsAppIcon';
import { useCatalog } from '@/hooks/useCatalog';
import { DEFAULT_ANNOUNCEMENT_TEXT, WHATSAPP_URL } from '@shared/siteSettings';

export default function AnnouncementBar() {
  const { settings } = useCatalog();
  const announcementText = settings?.announcementText?.trim() || DEFAULT_ANNOUNCEMENT_TEXT;

  return (
    <div className="fixed inset-x-0 top-0 z-[100] h-12 overflow-hidden border-b border-accent/20 bg-[#07110c] text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] sm:h-10">
      <div className="flex h-full items-center gap-3 pl-3 pr-2 sm:pl-4 sm:pr-4">
        <div className="min-w-0 flex-1 overflow-hidden" aria-label={announcementText}>
          <div className="announcement-marquee flex w-max items-center gap-10 whitespace-nowrap text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-white/95 sm:text-xs">
            <span>{announcementText}</span>
            <span aria-hidden="true">{announcementText}</span>
          </div>
        </div>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Order on WhatsApp"
          title="Order on WhatsApp"
          className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#d8aa68]/80 bg-[#07110c] p-0.5 text-white shadow-[0_8px_24px_rgba(37,211,102,0.26)] transition duration-200 hover:scale-105 hover:border-[#f0ca8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#07110c] sm:h-8 sm:w-8"
        >
          <WhatsAppIcon className="h-full w-full object-contain" sizes="36px" />
          <span className="sr-only">Order on WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
