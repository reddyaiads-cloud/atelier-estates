import React, { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  CalendarCheck2,
  Check,
  Download,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import type { PricingCategory, PricingItem, QuotationSelection } from '../types';
import {
  BUSINESS_PHONE_DISPLAY,
  COMPANY_NAME,
  FOUNDER_NAME,
  PRICING_CATEGORIES,
  buildWhatsAppUrl,
  formatINR,
  isSafeUrl,
  triggerExternalWhatsAppRedirect,
} from '../lib/constants';
import { WhatsAppLogo } from './WhatsAppLogo';

interface PricingAndQuotationProps {
  pricingItems: PricingItem[];
  selections: Record<string, QuotationSelection>;
  onSelectionsChange: React.Dispatch<React.SetStateAction<Record<string, QuotationSelection>>>;
  onOpenProduct: (item: PricingItem) => void;
  onProceedToCalendar?: () => void;
}

export const PricingAndQuotation: React.FC<PricingAndQuotationProps> = ({
  pricingItems,
  selections,
  onSelectionsChange,
  onOpenProduct,
  onProceedToCalendar,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<PricingCategory>('Tent House');
  const [requiredMaterialsNote, setRequiredMaterialsNote] = useState('');
  const [customerRefName, setCustomerRefName] = useState('');

  const activeItems = useMemo(() => pricingItems.filter((item) => item.active), [pricingItems]);
  const categoryItems = useMemo(
    () => activeItems.filter((item) => item.category === selectedCategory),
    [activeItems, selectedCategory]
  );

  const toggleItem = (item: PricingItem) => {
    onSelectionsChange((prev) => {
      if (prev[item.itemId]) {
        const next = { ...prev };
        delete next[item.itemId];
        return next;
      }
      const defaultMode: 'hourly' | 'unit' =
        item.billingType === 'hourly' ? 'hourly' : 'unit';
      return {
        ...prev,
        [item.itemId]: {
          itemId: item.itemId,
          quantity: 1,
          hours: 6,
          mode: defaultMode,
        },
      };
    });
  };

  const updateSelection = (itemId: string, patch: Partial<QuotationSelection>) => {
    onSelectionsChange((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      return {
        ...prev,
        [itemId]: {
          ...existing,
          ...patch,
          quantity: Math.max(1, patch.quantity ?? existing.quantity),
          hours: Math.max(1, patch.hours ?? existing.hours),
        },
      };
    });
  };

  const lineSummaries = useMemo(() => {
    return Object.values(selections)
      .map((sel) => {
        const item = activeItems.find((p) => p.itemId === sel.itemId);
        if (!item) return null;
        const rate = sel.mode === 'hourly' ? item.hourlyPrice : item.unitPrice;
        const lineTotal =
          sel.mode === 'hourly'
            ? sel.quantity * item.hourlyPrice * sel.hours
            : sel.quantity * item.unitPrice;
        return { item, sel, rate, lineTotal };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);
  }, [selections, activeItems]);

  const coreSubtotal = useMemo(
    () =>
      lineSummaries
        .filter((row) => row.item.category !== 'Additional Services')
        .reduce((acc, row) => acc + row.lineTotal, 0),
    [lineSummaries]
  );

  const additionalCharges = useMemo(
    () =>
      lineSummaries
        .filter((row) => row.item.category === 'Additional Services')
        .reduce((acc, row) => acc + row.lineTotal, 0),
    [lineSummaries]
  );

  const grandTotal = coreSubtotal + additionalCharges;

  const handleDownloadPdf = () => {
    if (lineSummaries.length === 0) return;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 52;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(20);
    pdf.text(COMPANY_NAME, 44, y);
    y += 18;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(92, 78, 69);
    pdf.text(
      `Curated by ${FOUNDER_NAME}  |  WhatsApp & Call: ${BUSINESS_PHONE_DISPLAY}`,
      44,
      y
    );
    y += 22;

    pdf.setDrawColor(197, 155, 67);
    pdf.setLineWidth(1.2);
    pdf.line(44, y, 550, y);
    y += 24;

    pdf.setTextColor(27, 20, 16);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.text('ESTIMATED EVENT QUOTATION', 44, y);
    y += 18;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(`Generated On: ${new Date().toLocaleDateString('en-IN')}`, 44, y);
    if (customerRefName.trim()) {
      pdf.text(`Prepared For: ${customerRefName.trim()}`, 300, y);
    }
    y += 24;

    pdf.setFillColor(251, 248, 243);
    pdf.rect(44, y - 12, 506, 22, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('ITEM / SERVICE', 50, y + 3);
    pdf.text('MODE', 290, y + 3);
    pdf.text('QTY', 350, y + 3);
    pdf.text('HRS', 392, y + 3);
    pdf.text('RATE', 435, y + 3);
    pdf.text('TOTAL', 500, y + 3);
    y += 20;

    pdf.setFont('helvetica', 'normal');
    lineSummaries.forEach((row) => {
      if (y > 730) {
        pdf.addPage();
        y = 50;
      }
      const label = row.item.itemName.slice(0, 44);
      pdf.text(label, 50, y);
      pdf.text(row.sel.mode === 'hourly' ? 'Hourly' : 'Unit', 290, y);
      pdf.text(String(row.sel.quantity), 354, y);
      pdf.text(row.sel.mode === 'hourly' ? String(row.sel.hours) : '-', 395, y);
      pdf.text(`INR ${row.rate.toLocaleString('en-IN')}`, 435, y);
      pdf.text(`INR ${row.lineTotal.toLocaleString('en-IN')}`, 500, y);
      y += 18;
    });

    y += 10;
    pdf.setDrawColor(210, 200, 185);
    pdf.line(44, y, 550, y);
    y += 20;

    pdf.setFontSize(10);
    pdf.text(`Core Services Subtotal: INR ${coreSubtotal.toLocaleString('en-IN')}`, 340, y);
    y += 16;
    pdf.text(`Additional Charges: INR ${additionalCharges.toLocaleString('en-IN')}`, 340, y);
    y += 20;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text(`Estimated Grand Total: INR ${grandTotal.toLocaleString('en-IN')}`, 340, y);
    y += 24;

    if (requiredMaterialsNote.trim()) {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.text('Required Materials / Notes:', 44, y);
      y += 14;
      pdf.setFont('helvetica', 'normal');
      const wrapped = pdf.splitTextToSize(requiredMaterialsNote.trim(), 500);
      pdf.text(wrapped, 44, y);
      y += wrapped.length * 13 + 10;
    }

    pdf.setFont('helvetica', 'italic');
    pdf.setFontSize(9);
    pdf.setTextColor(92, 78, 69);
    pdf.text(
      'Disclaimer: This quotation is an automated sample estimate only. Final pricing requires venue inspection and confirmation.',
      44,
      Math.min(y + 12, 790)
    );

    pdf.save(`Royal-Celebration-Bengaluru-Quote-${Date.now()}.pdf`);
  };

  const handleSendQuotationWhatsApp = () => {
    const lines = lineSummaries.map((row) => {
      const detail =
        row.sel.mode === 'hourly'
          ? `${row.sel.quantity} qty x ${row.sel.hours} hrs @ ${formatINR(row.rate)}/hr`
          : `${row.sel.quantity} unit(s) @ ${formatINR(row.rate)}`;
      return `- ${row.item.itemName} (${detail}) = ${formatINR(row.lineTotal)}`;
    });

    const msg = [
      `Hello ${COMPANY_NAME}! I have prepared an estimated quotation on your website:`,
      customerRefName.trim() ? `Name: ${customerRefName.trim()}` : '',
      '',
      ...lines,
      '',
      `Subtotal: ${formatINR(coreSubtotal)}`,
      `Additional Services: ${formatINR(additionalCharges)}`,
      `Estimated Grand Total: ${formatINR(grandTotal)}`,
      requiredMaterialsNote.trim() ? `Materials / Notes: ${requiredMaterialsNote.trim()}` : '',
      '',
      'Note: I understand this is an estimate and final pricing requires confirmation. Please share availability and next steps.',
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    triggerExternalWhatsAppRedirect(buildWhatsAppUrl(msg));
  };

  return (
    <section id="quotation" className="scroll-mt-20 px-4 sm:px-6 lg:px-10 py-16 lg:py-24 bg-[#FBF8F3] text-[#1B1410] border-b border-[#1B1410]/12">
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#5C4E45] mb-2">
              Our Products &amp; Equipment Catalogue
            </p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B1410]"
              style={{ textWrap: 'balance' }}
            >
              Our Products &amp; Estimator.
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5C4E45] max-w-md leading-relaxed">
            Tap any product card to view its full specification page and add it to your quote before picking your
            event date on the 30-day calendar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {PRICING_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[#1B1410] text-[#FBF8F3] font-bold'
                  : 'bg-[#FFFFFF] text-[#1B1410] border border-[#1B1410]/15 hover:border-[#C59B43]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: 2x2 Products Grid (Photo + Short Name + Price only; tap opens dedicated detail page) */}
          <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-5">
            {categoryItems.map((item) => {
              const isSelected = Boolean(selections[item.itemId]);
              const imgSrc = item.image && isSafeUrl(item.image) ? item.image : '';
              const primaryPrice =
                item.billingType === 'hourly'
                  ? `${formatINR(item.hourlyPrice)}/hr`
                  : formatINR(item.unitPrice);

              return (
                <button
                  key={item.itemId}
                  type="button"
                  onClick={() => onOpenProduct(item)}
                  className={`studio-card rounded-2xl overflow-hidden border text-left transition-transform duration-200 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C59B43] ${
                    isSelected
                      ? 'border-[#C59B43] ring-1 ring-[#C59B43]'
                      : 'border-[#1B1410]/14 hover:border-[#C59B43]'
                  }`}
                >
                  <div className="relative w-full aspect-[4/3] bg-[#281E18] overflow-hidden">
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={item.itemName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-4 text-center font-display text-lg text-[#C59B43]">
                        {item.itemName}
                      </div>
                    )}
                    {isSelected && (
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#1B1410] text-[#C59B43] text-[10px] sm:text-xs font-bold inline-flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        <span>Added</span>
                      </span>
                    )}
                  </div>

                  <div className="w-full p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-2">
                    <h3 className="font-display text-sm sm:text-lg font-semibold text-[#1B1410] leading-snug line-clamp-2">
                      {item.itemName}
                    </h3>
                    <span className="font-mono-tabular text-xs sm:text-sm font-bold text-[#C59B43] shrink-0">
                      {primaryPrice}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Automatic Quotation Summary */}
          <aside className="lg:col-span-5 studio-dark-card rounded-3xl p-6 sm:p-7 text-[#FBF8F3] lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#FBF8F3]/12">
              <div>
                <p className="text-xs text-[#C59B43] font-medium">Live Quotation Summary</p>
                <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#FBF8F3]">
                  Estimated Breakdown
                </h3>
              </div>
              <span className="font-mono-tabular text-xs text-[#FBF8F3]/75">
                {lineSummaries.length} {lineSummaries.length === 1 ? 'Item' : 'Items'}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="quote-customer-name" className="block text-xs text-[#FBF8F3]/75 mb-1.5">
                  Your Name (Optional for PDF Header)
                </label>
                <input
                  id="quote-customer-name"
                  type="text"
                  maxLength={80}
                  value={customerRefName}
                  onChange={(e) => setCustomerRefName(e.target.value)}
                  placeholder="e.g. Karthik & Ananya"
                  className="w-full rounded-xl bg-[#140F0C] border border-[#FBF8F3]/15 px-3.5 py-2.5 text-sm text-[#FBF8F3] placeholder:text-[#FBF8F3]/40 focus:outline-none focus:border-[#C59B43]"
                />
              </div>
            </div>

            {lineSummaries.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#FBF8F3]/70">
                Tap any product on the left to view full specs and add it to your live quotation.
              </div>
            ) : (
              <div className="mt-5 space-y-4 max-h-[340px] overflow-y-auto pr-1">
                {lineSummaries.map(({ item, sel, rate, lineTotal }) => (
                  <div
                    key={item.itemId}
                    className="rounded-2xl bg-[#140F0C] border border-[#FBF8F3]/10 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#FBF8F3]">{item.itemName}</p>
                        <p className="text-xs text-[#FBF8F3]/60 mt-0.5">
                          {item.category} · {formatINR(rate)} {sel.mode === 'hourly' ? '/ hr' : '/ unit'}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.itemName}`}
                        onClick={() => toggleItem(item)}
                        className="text-[#FBF8F3]/50 hover:text-red-400 transition-colors cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex rounded-lg bg-[#281E18] p-0.5 border border-[#FBF8F3]/10">
                        <button
                          type="button"
                          onClick={() => updateSelection(item.itemId, { mode: 'unit' })}
                          className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                            sel.mode === 'unit'
                              ? 'bg-[#C59B43] text-[#1B1410] font-bold'
                              : 'text-[#FBF8F3]/75'
                          }`}
                        >
                          Per Unit
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelection(item.itemId, { mode: 'hourly' })}
                          className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                            sel.mode === 'hourly'
                              ? 'bg-[#C59B43] text-[#1B1410] font-bold'
                              : 'text-[#FBF8F3]/75'
                          }`}
                        >
                          Hourly
                        </button>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#FBF8F3]/60">Qty</span>
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              updateSelection(item.itemId, { quantity: Math.max(1, sel.quantity - 1) })
                            }
                            className="w-6 h-6 rounded-md bg-[#281E18] border border-[#FBF8F3]/15 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono-tabular w-5 text-center">{sel.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateSelection(item.itemId, { quantity: sel.quantity + 1 })}
                            className="w-6 h-6 rounded-md bg-[#281E18] border border-[#FBF8F3]/15 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {sel.mode === 'hourly' && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#FBF8F3]/60">Hrs</span>
                            <input
                              type="number"
                              min={1}
                              max={72}
                              aria-label="Number of hours"
                              value={sel.hours}
                              onChange={(e) =>
                                updateSelection(item.itemId, {
                                  hours: Math.max(1, Math.min(72, Number(e.target.value) || 1)),
                                })
                              }
                              className="w-12 rounded-md bg-[#281E18] border border-[#FBF8F3]/15 px-1.5 py-0.5 text-center font-mono-tabular text-xs"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#FBF8F3]/10 text-xs">
                      <span className="text-[#FBF8F3]/60">
                        {sel.mode === 'hourly'
                          ? `${sel.quantity} × ${formatINR(item.hourlyPrice)} × ${sel.hours}h`
                          : `${sel.quantity} × ${formatINR(item.unitPrice)}`}
                      </span>
                      <span className="font-mono-tabular text-sm font-semibold text-[#C59B43]">
                        {formatINR(lineTotal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="quote-materials" className="block text-xs text-[#FBF8F3]/75 mb-1.5">
                Required Materials &amp; Custom Notes
              </label>
              <textarea
                id="quote-materials"
                rows={2}
                maxLength={400}
                value={requiredMaterialsNote}
                onChange={(e) => setRequiredMaterialsNote(e.target.value)}
                placeholder="Specify preferred flowers, fabric colors, stage dimensions, or venue constraints..."
                className="w-full rounded-xl bg-[#140F0C] border border-[#FBF8F3]/15 px-3.5 py-2 text-xs text-[#FBF8F3] placeholder:text-[#FBF8F3]/40 focus:outline-none focus:border-[#C59B43]"
              />
            </div>

            <div className="mt-5 pt-4 border-t border-[#FBF8F3]/15 space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#FBF8F3]/80">
                <span>Subtotal (Core Services)</span>
                <span className="font-mono-tabular">{formatINR(coreSubtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#FBF8F3]/80">
                <span>Additional Services</span>
                <span className="font-mono-tabular">{formatINR(additionalCharges)}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#FBF8F3]/10 text-base font-semibold">
                <span>Estimated Grand Total</span>
                <span className="font-mono-tabular text-xl text-[#C59B43]">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={lineSummaries.length === 0}
                onClick={handleDownloadPdf}
                className="py-3 px-4 rounded-xl bg-[#FBF8F3] text-[#1B1410] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#C59B43] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Quote</span>
              </button>

              <button
                type="button"
                disabled={lineSummaries.length === 0}
                onClick={handleSendQuotationWhatsApp}
                className="py-3 px-4 rounded-xl bg-[#0B5D38] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#094A2C] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <WhatsAppLogo className="w-4 h-4 shrink-0" />
                <span>Send via WhatsApp</span>
              </button>
            </div>

            {onProceedToCalendar && (
              <button
                type="button"
                onClick={onProceedToCalendar}
                className="mt-3 w-full py-3 px-4 rounded-xl border border-[#C59B43]/50 bg-[#140F0C] text-[#FBF8F3] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>Pick Date on 30-Day Calendar</span>
              </button>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
};
