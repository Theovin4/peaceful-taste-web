import { PEACEFUL_TASTE_CONTACT } from '@shared/orderReceipt';

const LOGO_MARKERS = ['peaceful-taste-logo'];

export function isBusinessLogoImage(imageUrl?: string | null) {
  const normalizedUrl = imageUrl?.trim().toLowerCase();

  if (!normalizedUrl) {
    return false;
  }

  if (normalizedUrl === PEACEFUL_TASTE_CONTACT.logoUrl.toLowerCase()) {
    return true;
  }

  return LOGO_MARKERS.some((marker) => normalizedUrl.includes(marker));
}
