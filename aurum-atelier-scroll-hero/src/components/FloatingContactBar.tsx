import React from 'react';
import { Phone } from 'lucide-react';
import { BUSINESS_TEL_HREF, COMPANY_NAME, buildWhatsAppUrl } from '../lib/constants';
import { WhatsAppLogo } from './WhatsAppLogo';

interface FloatingContactBarProps {
  hidden?: boolean;
}

export const FloatingContactBar: React.FC<FloatingContactBarProps> = ({ hidden = false }) => {
  if (hidden) return null;

  const whatsappUrl = buildWhatsAppUrl(
    `Hello ${COMPANY_NAME}! I would like to enquire about event availability and quotation.`
  );

  return (
    <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2.5">
      <a
        href={BUSINESS_TEL_HREF}
        aria-label={`Call ${COMPANY_NAME}`}
        className="h-12 px-4 rounded-full bg-[#0E0B09] border border-[#C59B43]/50 text-[#FBF8F3] text-xs font-semibold inline-flex items-center gap-2 hover:border-[#C59B43] transition-colors shadow-lg whitespace-nowrap"
      >
        <Phone className="w-4 h-4 text-[#C59B43]" />
        <span className="hidden sm:inline">Call Now</span>
      </a>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`WhatsApp ${COMPANY_NAME}`}
        className="h-12 px-5 rounded-full bg-[#0B5D38] border border-[#25D366]/50 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:bg-[#094A2C] transition-colors shadow-lg whitespace-nowrap"
      >
        <WhatsAppLogo className="w-5 h-5 shrink-0" />
        <span>WhatsApp</span>
      </a>
    </div>
  );
};
