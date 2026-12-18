import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import type { CalendarSlot, CalendarStatus } from '../types';
import { buildRolling30Days, getLocalTodayStr } from '../lib/calendar30';

interface BookingCalendarSectionProps {
  calendarSlots: Record<string, CalendarSlot>;
  calendarLoading: boolean;
  selectedDate: string | null;
  pendingServiceName?: string;
  onClearPendingService?: () => void;
  onOpenDatePage: (dateStr: string, status: CalendarStatus) => void;
}

export const BookingCalendarSection: React.FC<BookingCalendarSectionProps> = ({
  calendarSlots,
  calendarLoading,
  selectedDate,
  pendingServiceName,
  onClearPendingService,
  onOpenDatePage,
}) => {
  const todayStr = getLocalTodayStr();
  const rollingDays = useMemo(() => buildRolling30Days(), []);

  const rangeLabel = useMemo(() => {
    const first = rollingDays[0];
    const last = rollingDays[rollingDays.length - 1];
    return `${first.dayNumber} ${first.monthShort} – ${last.dayNumber} ${last.monthShort} ${last.year}`;
  }, [rollingDays]);

  const getDateStatus = (dateStr: string): CalendarStatus => {
    if (dateStr < todayStr) return 'unavailable';
    const slot = calendarSlots[dateStr];
    if (!slot) return 'available';
    return slot.status;
  };

  const statusStyles: Record<
    CalendarStatus,
    { cell: string; label: string; badge: string }
  > = {
    available: {
      cell: 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:border-emerald-700 hover:bg-emerald-100/70',
      label: 'AVAILABLE',
      badge: 'text-emerald-800',
    },
    booked: {
      cell: 'bg-red-50 border-red-300 text-red-950 hover:border-red-600',
      label: 'BOOKED',
      badge: 'text-red-700',
    },
    pending: {
      cell: 'bg-amber-50 border-amber-300 text-amber-950 hover:border-amber-600',
      label: 'PENDING',
      badge: 'text-amber-800',
    },
    unavailable: {
      cell: 'bg-[#F2ECE1] border-[#1B1410]/15 text-[#5C4E45] hover:border-[#1B1410]/40',
      label: 'BLOCKED',
      badge: 'text-[#5C4E45]',
    },
  };

  return (
    <section id="calendar" className="scroll-mt-20 px-4 sm:px-6 lg:px-10 py-16 lg:py-24 bg-[#1B1410] text-[#FBF8F3]">
      <div className="max-w-[1100px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#C59B43] mb-1.5">
              Next 30 Days Live Availability · {rangeLabel}
            </p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#FBF8F3]"
              style={{ textWrap: 'balance' }}
            >
              30-Day Booking Calendar.
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#FBF8F3]/75 max-w-sm leading-relaxed">
            Tap any date below to open its full booking &amp; availability page with all added items and details.
          </p>
        </div>

        {pendingServiceName && (
          <div className="mb-6 rounded-2xl bg-[#281E18] text-[#FBF8F3] px-5 py-3.5 flex items-center justify-between gap-4 border border-[#C59B43]/50">
            <p className="text-xs sm:text-sm">
              Selected Item: <span className="text-[#C59B43] font-semibold">{pendingServiceName}</span> — tap any
              date below to open booking.
            </p>
            {onClearPendingService && (
              <button
                type="button"
                aria-label="Clear selected service"
                onClick={onClearPendingService}
                className="text-[#FBF8F3]/70 hover:text-[#FBF8F3] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="bg-[#FFFFFF] text-[#1B1410] rounded-3xl p-5 sm:p-8 shadow-2xl border border-[#C59B43]/30">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#1B1410]/12">
            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B1410]">
                Next 30 Days
              </h3>
              <p className="text-xs font-mono-tabular text-[#5C4E45] mt-0.5">{rangeLabel}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-2 text-emerald-800">
                <span className="w-3 h-3 rounded bg-emerald-600 inline-block" />
                <span>Available</span>
              </span>
              <span className="inline-flex items-center gap-2 text-red-800">
                <span className="w-3 h-3 rounded bg-red-600 inline-block" />
                <span>Booked</span>
              </span>
              <span className="inline-flex items-center gap-2 text-amber-800">
                <span className="w-3 h-3 rounded bg-amber-500 inline-block" />
                <span>Pending</span>
              </span>
              <span className="inline-flex items-center gap-2 text-[#5C4E45]">
                <span className="w-3 h-3 rounded bg-[#A99B8E] inline-block" />
                <span>Unavailable</span>
              </span>
            </div>
          </div>

          {calendarLoading ? (
            <div className="py-16 text-center text-sm text-[#5C4E45]">
              Loading 30-day live availability...
            </div>
          ) : (
            <div className="pt-6 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5 sm:gap-3">
              {rollingDays.map((entry) => {
                const status = getDateStatus(entry.dateStr);
                const isSelected = selectedDate === entry.dateStr;
                const style = statusStyles[status];

                return (
                  <button
                    key={entry.dateStr}
                    type="button"
                    onClick={() => onOpenDatePage(entry.dateStr, status)}
                    aria-label={`${entry.dateStr}: ${style.label}`}
                    className={`rounded-2xl border p-3 sm:p-4 flex flex-col items-start justify-between gap-2 text-left transition-all cursor-pointer ${
                      style.cell
                    } ${
                      isSelected
                        ? 'ring-2 ring-[#1B1410] ring-offset-2 ring-offset-[#FFFFFF]'
                        : ''
                    }`}
                  >
                    <div className="w-full flex items-center justify-between text-[11px] font-medium opacity-80">
                      <span>{entry.weekdayShort}</span>
                      <span>{entry.isToday ? 'Today' : entry.monthShort}</span>
                    </div>

                    <div className="font-mono-tabular text-2xl sm:text-3xl font-bold leading-none">
                      {entry.dayNumber}
                    </div>

                    <span className={`text-[10px] sm:text-xs font-bold tracking-wide ${style.badge}`}>
                      {style.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
