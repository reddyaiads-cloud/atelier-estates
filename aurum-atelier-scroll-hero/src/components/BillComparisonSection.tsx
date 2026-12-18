import React from 'react';
import type { BillComparisonContent } from '../types';
import { COMPANY_NAME, isSafeUrl } from '../lib/constants';
import { OTHER_VENDOR_PEN_IMAGE, OUR_PEN_QUOTATION_IMAGE } from '../data/defaults';

interface BillComparisonSectionProps {
  content: BillComparisonContent;
}

export const BillComparisonSection: React.FC<BillComparisonSectionProps> = ({ content }) => {
  const otherImg =
    content.otherProviderImageUrl && isSafeUrl(content.otherProviderImageUrl)
      ? content.otherProviderImageUrl
      : OTHER_VENDOR_PEN_IMAGE;
  const ourImg =
    content.ourQuotationImageUrl && isSafeUrl(content.ourQuotationImageUrl)
      ? content.ourQuotationImageUrl
      : OUR_PEN_QUOTATION_IMAGE;

  return (
    <section
      id="comparison"
      className="scroll-mt-20 px-4 sm:px-6 lg:px-10 py-16 lg:py-20 bg-[#FBF8F3] border-t border-[#1B1410]/12"
    >
      <div className="max-w-[1160px] mx-auto space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold text-[#5C4E45] mb-1.5">Quotation Rate Comparison</p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B1410]"
            style={{ textWrap: 'balance' }}
          >
            Our Estimation vs. Other Estimation.
          </h2>
        </div>

        {/* Single Half-and-Half Image Frame Only — Left 50%: Our Estimation | Right 50%: Their Estimation */}
        <div className="rounded-3xl overflow-hidden border-2 border-[#1B1410]/20 bg-[#1B1410] shadow-xl">
          <div className="grid grid-cols-2 gap-0 divide-x-2 divide-[#C59B43]">
            {/* Left Half: Our Estimation Image */}
            <div className="relative bg-[#281E18]">
              <img
                src={ourImg}
                alt={`${COMPANY_NAME} handwritten estimation`}
                referrerPolicy="no-referrer"
                className="w-full aspect-[3/4] sm:aspect-[4/4] object-cover object-top"
              />
              <div className="bg-[#1B1410] border-t border-[#C59B43]/40 px-3 sm:px-5 py-2.5 text-center">
                <span className="text-[11px] sm:text-xs font-bold tracking-wider text-[#C59B43]">
                  OUR ESTIMATION ({COMPANY_NAME})
                </span>
              </div>
            </div>

            {/* Right Half: Their Estimation Image */}
            <div className="relative bg-[#F2ECE1]">
              <div className="relative">
                <img
                  src={otherImg}
                  alt="Other vendor handwritten estimation with contact details blurred"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[3/4] sm:aspect-[4/4] object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="absolute top-[13%] left-[8%] right-[8%] h-[20%] backdrop-blur-lg bg-[#1B1410]/40 rounded-md border border-[#FBF8F3]/40 flex items-center justify-center px-2 text-center text-[10px] sm:text-[11px] font-semibold text-white"
                >
                  Vendor Identity Blurred
                </div>
              </div>
              <div className="bg-[#F2ECE1] border-t border-[#1B1410]/15 px-3 sm:px-5 py-2.5 text-center">
                <span className="text-[11px] sm:text-xs font-bold tracking-wider text-[#5C4E45]">
                  THEIR ESTIMATION (OTHER VENDOR)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
