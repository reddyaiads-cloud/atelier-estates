import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Clock, Instagram, MapPin, Phone, Send, Star } from 'lucide-react';
import {
  BUSINESS_ADDRESS,
  BUSINESS_COORDS,
  BUSINESS_HOURS,
  BUSINESS_INSTAGRAM_URL,
  BUSINESS_PHONE_DISPLAY,
  BUSINESS_PHONE_LOCAL,
  BUSINESS_RATING,
  BUSINESS_REVIEWS_COUNT,
  BUSINESS_TEL_HREF,
  COMPANY_NAME,
  FOUNDER_NAME,
  buildWhatsAppUrl,
} from '../lib/constants';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import type { ServiceItem } from '../types';
import { WhatsAppLogo } from './WhatsAppLogo';

interface ContactAndFooterProps {
  services: ServiceItem[];
  onOpenAdmin: () => void;
  onBookEvent: () => void;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

const StudioLocationMarker: React.FC = () => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={BUSINESS_COORDS}
        title={COMPANY_NAME}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Pin background="#1B1410" borderColor="#C59B43" glyphColor="#C59B43" scale={1.15} />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)} maxWidth={250}>
          <div className="p-1 text-[#1B1410]">
            <p className="font-semibold text-sm">{COMPANY_NAME}</p>
            <p className="text-xs text-[#5C4E45] mt-1">{BUSINESS_ADDRESS}</p>
            <p className="text-xs font-medium mt-1">
              {BUSINESS_PHONE_LOCAL} · {BUSINESS_HOURS}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const ContactAndFooter: React.FC<ContactAndFooterProps> = ({
  services,
  onOpenAdmin,
  onBookEvent,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const resp = await fetch('/api/contact/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, eventDate, message }),
      });
      const data = (await resp.json()) as {
        error?: string;
        inquiryId?: string;
        sanitized?: {
          name: string;
          phone: string;
          email: string;
          eventDate: string;
          message: string;
        };
      };

      if (!resp.ok || !data.inquiryId || !data.sanitized) {
        setStatusMsg({ type: 'error', text: data.error || 'Could not validate contact message.' });
        setSubmitting(false);
        return;
      }

      try {
        await setDoc(doc(db, 'contactInquiries', data.inquiryId), {
          inquiryId: data.inquiryId,
          name: data.sanitized.name,
          phone: data.sanitized.phone,
          email: data.sanitized.email,
          eventDate: data.sanitized.eventDate,
          message: data.sanitized.message,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `contactInquiries/${data.inquiryId}`);
      }

      setName('');
      setPhone('');
      setEmail('');
      setEventDate('');
      setMessage('');
      setStatusMsg({
        type: 'success',
        text: `Thank you. Your enquiry (${data.inquiryId}) has been recorded and our team will reach out shortly.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send message right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const quickWhatsApp = buildWhatsAppUrl(
    `Hello ${COMPANY_NAME}! I would like to discuss an upcoming celebration.`
  );

  return (
    <>
      <section id="contact" className="px-4 sm:px-6 lg:px-10 py-16 lg:py-24 bg-[#1B1410] text-[#FBF8F3]">
        <div className="max-w-[1280px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-semibold text-[#C59B43] mb-2">
                {COMPANY_NAME} · Banashankari 1st Stage
              </p>
              <h2
                className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#FBF8F3]"
                style={{ textWrap: 'balance' }}
              >
                Speak With Our Production Desk.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={quickWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-xl bg-[#0B5D38] border border-[#25D366]/50 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2.5 hover:bg-[#094A2C] transition-colors whitespace-nowrap"
              >
                <WhatsAppLogo className="w-5 h-5 shrink-0" />
                <span>WhatsApp Us</span>
              </a>

              <a
                href={BUSINESS_TEL_HREF}
                className="px-5 py-3 rounded-xl bg-[#C59B43] text-[#1B1410] text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:bg-[#FBF8F3] transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                <span>Call {BUSINESS_PHONE_LOCAL}</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Contact Details & Google Map */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="rounded-3xl bg-[#281E18] border border-[#FBF8F3]/12 p-6 sm:p-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs text-[#FBF8F3]/60">WhatsApp &amp; Phone</p>
                    <a
                      href={BUSINESS_TEL_HREF}
                      className="font-mono-tabular text-base font-medium text-[#FBF8F3] hover:text-[#C59B43] transition-colors mt-1 inline-block"
                    >
                      {BUSINESS_PHONE_DISPLAY} ({BUSINESS_PHONE_LOCAL})
                    </a>
                  </div>
                  <div>
                    <p className="text-xs text-[#FBF8F3]/60">Hours &amp; Google Rating</p>
                    <p className="text-sm font-medium text-[#C59B43] mt-1 inline-flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{BUSINESS_HOURS}</span>
                      <span aria-hidden="true">·</span>
                      <Star className="w-3.5 h-3.5 fill-[#C59B43] text-[#C59B43]" />
                      <span>
                        {BUSINESS_RATING} ({BUSINESS_REVIEWS_COUNT})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#FBF8F3]/12">
                  <p className="text-xs text-[#FBF8F3]/60 mb-1">Studio Location</p>
                  <p className="text-sm text-[#FBF8F3]/90 leading-relaxed flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#C59B43] shrink-0 mt-0.5" />
                    <span>{BUSINESS_ADDRESS}</span>
                  </p>
                </div>

                <div className="pt-4 border-t border-[#FBF8F3]/12 flex flex-wrap items-center justify-between gap-4">
                  <a
                    href={BUSINESS_INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#C59B43] hover:text-[#FBF8F3] transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>Instagram · @royalcelebration.bengaluru</span>
                  </a>
                  <button
                    type="button"
                    onClick={onBookEvent}
                    className="text-xs font-semibold text-[#FBF8F3] underline underline-offset-4 decoration-[#C59B43] hover:text-[#C59B43] cursor-pointer"
                  >
                    Open Live Booking Calendar
                  </button>
                </div>
              </div>

              {/* Interactive Google Map */}
              <div className="rounded-3xl overflow-hidden border border-[#FBF8F3]/12 bg-[#281E18] flex-1 min-h-[290px]">
                {MAPS_API_KEY ? (
                  <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN" libraries={['marker']}>
                    <GoogleMap
                      defaultCenter={BUSINESS_COORDS}
                      defaultZoom={15}
                      mapId="DEMO_MAP_ID"
                      gestureHandling="cooperative"
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      style={{ width: '100%', height: '310px' }}
                    >
                      <StudioLocationMarker />
                    </GoogleMap>
                  </APIProvider>
                ) : (
                  <div className="h-[310px] flex flex-col items-center justify-center p-6 text-center">
                    <MapPin className="w-7 h-7 text-[#C59B43] mb-2" />
                    <p className="font-display text-xl text-[#FBF8F3]">{COMPANY_NAME}</p>
                    <p className="text-xs text-[#FBF8F3]/75 mt-1 max-w-xs">{BUSINESS_ADDRESS}</p>
                    <a
                      href={`https://maps.google.com/?q=${BUSINESS_COORDS.lat},${BUSINESS_COORDS.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 px-4 py-2 rounded-xl border border-[#C59B43]/50 text-xs text-[#C59B43] hover:bg-[#C59B43] hover:text-[#1B1410] transition-colors"
                    >
                      Open Directions in Google Maps
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-6 rounded-3xl bg-[#281E18] border border-[#FBF8F3]/12 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#FBF8F3] mb-2">
                  Send a Consultation Note
                </h3>
                <p className="text-xs sm:text-sm text-[#FBF8F3]/75 mb-6">
                  Share your tentative date, venue, or questions. Our Banashankari desk operates 24 hours.
                </p>

                {statusMsg && (
                  <div
                    className={`mb-5 rounded-xl px-4 py-3 text-xs sm:text-sm border ${
                      statusMsg.type === 'success'
                        ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-100'
                        : 'bg-red-950/70 border-red-500/40 text-red-100'
                    }`}
                  >
                    {statusMsg.text}
                  </div>
                )}

                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ct-name" className="block text-xs text-[#FBF8F3]/80 mb-1.5">
                        Your Name *
                      </label>
                      <input
                        id="ct-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full rounded-xl bg-[#140F0C] border border-[#FBF8F3]/15 px-3.5 py-2.5 text-sm text-[#FBF8F3] focus:outline-none focus:border-[#C59B43]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ct-phone" className="block text-xs text-[#FBF8F3]/80 mb-1.5">
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="ct-phone"
                        type="tel"
                        required
                        minLength={7}
                        maxLength={24}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full rounded-xl bg-[#140F0C] border border-[#FBF8F3]/15 px-3.5 py-2.5 text-sm text-[#FBF8F3] focus:outline-none focus:border-[#C59B43]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ct-email" className="block text-xs text-[#FBF8F3]/80 mb-1.5">
                        Email (Optional)
                      </label>
                      <input
                        id="ct-email"
                        type="email"
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl bg-[#140F0C] border border-[#FBF8F3]/15 px-3.5 py-2.5 text-sm text-[#FBF8F3] focus:outline-none focus:border-[#C59B43]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ct-date" className="block text-xs text-[#FBF8F3]/80 mb-1.5">
                        Tentative Event Date
                      </label>
                      <input
                        id="ct-date"
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full rounded-xl bg-[#140F0C] border border-[#FBF8F3]/15 px-3.5 py-2.5 text-sm font-mono-tabular text-[#FBF8F3] focus:outline-none focus:border-[#C59B43]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ct-msg" className="block text-xs text-[#FBF8F3]/80 mb-1.5">
                      Message *
                    </label>
                    <textarea
                      id="ct-msg"
                      rows={4}
                      required
                      minLength={5}
                      maxLength={1500}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your event venue, guest count, and requirements..."
                      className="w-full rounded-xl bg-[#140F0C] border border-[#FBF8F3]/15 px-3.5 py-2.5 text-sm text-[#FBF8F3] focus:outline-none focus:border-[#C59B43]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#C59B43] text-[#1B1410] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#FBF8F3] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Sending...' : 'Send Consultation Message'}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#140F0C] text-[#FBF8F3] border-t border-[#FBF8F3]/10 px-4 sm:px-6 lg:px-10 pt-14 pb-10">
        <div className="max-w-[1280px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#FBF8F3]/10">
            <div className="md:col-span-4 space-y-3">
              <p className="font-display text-3xl font-medium tracking-tight">{COMPANY_NAME}</p>
              <p className="text-xs text-[#C59B43]">
                Led by {FOUNDER_NAME} · {BUSINESS_HOURS}
              </p>
              <p className="text-xs text-[#FBF8F3]/70 leading-relaxed max-w-xs">
                Wedding stages, corporate conferences, anniversary &amp; baby shower planning, tent houses, chilled
                florals, and full event direction in Banashankari, Bengaluru.
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <p className="text-xs font-semibold text-[#C59B43]">Navigation</p>
              <ul className="space-y-2 text-xs text-[#FBF8F3]/75">
                <li><a href="#top" className="hover:text-[#FBF8F3]">Overview</a></li>
                <li><a href="#services" className="hover:text-[#FBF8F3]">Services</a></li>
                <li><a href="#projects" className="hover:text-[#FBF8F3]">Our Works</a></li>
                <li><a href="#quotation" className="hover:text-[#FBF8F3]">Quotation</a></li>
                <li><a href="#calendar" className="hover:text-[#FBF8F3]">Live Calendar</a></li>
                <li><a href="#reviews" className="hover:text-[#FBF8F3]">Reviews</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="text-xs font-semibold text-[#C59B43]">Services</p>
              <ul className="space-y-1.5 text-xs text-[#FBF8F3]/75">
                {services.slice(0, 6).map((svc) => (
                  <li key={svc.serviceId}>
                    <a href="#services" className="hover:text-[#FBF8F3]">
                      {svc.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs text-[#FBF8F3]/75">
              <p className="text-xs font-semibold text-[#C59B43]">Direct Contact</p>
              <p>{BUSINESS_ADDRESS}</p>
              <p>
                WhatsApp:{' '}
                <a href={quickWhatsApp} target="_blank" rel="noopener noreferrer" className="text-[#FBF8F3] hover:text-[#C59B43]">
                  {BUSINESS_PHONE_DISPLAY}
                </a>
              </p>
              <p>
                Phone:{' '}
                <a href={BUSINESS_TEL_HREF} className="text-[#FBF8F3] hover:text-[#C59B43]">
                  {BUSINESS_PHONE_LOCAL}
                </a>
              </p>
              <p>
                <a
                  href={BUSINESS_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#C59B43] hover:text-[#FBF8F3]"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>Instagram</span>
                </a>
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FBF8F3]/50">
            <p>© {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.</p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[11px] text-[#FBF8F3]/55 hover:text-[#C59B43] transition-colors tracking-wider cursor-pointer"
            >
              ADMIN LOGIN
            </button>
          </div>
        </div>
      </footer>
    </>
  );
};
