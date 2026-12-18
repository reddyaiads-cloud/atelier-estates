import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ServiceItem } from '../types';
import { isSafeUrl } from '../lib/constants';

interface ServicesSectionProps {
  services: ServiceItem[];
  onOpenService: (service: ServiceItem) => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  services,
  onOpenService,
}) => {
  const [page, setPage] = useState(0);
  const visibleServices = services.filter((s) => s.active);

  const pageSize = 4; // 2x2 = 4 services displayed together on one page
  const totalPages = Math.max(1, Math.ceil(visibleServices.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedServices = visibleServices.slice(
    safePage * pageSize,
    safePage * pageSize + pageSize
  );

  return (
    <section id="services" className="scroll-mt-20 px-4 sm:px-6 lg:px-10 py-16 lg:py-24 border-t border-[#1B1410]/12">
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#5C4E45] mb-2">Event Capabilities · 2×2 Showcase</p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B1410]"
              style={{ textWrap: 'balance' }}
            >
              Crafted In-House for Every Occasion.
            </h2>
          </div>

          <div className="flex flex-col sm:items-end gap-3">
            <p className="text-sm sm:text-base text-[#5C4E45] max-w-md leading-relaxed">
              Tap any service card below to open its complete scope page, inclusions, and live calendar booking.
            </p>
            {totalPages > 1 && (
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  aria-label="Previous 4 services"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={safePage === 0}
                  className="w-10 h-10 rounded-xl border border-[#1B1410]/20 bg-[#FFFFFF] text-[#1B1410] flex items-center justify-center hover:border-[#C59B43] hover:bg-[#1B1410] hover:text-[#FBF8F3] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-xs font-mono-tabular font-semibold text-[#1B1410]">
                  Set {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  aria-label="Next 4 services"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={safePage >= totalPages - 1}
                  className="w-10 h-10 rounded-xl border border-[#1B1410]/20 bg-[#FFFFFF] text-[#1B1410] flex items-center justify-center hover:border-[#C59B43] hover:bg-[#1B1410] hover:text-[#FBF8F3] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Strict 2x2 Grid showing 4 Services together: Photo + Short Name + Price only; tap opens full page */}
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {pagedServices.map((service) => {
            const imgSrc = isSafeUrl(service.image) ? service.image : '';
            const priceText = service.startingPrice || 'Custom Quote';
            return (
              <button
                key={service.serviceId}
                type="button"
                onClick={() => onOpenService(service)}
                className="studio-card rounded-2xl overflow-hidden text-left flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C59B43] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C59B43]"
              >
                <div className="w-full aspect-[4/3] bg-[#281E18] overflow-hidden">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={service.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#281E18] text-[#C59B43] font-display text-lg sm:text-2xl p-4 sm:p-6 text-center">
                      {service.name}
                    </div>
                  )}
                </div>

                <div className="w-full p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-3">
                  <h3 className="font-display text-sm sm:text-xl font-semibold text-[#1B1410] leading-snug">
                    {service.name}
                  </h3>
                  <span className="font-mono-tabular text-xs sm:text-sm font-bold text-[#C59B43] shrink-0">
                    {priceText}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
