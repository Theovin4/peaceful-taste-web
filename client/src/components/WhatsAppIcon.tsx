import type { ImgHTMLAttributes } from 'react';

type WhatsAppIconProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt' | 'src' | 'srcSet'>;

export default function WhatsAppIcon({ sizes = '64px', ...props }: WhatsAppIconProps) {
  return (
    <img
      src="/whatsapp-logo-icon-96.png"
      srcSet="/whatsapp-logo-icon-96.png 96w, /whatsapp-logo-icon-192.png 192w"
      sizes={sizes}
      width={192}
      height={192}
      alt=""
      aria-hidden="true"
      decoding="async"
      {...props}
    />
  );
}
