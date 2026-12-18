import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  Minus,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import type { PricingItem, ProjectItem, QuotationSelection, ServiceItem } from '../types';
import {
  BUSINESS_PHONE_DISPLAY,
  BUSINESS_TEL_HREF,
  COMPANY_NAME,
  formatINR,
  isSafeUrl,
} from '../lib/constants';
import { WhatsAppLogo } from './WhatsAppLogo';
import { buildWhatsAppUrl } from '../lib/constants';

export type DetailPageTarget =
  | { type: 'project'; item: ProjectItem }
  | { type: 'service'; item: ServiceItem }
  | { type: 'product'; item: PricingItem };

interface DetailViewPageProps {
  target: DetailPageTarget;
  quotationSelections: Record<string, QuotationSelection>;
  onToggleQuotationItem: (item: PricingItem) => void;
  onUpdateQuotationItem: (itemId: string, patch: Partial<QuotationSelection>) => void;
  onBookWithItem: (serviceOrItemName: string) => void;
  onBack: () => void;
}

export const DetailViewPage: React.FC<DetailViewPageProps> = ({
  target,
  quotationSelections,
  onToggleQuotationItem,
  onUpdateQuotationItem,
  onBookWithItem,
  onBack,
}) => {
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveImageIdx(0);
  }, [target]);

  const title =
    target.type === 'project'
      ? target.item.title
      : target.type === 'service'
        ? target.item.name
        : target.item.itemName;

  const whatsAppHref = buildWhatsAppUrl(
    `Hello ${COMPANY_NAME}! I viewed "${title}" on your website and would like to check details and book an event date.`
  );

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1B1410]">
      {/* Dedicated Top Bar with Big Black Back Button */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF] border-b border-[#1B1410]/15 px-4 sm:px-6 lg:px-10 py-4">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 rounded-xl bg-[#0E0B09] text-[#FBF8F3] text-xs sm:text-sm font-bold tracking-wide inline-flex items-center gap-2.5 hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>BACK</span>
          </button>

          <div className="text-right">
            <p className="text-xs font-semibold text-[#C59B43]">{COMPANY_NAME}</p>
            <p className="font-display text-lg sm:text-xl font-semibold text-[#1B1410] truncate max-w-[260px] sm:max-w-md">
              {target.type === 'project'
                ? 'Project Details'
                : target.type === 'service'
                  ? 'Service Details'
                  : 'Product Details'}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-10">
        {target.type === 'project' && (
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-2.5 text-xs sm:text-sm text-[#5C4E45]">
                <span className="font-semibold text-[#1B1410]">{target.item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{target.item.date}</span>
                <span aria-hidden="true">·</span>
                <span>{target.item.location}</span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1B1410]">
                  {target.item.title}
                </h1>
                {target.item.showExpenditure && target.item.expenditure && (
                  <span className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#1B1410] bg-[#F2ECE1] px-4 py-2 rounded-xl border border-[#C59B43]/50">
                    {target.item.expenditure}
                  </span>
                )}
              </div>
            </div>

            {/* Project Photo Gallery */}
            <div className="space-y-3">
              <div className="aspect-[16/9] rounded-3xl overflow-hidden bg-[#281E18] border border-[#1B1410]/15 shadow-lg">
                {target.item.images[activeImageIdx] &&
                  isSafeUrl(target.item.images[activeImageIdx]) && (
                    <img
                      src={target.item.images[activeImageIdx]}
                      alt={`${target.item.title} view ${activeImageIdx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
              </div>

              {target.item.images.length > 1 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {target.item.images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        activeImageIdx === idx
                          ? 'border-[#C59B43]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      {isSafeUrl(imgUrl) && (
                        <img
                          src={imgUrl}
                          alt={`Thumbnail ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="studio-card rounded-3xl p-6 sm:p-8 space-y-3">
              <h2 className="text-xs font-semibold text-[#5C4E45]">Event Description</h2>
              <p className="text-base sm:text-lg text-[#1B1410]/85 leading-relaxed">
                {target.item.description}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {target.item.workPerformed && (
                <div className="studio-card rounded-2xl p-6">
                  <h3 className="text-xs font-semibold text-[#5C4E45] mb-1.5">Work Performed</h3>
                  <p className="text-sm text-[#1B1410]/85 leading-relaxed">{target.item.workPerformed}</p>
                </div>
              )}
              {target.item.materialsUsed && (
                <div className="studio-card rounded-2xl p-6">
                  <h3 className="text-xs font-semibold text-[#5C4E45] mb-1.5">Materials Used</h3>
                  <p className="text-sm text-[#1B1410]/85 leading-relaxed">{target.item.materialsUsed}</p>
                </div>
              )}
              {target.item.decorationsUsed && (
                <div className="studio-card rounded-2xl p-6">
                  <h3 className="text-xs font-semibold text-[#5C4E45] mb-1.5">Decorations Used</h3>
                  <p className="text-sm text-[#1B1410]/85 leading-relaxed">
                    {target.item.decorationsUsed}
                  </p>
                </div>
              )}
              {target.item.flowersUsed && (
                <div className="studio-card rounded-2xl p-6">
                  <h3 className="text-xs font-semibold text-[#5C4E45] mb-1.5">Flowers Used</h3>
                  <p className="text-sm text-[#1B1410]/85 leading-relaxed">{target.item.flowersUsed}</p>
                </div>
              )}
              {target.item.tentArrangements && (
                <div className="studio-card rounded-2xl p-6">
                  <h3 className="text-xs font-semibold text-[#5C4E45] mb-1.5">Tent House Arrangements</h3>
                  <p className="text-sm text-[#1B1410]/85 leading-relaxed">
                    {target.item.tentArrangements}
                  </p>
                </div>
              )}
              {target.item.lightingArrangements && (
                <div className="studio-card rounded-2xl p-6">
                  <h3 className="text-xs font-semibold text-[#5C4E45] mb-1.5">Lighting Arrangements</h3>
                  <p className="text-sm text-[#1B1410]/85 leading-relaxed">
                    {target.item.lightingArrangements}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {target.type === 'service' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 rounded-3xl overflow-hidden bg-[#281E18] border border-[#1B1410]/15 shadow-lg aspect-[4/3]">
                {isSafeUrl(target.item.image) && (
                  <img
                    src={target.item.image}
                    alt={target.item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="lg:col-span-6 studio-card rounded-3xl p-6 sm:p-8 space-y-6">
                <div>
                  {target.item.shortTag && (
                    <p className="text-xs font-semibold text-[#C59B43] mb-1">{target.item.shortTag}</p>
                  )}
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1410]">
                    {target.item.name}
                  </h1>
                  <p className="font-mono-tabular text-xl font-bold text-[#1B1410] mt-3 inline-block bg-[#F2ECE1] px-4 py-1.5 rounded-xl border border-[#C59B43]/40">
                    {target.item.startingPrice || 'Custom Quote'}
                  </p>
                </div>

                <p className="text-sm sm:text-base text-[#1B1410]/85 leading-relaxed">
                  {target.item.details || target.item.description}
                </p>

                {target.item.deliverables && target.item.deliverables.length > 0 && (
                  <div className="pt-4 border-t border-[#1B1410]/12">
                    <h2 className="text-xs font-semibold text-[#5C4E45] mb-3">Included Scope</h2>
                    <ul className="space-y-2.5">
                      {target.item.deliverables.map((d) => (
                        <li key={d} className="flex items-start gap-2.5 text-sm text-[#1B1410]">
                          <Check className="w-4 h-4 text-[#C59B43] shrink-0 mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {target.type === 'product' && (() => {
          const item = target.item;
          const sel = quotationSelections[item.itemId];
          const isAdded = Boolean(sel);
          const rate = sel
            ? sel.mode === 'hourly'
              ? item.hourlyPrice
              : item.unitPrice
            : item.billingType === 'hourly'
              ? item.hourlyPrice
              : item.unitPrice;
          const lineTotal = sel
            ? sel.mode === 'hourly'
              ? sel.quantity * item.hourlyPrice * sel.hours
              : sel.quantity * item.unitPrice
            : rate;

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 rounded-3xl overflow-hidden bg-[#281E18] border border-[#1B1410]/15 shadow-lg aspect-[4/3]">
                {item.image && isSafeUrl(item.image) && (
                  <img
                    src={item.image}
                    alt={item.itemName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="lg:col-span-6 studio-card rounded-3xl p-6 sm:p-8 space-y-6">
                <div>
                  <p className="text-xs font-semibold text-[#C59B43] mb-1">{item.category}</p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1410]">
                    {item.itemName}
                  </h1>
                </div>

                {item.description && (
                  <p className="text-sm sm:text-base text-[#5C4E45] leading-relaxed">
                    {item.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-4 rounded-2xl bg-[#FBF8F3] border border-[#1B1410]/12 p-4">
                  <div>
                    <span className="text-xs text-[#5C4E45] block">Unit / Event Rate</span>
                    <span className="font-mono-tabular text-lg font-bold text-[#1B1410]">
                      {formatINR(item.unitPrice)}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#5C4E45] block">Hourly Rate</span>
                    <span className="font-mono-tabular text-lg font-bold text-[#1B1410]">
                      {formatINR(item.hourlyPrice)}/hr
                    </span>
                  </div>
                </div>

                {sel && (
                  <div className="rounded-2xl bg-[#F2ECE1] border border-[#C59B43]/40 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex rounded-lg bg-white p-0.5 border border-[#1B1410]/15">
                        <button
                          type="button"
                          onClick={() => onUpdateQuotationItem(item.itemId, { mode: 'unit' })}
                          className={`px-3 py-1 text-xs rounded-md cursor-pointer ${
                            sel.mode === 'unit'
                              ? 'bg-[#1B1410] text-[#FBF8F3] font-semibold'
                              : 'text-[#5C4E45]'
                          }`}
                        >
                          Per Unit
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateQuotationItem(item.itemId, { mode: 'hourly' })}
                          className={`px-3 py-1 text-xs rounded-md cursor-pointer ${
                            sel.mode === 'hourly'
                              ? 'bg-[#1B1410] text-[#FBF8F3] font-semibold'
                              : 'text-[#5C4E45]'
                          }`}
                        >
                          Hourly
                        </button>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#5C4E45]">Qty</span>
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              onUpdateQuotationItem(item.itemId, {
                                quantity: Math.max(1, sel.quantity - 1),
                              })
                            }
                            className="w-7 h-7 rounded-md bg-white border border-[#1B1410]/20 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-tabular w-6 text-center font-semibold">
                            {sel.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() =>
                              onUpdateQuotationItem(item.itemId, { quantity: sel.quantity + 1 })
                            }
                            className="w-7 h-7 rounded-md bg-white border border-[#1B1410]/20 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {sel.mode === 'hourly' && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#5C4E45]">Hrs</span>
                            <input
                              type="number"
                              min={1}
                              max={72}
                              aria-label="Hours"
                              value={sel.hours}
                              onChange={(e) =>
                                onUpdateQuotationItem(item.itemId, {
                                  hours: Math.max(1, Math.min(72, Number(e.target.value) || 1)),
                                })
                              }
                              className="w-14 rounded-md bg-white border border-[#1B1410]/20 px-2 py-1 text-center font-mono-tabular text-xs"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#1B1410]/10 text-sm font-bold">
                      <span>Estimated Line Total</span>
                      <span className="font-mono-tabular text-[#1B1410]">{formatINR(lineTotal)}</span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onToggleQuotationItem(item)}
                  className={`w-full py-3.5 px-5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isAdded
                      ? 'bg-[#F2ECE1] text-[#1B1410] border border-[#1B1410]/25 hover:bg-red-50 hover:text-red-800'
                      : 'bg-[#1B1410] text-[#FBF8F3] hover:bg-[#C59B43] hover:text-[#1B1410]'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Remove from My Event List</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Add Product to Event Quote</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Shared Bottom Action Panel: Pick Date on 30-Day Calendar + Direct WhatsApp + Call + Big Black Back Button */}
        <section className="rounded-3xl bg-[#1B1410] text-[#FBF8F3] p-6 sm:p-8 border border-[#C59B43]/50 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-[#C59B43]">Next Step</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5">
              Ready to Check Your Date on Our 30-Day Calendar?
            </h2>
            <p className="text-xs sm:text-sm text-[#FBF8F3]/75 mt-1">
              Select any green open date on our 30-day calendar to complete your booking with zero online fee.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onBookWithItem(title)}
              className="px-6 py-3.5 rounded-xl bg-[#C59B43] text-[#1B1410] text-sm font-bold inline-flex items-center gap-2 hover:bg-[#FBF8F3] transition-colors cursor-pointer"
            >
              <CalendarCheck2 className="w-4 h-4" />
              <span>Pick Date on Calendar</span>
            </button>

            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3.5 rounded-xl bg-[#0B5D38] text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-[#094A2C] transition-colors"
            >
              <WhatsAppLogo className="w-5 h-5 shrink-0" />
              <span>WhatsApp</span>
            </a>

            <a
              href={BUSINESS_TEL_HREF}
              className="px-5 py-3.5 rounded-xl border border-[#FBF8F3]/25 text-[#FBF8F3] text-sm font-semibold inline-flex items-center gap-2 hover:border-[#C59B43] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#C59B43]" />
              <span>{BUSINESS_PHONE_DISPLAY}</span>
            </a>
          </div>
        </section>

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={onBack}
            className="w-full sm:w-auto min-w-[280px] px-10 py-4 rounded-2xl bg-[#0E0B09] text-[#FBF8F3] text-sm sm:text-base font-bold tracking-wide inline-flex items-center justify-center gap-3 shadow-xl hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>BACK TO MAIN WEBSITE</span>
          </button>
        </div>
      </main>
    </div>
  );
};
