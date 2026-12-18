import React, { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { BeforeAfterContent } from '../types';
import { COMPANY_NAME, isSafeUrl } from '../lib/constants';

interface BeforeAfterSliderProps {
  content: BeforeAfterContent;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({ content }) => {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(98, Math.max(2, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const beforeUrl = isSafeUrl(content.beforeImageUrl) ? content.beforeImageUrl : '';
  const afterUrl = isSafeUrl(content.afterImageUrl) ? content.afterImageUrl : '';

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#6E5D52] mb-2">Spatial Transformation</p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#2C1E16]"
              style={{ textWrap: 'balance' }}
            >
              From Bare Grounds to Finished Venue.
            </h2>
          </div>
          <p className="text-sm text-[#6E5D52] max-w-md leading-relaxed">
            Drag the divider across the frame to inspect how raw open spaces and trusses transform under our
            production crew.
          </p>
        </div>

        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[620px] rounded-3xl overflow-hidden select-none touch-none cursor-ew-resize bg-[#3A281E] shadow-xl border border-[#2C1E16]/15"
        >
          {afterUrl && (
            <img
              src={afterUrl}
              alt={`Transformed celebration venue by ${COMPANY_NAME}`}
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            {beforeUrl && (
              <img
                src={beforeUrl}
                alt="Empty raw venue before event staging"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="absolute top-4 left-4 z-10 px-3.5 py-1.5 rounded-xl bg-[#2C1E16] text-[#F6F1E7] text-xs font-semibold tracking-wider">
            {content.beforeLabel || 'BEFORE'}
          </div>
          <div className="absolute top-4 right-4 z-10 px-3.5 py-1.5 rounded-xl bg-[#B88E44] text-[#2C1E16] text-xs font-semibold tracking-wider">
            {content.afterLabel || 'OUR WORK'}
          </div>

          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 z-20 w-0.5 bg-[#FFFDF9]"
            style={{ left: `${position}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FFFDF9] text-[#2C1E16] shadow-lg border border-[#2C1E16]/20 flex items-center justify-center">
              <MoveHorizontal className="w-5 h-5" />
            </div>
          </div>

          <input
            type="range"
            min={2}
            max={98}
            value={Math.round(position)}
            onChange={(e) => setPosition(Number(e.target.value))}
            aria-label="Before and after venue transformation slider"
            className="sr-only"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[#6E5D52]">
          <span>{content.venueCaption}</span>
          <span className="font-mono-tabular">
            Showing {Math.round(position)}% {content.beforeLabel || 'BEFORE'} ·{' '}
            {Math.round(100 - position)}% {content.afterLabel || 'OUR WORK'}
          </span>
        </div>
      </div>
    </section>
  );
};
