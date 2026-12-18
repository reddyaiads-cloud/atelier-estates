export const COMPANY_NAME = 'Royal Celebration Bengaluru';
export const FOUNDER_NAME = 'Vikramaditya Rao';
export const FOUNDER_ROLE = 'Founder & Principal Event Architect';

export const BUSINESS_RATING = '5.0';
export const BUSINESS_REVIEWS_COUNT = 42;
export const BUSINESS_HOURS = 'Open 24 Hours';

export const BUSINESS_PHONE_DISPLAY = '+91 95919 62821';
export const BUSINESS_PHONE_LOCAL = '095919 62821';
export const BUSINESS_WHATSAPP_INTL = '919591962821';
export const BUSINESS_TEL_HREF = 'tel:+919591962821';
export const BUSINESS_INSTAGRAM_URL = 'https://www.instagram.com/royalcelebration.bengaluru/';
export const BUSINESS_ADDRESS =
  'Shop No. 583, 3rd Cross, 10th Main Rd, Hanumanthnagar, Banashankari 1st Stage, Bengaluru, Karnataka 560019';
export const BUSINESS_COORDS = { lat: 12.9410, lng: 77.5615 };

export const BOOTSTRAPPED_ADMIN_EMAIL = 'james.whitmore.ads@gmail.com';

// Blueprint validation bounds (synchronized with firebase-blueprint.json & firestore.rules)
export const LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  PHONE_MIN: 7,
  PHONE_MAX: 24,
  LOCATION_MAX: 200,
  CATEGORY_MAX: 80,
  BUDGET_MAX: 80,
  REQUIREMENTS_MAX: 1500,
  GUESTS_MIN: 1,
  GUESTS_MAX: 50000,
};

export const EVENT_CATEGORIES = [
  'Wedding Celebration',
  'Wedding Stage & Mandap',
  'Grand Reception',
  'Engagement Ceremony',
  'Anniversary Party Planning',
  'Baby Shower Celebration',
  'Milestone Birthday',
  'Corporate & Conference Event',
  'Custom Bespoke Event',
];

export const PRICING_CATEGORIES = [
  'Tent House',
  'Flowers',
  'Stage Decorations',
  'Lighting',
  'Sound Systems',
  'Furniture',
  'Additional Services',
] as const;

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${BUSINESS_WHATSAPP_INTL}?text=${encodeURIComponent(message)}`;
}

export function triggerExternalWhatsAppRedirect(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function buildBookingWhatsAppMessage(params: {
  bookingId?: string;
  customerName: string;
  customerPhone: string;
  eventDate: string;
  eventCategory: string;
  eventLocation: string;
  guests: number;
  selectedServices: string[];
  quotationSummaryLines?: string[];
  quotationTotalText?: string;
  estimatedBudget: string;
  additionalRequirements: string;
}): string {
  const lines = [
    `Hello ${COMPANY_NAME}! I want to book my event date.`,
    params.bookingId ? `Booking Reference: ${params.bookingId}` : '',
    `Name: ${params.customerName || 'To be confirmed'}`,
    `WhatsApp Number: ${params.customerPhone || 'Provided on chat'}`,
    `Event Date: ${params.eventDate}`,
    `Event Category: ${params.eventCategory}`,
    `Location: ${params.eventLocation || 'Bengaluru (To be finalized)'}`,
    `Estimated Guests: ${params.guests}`,
    `Selected Services: ${
      params.selectedServices.length > 0 ? params.selectedServices.join(', ') : 'General Event Enquiry'
    }`,
  ];

  if (params.quotationSummaryLines && params.quotationSummaryLines.length > 0) {
    lines.push('', 'Added Quotation Items:', ...params.quotationSummaryLines);
    if (params.quotationTotalText) {
      lines.push(`Estimated Quotation Total: ${params.quotationTotalText}`);
    }
  }

  lines.push(
    `Estimated Budget: ${params.estimatedBudget}`,
    `Additional Notes: ${params.additionalRequirements || 'None specified'}`,
    '',
    'Please confirm availability and next steps.'
  );

  return lines.filter((line) => line !== undefined && line !== '').join('\n');
}

export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('/assets/')) return true;
  if (url.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1200,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 340000) {
          resolve(canvas.toDataURL('image/jpeg', 0.58));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
