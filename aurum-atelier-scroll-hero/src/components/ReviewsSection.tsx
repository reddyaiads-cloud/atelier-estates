import React from 'react';
import { Star } from 'lucide-react';
import {
  BUSINESS_HOURS,
  BUSINESS_RATING,
  BUSINESS_REVIEWS_COUNT,
  COMPANY_NAME,
} from '../lib/constants';
import { DEFAULT_REVIEWS } from '../data/defaults';

export const ReviewsSection: React.FC = () => {
  return (
    <section
      id="reviews"
      className="scroll-mt-20 px-4 sm:px-6 lg:px-10 py-16 lg:py-24 border-t border-[#1B1410]/12 bg-[#F2ECE1]"
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#5C4E45] mb-2">
              {COMPANY_NAME} · Client Feedback
            </p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#1B1410]"
              style={{ textWrap: 'balance' }}
            >
              Rated {BUSINESS_RATING} ★ Across {BUSINESS_REVIEWS_COUNT} Reviews.
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm text-[#1B1410]">
            <span className="inline-flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-[#C59B43] text-[#C59B43]" />
              ))}
            </span>
            <span className="font-semibold">{BUSINESS_RATING} / 5.0</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#5C4E45]">{BUSINESS_HOURS}</span>
          </div>
        </div>

        {/* 2x2 Client Review Set */}
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {DEFAULT_REVIEWS.map((review) => (
            <article
              key={review.reviewId}
              className="studio-card rounded-2xl p-3.5 sm:p-7 flex flex-col justify-between gap-3 sm:gap-5"
            >
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#5C4E45]">
                  <span className="inline-flex items-center gap-0.5">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-[#C59B43] text-[#C59B43]" />
                    ))}
                  </span>
                  <span>{review.eventDate}</span>
                </div>
                <p className="text-xs sm:text-base text-[#1B1410]/85 leading-relaxed line-clamp-5 sm:line-clamp-none">
                  “{review.comment}”
                </p>
              </div>

              <div className="pt-2.5 sm:pt-4 border-t border-[#1B1410]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] sm:text-xs">
                <span className="font-semibold text-[#1B1410]">{review.reviewerName}</span>
                <span className="text-[#5C4E45] truncate">{review.eventType}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
