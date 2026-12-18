import React, { useState } from 'react';
import { Lock, Menu, X } from 'lucide-react';
import { COMPANY_NAME } from '../lib/constants';

interface LiquidNavbarProps {
  onBookClick: () => void;
  onOpenAdmin: () => void;
}

export const LiquidNavbar: React.FC<LiquidNavbarProps> = ({ onBookClick, onOpenAdmin }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const primaryLinks = [
    { label: 'Projects', href: '#projects' },
    { label: 'Products', href: '#quotation' },
    { label: 'Calendar', href: '#calendar' },
    { label: 'Reviews', href: '#reviews' },
  ];

  const allDrawerLinks = [
    { label: 'Overview & Founder', href: '#top' },
    { label: 'Already Made Projects', href: '#projects' },
    { label: 'Our Products & Calculator', href: '#quotation' },
    { label: '30-Day Booking Calendar', href: '#calendar' },
    { label: 'Rate Comparison Image', href: '#comparison' },
    { label: 'Client Reviews', href: '#reviews' },
    { label: 'Event Services', href: '#services' },
    { label: 'Contact & Studio Location', href: '#contact' },
  ];

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-10 pt-3 pb-2">
      <div className="max-w-[1280px] mx-auto studio-nav rounded-2xl px-5 sm:px-7 py-3.5 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1B1410] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C59B43] rounded"
        >
          {COMPANY_NAME}
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C4E45]"
        >
          {primaryLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#1B1410] transition-colors duration-200 underline-offset-8 hover:underline decoration-[#C59B43] whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#1B1410] text-[#FBF8F3] text-xs sm:text-sm font-medium hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Your Event
          </button>

          {/* Three-Line Menu Button Visible on All Viewports */}
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open three-line navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#1B1410]/20 bg-[#FBF8F3] text-[#1B1410] hover:border-[#C59B43] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Three-Line Slide-Down Navigation + Admin Panel Link */}
      {menuOpen && (
        <div className="max-w-[1280px] mx-auto mt-2 studio-nav rounded-2xl p-4 sm:p-5 flex flex-col gap-2 shadow-2xl border border-[#1B1410]/15">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
            {allDrawerLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#1B1410] hover:bg-[#FBF8F3] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="pt-3 mt-1 border-t border-[#1B1410]/12 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onBookClick();
              }}
              className="sm:hidden w-full py-3 rounded-xl bg-[#1B1410] text-[#FBF8F3] text-sm font-semibold cursor-pointer"
            >
              Book Your Event
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAdmin();
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0E0B09] text-[#FBF8F3] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#C59B43]" />
              <span>Admin Panel</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
