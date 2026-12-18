import React, { useEffect, useMemo, useState } from 'react';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Lock,
  PackageCheck,
  Phone,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  BUSINESS_PHONE_DISPLAY,
  BUSINESS_TEL_HREF,
  COMPANY_NAME,
  EVENT_CATEGORIES,
  LIMITS,
  buildBookingWhatsAppMessage,
  buildWhatsAppUrl,
  formatINR,
  triggerExternalWhatsAppRedirect,
} from '../lib/constants';
import { buildRolling30Days, getLocalTodayStr } from '../lib/calendar30';
import type {
  CalendarSlot,
  CalendarStatus,
  PricingItem,
  QuotationSelection,
  ServiceItem,
} from '../types';
import { WhatsAppLogo } from './WhatsAppLogo';

interface BookingPageProps {
  initialDate: string;
  services: ServiceItem[];
  pricingItems: PricingItem[];
  selectedServices: string[];
  quotationSelections: Record<string, QuotationSelection>;
  onToggleService: (serviceName: string) => void;
  calendarSlots: Record<string, CalendarSlot>;
  onBookingSynced?: (dateStr: string) => void;
  onBack: () => void;
}

interface SubmittedBookingSummary {
  bookingId: string;
  customerName: string;
  customerPhone: string;
  eventDate: string;
  eventCategory: string;
  eventLocation: string;
  guests: number;
  selectedServices: string[];
  quotationSummaryLines: string[];
  quotationTotalText?: string;
  estimatedBudget: string;
  additionalRequirements: string;
}

export const BookingPage: React.FC<BookingPageProps> = ({
  initialDate,
  services,
  pricingItems,
  selectedServices,
  quotationSelections,
  onToggleService,
  calendarSlots,
  onBookingSynced,
  onBack,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [eventDate, setEventDate] = useState(initialDate);
  const [showInlineCal, setShowInlineCal] = useState(false);
  const [eventCategory, setEventCategory] = useState(EVENT_CATEGORIES[0]);
  const [eventLocation, setEventLocation] = useState('');
  const [guests, setGuests] = useState('250');
  const [estimatedBudget, setEstimatedBudget] = useState('₹5,00,000 – ₹10,00,000');
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedBookingSummary | null>(null);

  const rollingDays = useMemo(() => buildRolling30Days(), []);
  const todayStr = getLocalTodayStr();

  const activeServiceNames = useMemo(
    () => services.filter((s) => s.active).map((s) => s.name),
    [services]
  );

  const activePricing = useMemo(() => pricingItems.filter((p) => p.active), [pricingItems]);

  const quotationRows = useMemo(() => {
    return Object.values(quotationSelections)
      .map((sel) => {
        const item = activePricing.find((p) => p.itemId === sel.itemId);
        if (!item) return null;
        const lineTotal =
          sel.mode === 'hourly'
            ? sel.quantity * item.hourlyPrice * sel.hours
            : sel.quantity * item.unitPrice;
        return { item, sel, lineTotal };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
  }, [quotationSelections, activePricing]);

  const quotationTotal = useMemo(
    () => quotationRows.reduce((sum, r) => sum + r.lineTotal, 0),
    [quotationRows]
  );

  const currentDateStatus: CalendarStatus = useMemo(() => {
    if (!eventDate || eventDate < todayStr) return 'unavailable';
    return calendarSlots[eventDate]?.status ?? 'available';
  }, [eventDate, calendarSlots, todayStr]);

  const formattedSelectedDate = useMemo(() => {
    if (!eventDate) return '';
    return new Date(`${eventDate}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [eventDate]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [submitted, eventDate]);

  useEffect(() => {
    setEventDate(initialDate);
    if (quotationTotal > 0) {
      setEstimatedBudget(`${formatINR(quotationTotal)} (Catalogue Estimate)`);
    }
    setShowInlineCal(false);
    setErrorMsg(null);
  }, [initialDate, quotationTotal]);

  const getDateStatus = (dStr: string): CalendarStatus => {
    if (dStr < todayStr) return 'unavailable';
    return calendarSlots[dStr]?.status ?? 'available';
  };

  const buildCurrentQuotationLines = () =>
    quotationRows.map((row) => {
      const detail =
        row.sel.mode === 'hourly'
          ? `${row.sel.quantity} × ${row.sel.hours}h`
          : `${row.sel.quantity} unit(s)`;
      return `${row.item.itemName} (${detail}) — ${formatINR(row.lineTotal)}`;
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (currentDateStatus !== 'available') {
      setErrorMsg('This date is currently not open. Please switch to an available green date below.');
      return;
    }

    if (!confirmed) {
      setErrorMsg('Please check the confirmation box confirming your event details are correct.');
      return;
    }

    const effectiveServices =
      selectedServices.length > 0
        ? selectedServices
        : quotationRows.length > 0
          ? quotationRows.map((r) => r.item.itemName)
          : [];

    if (effectiveServices.length === 0) {
      setErrorMsg('Please select at least one required service or catalogue product.');
      return;
    }

    setSubmitting(true);
    try {
      const quotationLines = buildCurrentQuotationLines();
      const combinedNotes = [
        additionalRequirements.trim(),
        quotationLines.length > 0 ? `Booked Systems:\n${quotationLines.join('\n')}` : '',
      ]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, LIMITS.REQUIREMENTS_MAX);

      const prepResp = await fetch('/api/bookings/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          eventDate,
          eventCategory,
          eventLocation,
          guests: Number(guests),
          selectedServices: effectiveServices,
          estimatedBudget,
          additionalRequirements: combinedNotes,
          confirmed,
        }),
      });

      const prepData = (await prepResp.json()) as {
        error?: string;
        bookingId?: string;
        receiptToken?: string;
        sanitized?: {
          customerName: string;
          customerPhone: string;
          eventDate: string;
          eventCategory: string;
          eventLocation: string;
          guests: number;
          selectedServices: string[];
          estimatedBudget: string;
          additionalRequirements: string;
        };
      };

      if (!prepResp.ok || !prepData.bookingId || !prepData.sanitized) {
        setErrorMsg(prepData.error || 'Unable to validate booking request. Please review your details.');
        setSubmitting(false);
        return;
      }

      const { bookingId, sanitized, receiptToken } = prepData;

      try {
        await runTransaction(db, async (tx) => {
          const calRef = doc(db, 'calendar', sanitized.eventDate);
          const bookingRef = doc(db, 'bookings', bookingId);
          const calSnap = await tx.get(calRef);

          if (calSnap.exists()) {
            const existingStatus = calSnap.data().status as string;
            if (existingStatus !== 'available') {
              throw new Error('DATE_NOT_AVAILABLE');
            }
          }

          tx.set(bookingRef, {
            bookingId,
            customerName: sanitized.customerName,
            customerPhone: sanitized.customerPhone,
            eventDate: sanitized.eventDate,
            eventCategory: sanitized.eventCategory,
            eventLocation: sanitized.eventLocation,
            guests: sanitized.guests,
            selectedServices: sanitized.selectedServices,
            estimatedBudget: sanitized.estimatedBudget,
            additionalRequirements: sanitized.additionalRequirements,
            status: 'pending',
            createdAt: serverTimestamp(),
          });

          tx.set(calRef, {
            date: sanitized.eventDate,
            status: 'pending',
            bookingId,
            updatedAt: serverTimestamp(),
          });
        });
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message === 'DATE_NOT_AVAILABLE') {
          setErrorMsg(
            'This date was just placed on hold or booked by another client. Please choose another available green date.'
          );
          setSubmitting(false);
          return;
        }
        handleFirestoreError(txErr, OperationType.WRITE, `bookings/${bookingId}`);
      }

      if (receiptToken) {
        try {
          await fetch('/api/bookings/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ receiptToken }),
          });
          onBookingSynced?.(sanitized.eventDate);
        } catch {
          // Firestore booking succeeded; server sync failure does not block customer confirmation
        }
      }

      const summary: SubmittedBookingSummary = {
        bookingId,
        ...sanitized,
        quotationSummaryLines: quotationLines,
        quotationTotalText: quotationRows.length > 0 ? formatINR(quotationTotal) : undefined,
      };
      setSubmitted(summary);

      const redirectUrl = buildWhatsAppUrl(buildBookingWhatsAppMessage(summary));
      triggerExternalWhatsAppRedirect(redirectUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save your booking request. Please try calling +91 95919 62821.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const liveDraftWhatsAppUrl = buildWhatsAppUrl(
    buildBookingWhatsAppMessage({
      customerName: customerName.trim() || 'Interested Client',
      customerPhone: customerPhone.trim() || 'Via WhatsApp',
      eventDate,
      eventCategory,
      eventLocation: eventLocation.trim() || 'Bengaluru',
      guests: Number(guests) || 250,
      selectedServices:
        selectedServices.length > 0 ? selectedServices : ['General Event Consultation'],
      quotationSummaryLines: buildCurrentQuotationLines(),
      quotationTotalText: quotationRows.length > 0 ? formatINR(quotationTotal) : undefined,
      estimatedBudget,
      additionalRequirements: additionalRequirements.trim(),
    })
  );

  const submittedWhatsAppUrl = submitted
    ? buildWhatsAppUrl(buildBookingWhatsAppMessage(submitted))
    : liveDraftWhatsAppUrl;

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
            <span>BACK TO 30-DAY CALENDAR</span>
          </button>

          <div className="text-right">
            <p className="text-xs font-semibold text-[#C59B43]">{COMPANY_NAME}</p>
            <p className="font-display text-lg sm:text-xl font-semibold text-[#1B1410]">
              {submitted ? 'Booking Summary & Confirmation' : formattedSelectedDate || eventDate}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-10">
        {submitted ? (
          /* DEDICATED FULL-PAGE CONFIRMATION WITH THREE CLEAR RECTANGULAR SECTIONS */
          <div className="space-y-8">
            <div className="bg-[#1B1410] text-[#FBF8F3] rounded-2xl p-6 sm:p-8 border border-[#C59B43]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-bold tracking-wider uppercase">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Date Held &amp; Booking Recorded</span>
                </div>
                <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#FBF8F3]">
                  You Have Requested {submitted.eventDate}.
                </h1>
                <p className="text-sm text-[#FBF8F3]/80 max-w-2xl">
                  Review your three booking sections below. Tap the WhatsApp button to message our Banashankari desk
                  with all booked systems directly.
                </p>
              </div>
              <div className="bg-[#281E18] border border-[#C59B43]/40 rounded-xl px-5 py-4 shrink-0">
                <p className="text-[11px] text-[#C59B43] font-semibold uppercase">Reference Code</p>
                <p className="font-mono-tabular text-xl font-bold text-[#FBF8F3] mt-0.5">
                  {submitted.bookingId}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              <section className="bg-[#FFFFFF] border-2 border-[#1B1410]/20 rounded-xl p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="pb-4 mb-4 border-b border-[#1B1410]/12">
                    <p className="text-xs font-bold text-[#C59B43] uppercase tracking-wider">Section 01</p>
                    <h2 className="font-display text-2xl font-semibold text-[#1B1410] mt-1">
                      Client &amp; Celebration Details
                    </h2>
                  </div>

                  <dl className="space-y-3 text-sm">
                    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1B1410]/8">
                      <dt className="text-xs text-[#5C4E45]">Event Date</dt>
                      <dd className="font-mono-tabular font-semibold text-[#1B1410]">{submitted.eventDate}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1B1410]/8">
                      <dt className="text-xs text-[#5C4E45]">Calendar Status</dt>
                      <dd className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded">
                        PENDING CONFIRMATION
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1B1410]/8">
                      <dt className="text-xs text-[#5C4E45]">Customer Name</dt>
                      <dd className="font-semibold text-[#1B1410]">{submitted.customerName}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1B1410]/8">
                      <dt className="text-xs text-[#5C4E45]">WhatsApp Number</dt>
                      <dd className="font-mono-tabular font-medium text-[#1B1410]">
                        {submitted.customerPhone}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1B1410]/8">
                      <dt className="text-xs text-[#5C4E45]">Event Category</dt>
                      <dd className="font-medium text-[#1B1410]">{submitted.eventCategory}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1B1410]/8">
                      <dt className="text-xs text-[#5C4E45]">Location / Venue</dt>
                      <dd className="font-medium text-[#1B1410] text-right">{submitted.eventLocation}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1B1410]/8">
                      <dt className="text-xs text-[#5C4E45]">Guest Count</dt>
                      <dd className="font-mono-tabular font-semibold text-[#1B1410]">
                        {submitted.guests} Guests
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-1.5">
                      <dt className="text-xs text-[#5C4E45]">Estimated Budget</dt>
                      <dd className="font-mono-tabular font-semibold text-[#1B1410]">
                        {submitted.estimatedBudget}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>

              <section className="bg-[#FFFFFF] border-2 border-[#C59B43] rounded-xl p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="pb-4 mb-4 border-b border-[#1B1410]/12 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#C59B43] uppercase tracking-wider">Section 02</p>
                      <h2 className="font-display text-2xl font-semibold text-[#1B1410] mt-1">
                        Booked Event Systems
                      </h2>
                    </div>
                    <PackageCheck className="w-6 h-6 text-[#C59B43] shrink-0" />
                  </div>

                  <p className="text-xs font-semibold text-[#1B1410] bg-[#F2ECE1] px-3.5 py-2.5 rounded-lg mb-4">
                    Confirmed selection — you have booked these systems and event services:
                  </p>

                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-[#5C4E45] mb-2">
                        Selected Services ({submitted.selectedServices.length})
                      </p>
                      <ul className="space-y-2">
                        {submitted.selectedServices.map((svc) => (
                          <li
                            key={svc}
                            className="flex items-center gap-2.5 text-sm font-medium text-[#1B1410] bg-[#FBF8F3] border border-[#1B1410]/10 rounded-lg px-3 py-2"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                            <span>{svc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {submitted.quotationSummaryLines.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-[#5C4E45] mb-2">
                          Catalogue Systems Added ({submitted.quotationSummaryLines.length})
                        </p>
                        <ul className="space-y-2">
                          {submitted.quotationSummaryLines.map((line, i) => (
                            <li
                              key={i}
                              className="text-xs font-medium text-[#1B1410] bg-[#F2ECE1] border border-[#C59B43]/40 rounded-lg px-3 py-2"
                            >
                              {line}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {submitted.quotationTotalText && (
                  <div className="mt-5 pt-4 border-t border-[#1B1410]/15 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#5C4E45]">Estimated Systems Total</span>
                    <span className="font-mono-tabular text-lg font-bold text-[#1B1410]">
                      {submitted.quotationTotalText}
                    </span>
                  </div>
                )}
              </section>

              <section className="bg-[#1B1410] text-[#FBF8F3] border-2 border-[#C59B43]/60 rounded-xl p-6 sm:p-7 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="pb-4 border-b border-[#FBF8F3]/12 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#C59B43] uppercase tracking-wider">Section 03</p>
                      <h2 className="font-display text-2xl font-semibold text-[#FBF8F3] mt-1">
                        Direct WhatsApp Dispatch
                      </h2>
                    </div>
                    <ShieldCheck className="w-6 h-6 text-[#C59B43] shrink-0" />
                  </div>

                  <p className="text-xs sm:text-sm text-[#FBF8F3]/85 leading-relaxed">
                    Zero advance payment is charged on this website. Tap below to open WhatsApp directly with our
                    Banashankari desk ({BUSINESS_PHONE_DISPLAY}) with all booked systems and event details attached.
                  </p>
                </div>

                <div className="space-y-3 pt-6">
                  <a
                    href={submittedWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-4 px-5 rounded-xl bg-[#115E3B] border border-[#25D366]/60 text-white text-sm font-bold flex items-center justify-center gap-3 hover:bg-[#0D4A2E] transition-colors"
                  >
                    <WhatsAppLogo className="w-6 h-6 shrink-0" />
                    <span>SEND DETAILS TO WHATSAPP</span>
                  </a>

                  <a
                    href={BUSINESS_TEL_HREF}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#C59B43] text-[#1B1410] text-sm font-bold flex items-center justify-center gap-2.5 hover:bg-[#FBF8F3] transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>CALL STUDIO ({BUSINESS_PHONE_DISPLAY})</span>
                  </a>
                </div>
              </section>
            </div>

            <div className="pt-4 flex justify-center">
              <button
                type="button"
                onClick={onBack}
                className="w-full sm:w-auto min-w-[300px] px-10 py-5 rounded-2xl bg-[#0E0B09] text-[#FBF8F3] text-base font-bold tracking-wide inline-flex items-center justify-center gap-3 shadow-xl hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>BACK TO MAIN WEBSITE</span>
              </button>
            </div>
          </div>
        ) : currentDateStatus !== 'available' ? (
          /* DEDICATED PAGE VIEW FOR UNAVAILABLE / BOOKED / PENDING DATES */
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="bg-[#FFFFFF] border-2 border-[#1B1410]/20 rounded-3xl p-7 sm:p-10 space-y-6 shadow-md">
              <div className="flex items-start gap-4">
                {currentDateStatus === 'booked' ? (
                  <Lock className="w-8 h-8 text-red-700 shrink-0 mt-1" />
                ) : currentDateStatus === 'pending' ? (
                  <Clock className="w-8 h-8 text-amber-700 shrink-0 mt-1" />
                ) : (
                  <XCircle className="w-8 h-8 text-[#5C4E45] shrink-0 mt-1" />
                )}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5C4E45]">
                    {eventDate} · {currentDateStatus}
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1410] mt-1">
                    {currentDateStatus === 'booked'
                      ? 'This Date Has Already Been Booked.'
                      : currentDateStatus === 'pending'
                        ? 'This Date Is Pending Verification.'
                        : 'This Date Is Blocked / Unavailable.'}
                  </h1>
                  <p className="text-sm text-[#5C4E45] mt-2 leading-relaxed">
                    {currentDateStatus === 'booked'
                      ? `${formattedSelectedDate} is already reserved by another client. Please tap any available green date below from the next 30 days.`
                      : currentDateStatus === 'pending'
                        ? `${formattedSelectedDate} currently has a booking request under review. Call us or tap another open green date below.`
                        : `${formattedSelectedDate} is marked unavailable on our schedule. Tap any available green date below to book.`}
                  </p>
                </div>
              </div>

              {/* 30-Day Quick Switcher right on the Date Details page */}
              <div className="pt-4 border-t border-[#1B1410]/12 space-y-3">
                <p className="text-xs font-semibold text-[#1B1410]">
                  Pick an Available Green Date (Next 30 Days):
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {rollingDays.map((entry) => {
                    const st = getDateStatus(entry.dateStr);
                    const cls =
                      st === 'available'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:border-emerald-700'
                        : st === 'booked'
                          ? 'bg-red-50 border-red-200 text-red-700 opacity-65'
                          : st === 'pending'
                            ? 'bg-amber-50 border-amber-200 text-amber-800 opacity-65'
                            : 'bg-[#F2ECE1] border-[#1B1410]/10 text-[#5C4E45] opacity-65';

                    return (
                      <button
                        key={entry.dateStr}
                        type="button"
                        onClick={() => setEventDate(entry.dateStr)}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer ${cls} ${
                          eventDate === entry.dateStr ? 'ring-2 ring-[#1B1410]' : ''
                        }`}
                      >
                        <div className="text-[10px] opacity-75">{entry.monthShort}</div>
                        <div className="font-mono-tabular text-sm font-bold">{entry.dayNumber}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onBack}
                  className="px-7 py-4 rounded-xl bg-[#0E0B09] text-[#FBF8F3] text-sm font-bold inline-flex items-center gap-2 hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>BACK TO 30-DAY CALENDAR</span>
                </button>

                <a
                  href={BUSINESS_TEL_HREF}
                  className="px-6 py-4 rounded-xl border-2 border-[#1B1410]/20 text-sm font-bold inline-flex items-center gap-2 hover:border-[#C59B43]"
                >
                  <Phone className="w-4 h-4 text-[#C59B43]" />
                  <span>CALL ({BUSINESS_PHONE_DISPLAY})</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          /* DEDICATED FULL-PAGE BOOKING FORM + RECTANGULAR SUMMARY FOR AVAILABLE GREEN DATE */
          <div className="space-y-8">
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CalendarCheck2 className="w-6 h-6 text-emerald-700 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-emerald-800 uppercase">
                    Yes, This Date Is Available (Green)
                  </p>
                  <p className="font-display text-2xl font-semibold text-emerald-950">
                    {formattedSelectedDate}
                  </p>
                </div>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-emerald-900 bg-white px-3 py-1.5 rounded-lg border border-emerald-300">
                {eventDate}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Booking Form */}
              <form
                onSubmit={handleSubmit}
                className="lg:col-span-7 bg-[#FFFFFF] border-2 border-[#1B1410]/15 rounded-2xl p-6 sm:p-8 space-y-5 shadow-md"
              >
                <div className="pb-4 border-b border-[#1B1410]/12">
                  <p className="text-xs font-bold text-[#C59B43] uppercase tracking-wider">
                    Zero-Payment Event Reservation
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B1410] mt-1">
                    Finalize Your Event Details
                  </h1>
                </div>

                {errorMsg && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-900">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pg-name" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                      Customer Name *
                    </label>
                    <input
                      id="pg-name"
                      type="text"
                      required
                      minLength={LIMITS.NAME_MIN}
                      maxLength={LIMITS.NAME_MAX}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C59B43]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pg-phone" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                      WhatsApp Number *
                    </label>
                    <input
                      id="pg-phone"
                      type="tel"
                      required
                      minLength={LIMITS.PHONE_MIN}
                      maxLength={LIMITS.PHONE_MAX}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C59B43]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pg-date" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                      Selected Event Date (Next 30 Days) *
                    </label>
                    <button
                      type="button"
                      id="pg-date"
                      onClick={() => setShowInlineCal((prev) => !prev)}
                      className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm font-mono-tabular flex items-center justify-between hover:border-[#C59B43] cursor-pointer"
                    >
                      <span>{eventDate}</span>
                      <Calendar className="w-4 h-4 text-[#C59B43]" />
                    </button>
                  </div>

                  <div>
                    <label htmlFor="pg-category" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                      Event Category *
                    </label>
                    <select
                      id="pg-category"
                      value={eventCategory}
                      onChange={(e) => setEventCategory(e.target.value)}
                      className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C59B43]"
                    >
                      {EVENT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {showInlineCal && (
                  <div className="rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 p-4 space-y-3">
                    <span className="text-xs font-semibold text-[#5C4E45] block">
                      Switch Date (Next 30 Days Only)
                    </span>
                    <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
                      {rollingDays.map((entry) => {
                        const st = getDateStatus(entry.dateStr);
                        const disabled = st !== 'available';
                        const cls =
                          st === 'available'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:border-emerald-600'
                            : st === 'booked'
                              ? 'bg-red-50 border-red-200 text-red-700 opacity-60 cursor-not-allowed'
                              : st === 'pending'
                                ? 'bg-amber-50 border-amber-200 text-amber-800 opacity-60 cursor-not-allowed'
                                : 'bg-[#F2ECE1] border-[#1B1410]/10 text-[#5C4E45] cursor-not-allowed';

                        return (
                          <button
                            key={entry.dateStr}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              setEventDate(entry.dateStr);
                              setShowInlineCal(false);
                            }}
                            className={`p-1.5 rounded-lg border text-center font-mono-tabular ${cls} ${
                              eventDate === entry.dateStr ? 'ring-2 ring-[#1B1410]' : ''
                            }`}
                          >
                            <div className="text-[9px] opacity-75">{entry.monthShort}</div>
                            <div className="text-xs font-bold">{entry.dayNumber}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pg-location" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                      Event Location / Venue *
                    </label>
                    <input
                      id="pg-location"
                      type="text"
                      required
                      maxLength={LIMITS.LOCATION_MAX}
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      placeholder="Convention hall or area in Bengaluru"
                      className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C59B43]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pg-guests" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                      Number of Guests *
                    </label>
                    <input
                      id="pg-guests"
                      type="number"
                      required
                      min={LIMITS.GUESTS_MIN}
                      max={LIMITS.GUESTS_MAX}
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm font-mono-tabular focus:outline-none focus:border-[#C59B43]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="pg-budget" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                    Estimated Budget *
                  </label>
                  <input
                    id="pg-budget"
                    type="text"
                    required
                    maxLength={LIMITS.BUDGET_MAX}
                    value={estimatedBudget}
                    onChange={(e) => setEstimatedBudget(e.target.value)}
                    placeholder="e.g. ₹5,00,000 – ₹10,00,000"
                    className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C59B43]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#1B1410] mb-2">
                    Required Services * (Select 1 or More)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto rounded-xl bg-[#FBF8F3] border border-[#1B1410]/15 p-3">
                    {activeServiceNames.map((name) => {
                      const checked = selectedServices.includes(name);
                      return (
                        <label
                          key={name}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                            checked ? 'bg-[#1B1410] text-[#FBF8F3] font-semibold' : 'hover:bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleService(name)}
                            className="accent-[#C59B43]"
                          />
                          <span>{name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="pg-req" className="block text-xs font-semibold text-[#1B1410] mb-1.5">
                    Additional Requirements
                  </label>
                  <textarea
                    id="pg-req"
                    rows={3}
                    maxLength={LIMITS.REQUIREMENTS_MAX}
                    value={additionalRequirements}
                    onChange={(e) => setAdditionalRequirements(e.target.value)}
                    placeholder="Theme colors, flower preferences, tent dimensions, or special requests..."
                    className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C59B43]"
                  />
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F2ECE1] border border-[#1B1410]/15 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 accent-[#1B1410]"
                  />
                  <span className="text-xs sm:text-sm font-medium text-[#1B1410]">
                    I confirm that my event details are correct.
                  </span>
                </label>

                <div className="pt-2 space-y-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 px-6 rounded-xl bg-[#1B1410] text-[#FBF8F3] text-sm sm:text-base font-bold hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-3"
                  >
                    <WhatsAppLogo className="w-6 h-6 shrink-0" />
                    <span>
                      {submitting
                        ? 'Confirming Date & Opening WhatsApp...'
                        : 'FINISH BOOKING · SEND TO WHATSAPP'}
                    </span>
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <a
                      href={liveDraftWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3 px-4 rounded-xl bg-[#0B5D38] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2.5 hover:bg-[#094A2C] transition-colors"
                    >
                      <WhatsAppLogo className="w-5 h-5 shrink-0" />
                      <span>WHATSAPP WITH DETAILS</span>
                    </a>
                    <a
                      href={BUSINESS_TEL_HREF}
                      className="py-3 px-4 rounded-xl border-2 border-[#1B1410]/20 bg-[#FFFFFF] text-[#1B1410] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 hover:border-[#C59B43] transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#C59B43]" />
                      <span>CALL NOW ({BUSINESS_PHONE_DISPLAY})</span>
                    </a>
                  </div>
                </div>
              </form>

              {/* Right: Rectangular Summary Cards of Booked Systems */}
              <aside className="lg:col-span-5 space-y-5">
                <div className="bg-[#1B1410] text-[#FBF8F3] rounded-2xl p-6 border border-[#C59B43]/50 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#FBF8F3]/12 pb-3">
                    <div>
                      <p className="text-xs font-bold text-[#C59B43] uppercase">Rectangle Preview</p>
                      <h2 className="font-display text-2xl font-semibold">Systems Being Booked</h2>
                    </div>
                    <PackageCheck className="w-6 h-6 text-[#C59B43]" />
                  </div>

                  <p className="text-xs text-[#FBF8F3]/75">
                    Date Selected: <span className="font-mono-tabular font-bold text-[#C59B43]">{eventDate}</span>
                  </p>

                  {selectedServices.length === 0 && quotationRows.length === 0 ? (
                    <p className="text-xs text-[#FBF8F3]/65 bg-[#281E18] p-4 rounded-xl">
                      Select services on the left or add products from the catalogue to see your booked systems list.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedServices.length > 0 && (
                        <div className="bg-[#281E18] rounded-xl p-4 space-y-1.5">
                          <p className="text-[11px] font-bold text-[#C59B43] uppercase">
                            Booked Services ({selectedServices.length})
                          </p>
                          {selectedServices.map((svc) => (
                            <p key={svc} className="text-xs text-[#FBF8F3]">
                              • {svc}
                            </p>
                          ))}
                        </div>
                      )}

                      {quotationRows.length > 0 && (
                        <div className="bg-[#281E18] rounded-xl p-4 space-y-2">
                          <p className="text-[11px] font-bold text-[#C59B43] uppercase">
                            Booked Products ({quotationRows.length})
                          </p>
                          {quotationRows.map(({ item, sel, lineTotal }) => (
                            <div
                              key={item.itemId}
                              className="flex items-center justify-between gap-2 text-xs text-[#FBF8F3] border-b border-[#FBF8F3]/10 pb-1.5"
                            >
                              <span className="truncate">
                                {item.itemName} (×{sel.quantity})
                              </span>
                              <span className="font-mono-tabular text-[#C59B43] shrink-0">
                                {formatINR(lineTotal)}
                              </span>
                            </div>
                          ))}
                          <div className="flex items-center justify-between pt-1 text-sm font-bold">
                            <span>Estimated Total</span>
                            <span className="font-mono-tabular text-[#C59B43]">{formatINR(quotationTotal)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Big Black Back Button */}
                <button
                  type="button"
                  onClick={onBack}
                  className="w-full py-4 px-6 rounded-2xl bg-[#0E0B09] text-[#FBF8F3] text-sm font-bold tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>BACK TO 30-DAY CALENDAR</span>
                </button>
              </aside>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
