import React from 'react';
import { ArrowDownRight, CalendarCheck2, Star } from 'lucide-react';
import {
  BUSINESS_HOURS,
  BUSINESS_RATING,
  BUSINESS_REVIEWS_COUNT,
  COMPANY_NAME,
  FOUNDER_NAME,
  FOUNDER_ROLE,
} from '../lib/constants';
import { HERO_FOUNDER_IMAGE } from '../data/defaults';

interface HeroSectionProps {
  onExploreWork: () => void;
  onBookEvent: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onExploreWork, onBookEvent }) => {
  return (
    <section id="top" className="px-4 sm:px-6 lg:px-10 pt-6 pb-16 lg:pb-24">
      <div className="max-w-[1280px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Introduction Column */}
          <div className="lg:col-span-7 flex flex-col justify-between py-2 lg:py-6">
            <div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#5C4E45] mb-5">
                <span className="font-semibold text-[#1B1410]">{COMPANY_NAME}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#1B1410]">
                  <Star className="w-3.5 h-3.5 fill-[#C59B43] text-[#C59B43]" />
                  <span>{BUSINESS_RATING} ({BUSINESS_REVIEWS_COUNT} Reviews)</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{BUSINESS_HOURS}</span>
                <span aria-hidden="true">·</span>
                <span>Banashankari, Bengaluru</span>
              </div>

              <h1
                className="font-display text-[40px] sm:text-[54px] lg:text-[62px] font-semibold leading-[1.06] tracking-tight text-[#1B1410] mb-6 max-w-2xl"
                style={{ textWrap: 'balance' }}
              >
                Creating Extraordinary Celebrations.
              </h1>

              <p className="text-base sm:text-lg text-[#1B1410]/80 leading-relaxed max-w-[62ch] mb-6">
                Led by principal event architect <strong className="font-semibold text-[#1B1410]">{FOUNDER_NAME}</strong>,{' '}
                {COMPANY_NAME} plans and builds private weddings, carved mandaps, reception stages, anniversary &amp;
                baby shower backdrops, tent houses, fresh florals, and corporate conferences across Bengaluru.
              </p>

              <div className="border-t border-[#1B1410]/12 pt-5 mb-8">
                <p className="text-xs font-semibold text-[#5C4E45] mb-2">
                  Core Specialties
                </p>
                <p className="text-sm text-[#1B1410]/85 leading-relaxed max-w-[64ch]">
                  Wedding &amp; Stage Architecture · Reception Scenography · Engagement Ceremonies · Anniversary Party
                  Planning · Baby Shower Celebrations · Birthday Galas · German Hanger Tent Houses · Chilled Florals ·
                  Lighting &amp; Acoustics · Corporate Conferences
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onBookEvent}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#1B1410] text-[#FBF8F3] text-sm font-semibold hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>Book Your Event</span>
              </button>

              <button
                type="button"
                onClick={onExploreWork}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl studio-card text-[#1B1410] text-sm font-semibold hover:border-[#C59B43] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore Our Work</span>
                <ArrowDownRight className="w-4 h-4 text-[#C59B43]" />
              </button>
            </div>
          </div>

          {/* Founder Portrait Showcase (Zero gradients — crisp framed caption card below image or solid espresso panel) */}
          <div className="lg:col-span-5 flex flex-col rounded-3xl overflow-hidden bg-[#1B1410] border border-[#1B1410]/15 shadow-lg">
            <div className="relative flex-1 min-h-[360px] lg:min-h-[420px] bg-[#281E18]">
              <img
                src={HERO_FOUNDER_IMAGE}
                alt={`${FOUNDER_NAME}, Founder of ${COMPANY_NAME}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="bg-[#1B1410] px-6 py-5 border-t border-[#C59B43]/35 text-[#FBF8F3]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-2xl font-medium tracking-tight">{FOUNDER_NAME}</p>
                  <p className="text-xs text-[#C59B43] mt-0.5">{FOUNDER_ROLE}</p>
                </div>
                <span className="text-xs font-mono-tabular text-[#C59B43] shrink-0">
                  {BUSINESS_HOURS}
                </span>
              </div>
              <p className="text-xs text-[#FBF8F3]/75 mt-2.5 leading-relaxed">
                Every event inquiry is personally reviewed by our Banashankari desk for stage engineering, fresh
                flowers, and honest itemized quotations.
              </p>
            </div>
          </div>
        </div>

        {/* 2x2 Metric Strip below Hero Split */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="studio-card rounded-2xl p-5">
            <p className="font-display text-3xl font-semibold text-[#1B1410] tabular-nums">
              {BUSINESS_RATING} ★ · {BUSINESS_REVIEWS_COUNT} Reviews
            </p>
            <p className="text-xs text-[#5C4E45] mt-1">Verified Client Rating in Bengaluru</p>
          </div>
          <div className="studio-card rounded-2xl p-5">
            <p className="font-display text-3xl font-semibold text-[#1B1410] tabular-nums">420+ Celebrations</p>
            <p className="text-xs text-[#5C4E45] mt-1">Weddings, Anniversaries, Baby Showers &amp; Conferences</p>
          </div>
          <div className="studio-card rounded-2xl p-5">
            <p className="font-display text-3xl font-semibold text-[#1B1410] tabular-nums">{BUSINESS_HOURS}</p>
            <p className="text-xs text-[#5C4E45] mt-1">Round-the-Clock Production Support &amp; WhatsApp Desk</p>
          </div>
          <div className="studio-card rounded-2xl p-5">
            <p className="font-display text-3xl font-semibold text-[#1B1410]">Zero Online Payment</p>
            <p className="text-xs text-[#5C4E45] mt-1">Written Paper Quotation · Direct Personal Confirmation</p>
          </div>
        </div>
      </div>
    </section>
  );
};
