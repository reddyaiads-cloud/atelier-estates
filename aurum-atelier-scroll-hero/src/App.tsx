import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from './lib/firebase';
import {
  DEFAULT_BEFORE_AFTER,
  DEFAULT_BILL_COMPARISON,
  DEFAULT_PRICING,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
} from './data/defaults';
import { getLocalTodayStr } from './lib/calendar30';
import type {
  BeforeAfterContent,
  BillComparisonContent,
  CalendarSlot,
  CalendarStatus,
  PricingItem,
  ProjectItem,
  QuotationSelection,
  ServiceItem,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiquidNavbar } from './components/LiquidNavbar';
import { HeroSection } from './components/HeroSection';
import { ProjectsCarousel } from './components/ProjectsCarousel';
import { PricingAndQuotation } from './components/PricingAndQuotation';
import { BookingCalendarSection } from './components/BookingCalendarSection';
import { BillComparisonSection } from './components/BillComparisonSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ServicesSection } from './components/ServicesSection';
import { BookingPage } from './components/BookingPage';
import { DetailViewPage, type DetailPageTarget } from './components/DetailViewPage';
import { ContactAndFooter } from './components/ContactAndFooter';
import { FloatingContactBar } from './components/FloatingContactBar';
import { AdminPortal } from './components/AdminPortal';
import { ScrollFrameHero } from './components/ScrollFrameHero';

function getSlotTimestampMs(slot?: CalendarSlot): number {
  if (!slot || !slot.updatedAt) return 0;
  if (typeof slot.updatedAt === 'number') return slot.updatedAt;
  if (typeof (slot.updatedAt as { toMillis?: () => number }).toMillis === 'function') {
    return (slot.updatedAt as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname === '/admin' : false
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [pricingItems, setPricingItems] = useState<PricingItem[]>(DEFAULT_PRICING);
  const [beforeAfter, setBeforeAfter] = useState<BeforeAfterContent>(DEFAULT_BEFORE_AFTER);
  const [billComparison, setBillComparison] =
    useState<BillComparisonContent>(DEFAULT_BILL_COMPARISON);

  const [firestoreCalendarSlots, setFirestoreCalendarSlots] = useState<Record<string, CalendarSlot>>({});
  const [serverCalendarSlots, setServerCalendarSlots] = useState<Record<string, CalendarSlot>>({});
  const [calendarLoading, setCalendarLoading] = useState(true);

  const [quotationSelections, setQuotationSelections] = useState<Record<string, QuotationSelection>>({
    'tent-german-hanger': { itemId: 'tent-german-hanger', quantity: 1, hours: 8, mode: 'unit' },
    'stage-reception-backdrop': {
      itemId: 'stage-reception-backdrop',
      quantity: 1,
      hours: 8,
      mode: 'unit',
    },
    'light-fairy-canopy': { itemId: 'light-fairy-canopy', quantity: 2, hours: 6, mode: 'hourly' },
  });
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [pendingServiceName, setPendingServiceName] = useState<string | undefined>(undefined);

  // Full-Page Navigation States (Detail Page for Project/Service/Product + Booking Page for Date Tap)
  const [detailTarget, setDetailTarget] = useState<DetailPageTarget | null>(null);
  const [bookingPageOpen, setBookingPageOpen] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname === '/book' : false
  );
  const [bookingDate, setBookingDate] = useState(() => getLocalTodayStr());

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      setIsAdminRoute(path === '/admin');
      setBookingPageOpen(path === '/book');
      if (path === '/') {
        setDetailTarget(null);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshServerCalendar = useCallback(async () => {
    try {
      const resp = await fetch('/api/calendar');
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        slots?: Record<string, { date: string; status: CalendarStatus; updatedAtMs: number }>;
      };
      if (data.slots && typeof data.slots === 'object') {
        const mapped: Record<string, CalendarSlot> = {};
        for (const [dateKey, item] of Object.entries(data.slots)) {
          mapped[dateKey] = {
            date: item.date,
            status: item.status,
            bookingId: '',
            updatedAt: item.updatedAtMs,
          };
        }
        setServerCalendarSlots(mapped);
      }
    } catch {
      // Non-fatal; Firestore listener remains active
    }
  }, []);

  useEffect(() => {
    void refreshServerCalendar();
  }, [refreshServerCalendar]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, () => {
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const calQuery = query(collection(db, 'calendar'), limit(400));
    const unsubscribe = onSnapshot(
      calQuery,
      (snap) => {
        const nextMap: Record<string, CalendarSlot> = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data() as CalendarSlot;
          if (data && data.date) {
            nextMap[data.date] = data;
          }
        });
        setFirestoreCalendarSlots(nextMap);
        setCalendarLoading(false);
      },
      (err) => {
        setCalendarLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'calendar');
      }
    );
    return unsubscribe;
  }, [authReady]);

  const calendarSlots = useMemo(() => {
    const merged: Record<string, CalendarSlot> = { ...firestoreCalendarSlots };
    for (const [dateKey, srvSlot] of Object.entries(serverCalendarSlots)) {
      const fsSlot = firestoreCalendarSlots[dateKey];
      if (!fsSlot || getSlotTimestampMs(srvSlot) >= getSlotTimestampMs(fsSlot)) {
        merged[dateKey] = {
          ...srvSlot,
          bookingId: fsSlot?.bookingId || srvSlot.bookingId || '',
        };
      }
    }
    return merged;
  }, [firestoreCalendarSlots, serverCalendarSlots]);

  useEffect(() => {
    if (!authReady) return;

    const svcQuery = query(collection(db, 'services'), where('active', '==', true), limit(40));
    const unsubSvc = onSnapshot(
      svcQuery,
      (snap) => {
        if (!snap.empty) {
          const items: ServiceItem[] = [];
          snap.forEach((d) => items.push(d.data() as ServiceItem));
          items.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
          setServices(items);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'services')
    );

    const projQuery = query(collection(db, 'projects'), where('visibility', '==', true), limit(40));
    const unsubProj = onSnapshot(
      projQuery,
      (snap) => {
        if (!snap.empty) {
          const items: ProjectItem[] = [];
          snap.forEach((d) => items.push(d.data() as ProjectItem));
          items.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
          setProjects(items);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'projects')
    );

    const priceQuery = query(collection(db, 'pricing'), where('active', '==', true), limit(80));
    const unsubPrice = onSnapshot(
      priceQuery,
      (snap) => {
        if (!snap.empty) {
          const items: PricingItem[] = [];
          snap.forEach((d) => items.push(d.data() as PricingItem));
          items.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
          setPricingItems(items);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'pricing')
    );

    const unsubBa = onSnapshot(
      doc(db, 'siteContent', 'beforeAfter'),
      (snap) => {
        if (snap.exists()) {
          setBeforeAfter(snap.data() as BeforeAfterContent);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'siteContent/beforeAfter')
    );

    const unsubBill = onSnapshot(
      doc(db, 'siteContent', 'billComparison'),
      (snap) => {
        if (snap.exists()) {
          setBillComparison(snap.data() as BillComparisonContent);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'siteContent/billComparison')
    );

    return () => {
      unsubSvc();
      unsubProj();
      unsubPrice();
      unsubBa();
      unsubBill();
    };
  }, [authReady]);

  const navigateAdmin = (open: boolean) => {
    const nextPath = open ? '/admin' : '/';
    window.history.pushState({}, '', nextPath);
    setIsAdminRoute(open);
    setBookingPageOpen(false);
    setDetailTarget(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleService = (name: string) => {
    setSelectedServices((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleToggleQuotationItem = (item: PricingItem) => {
    setQuotationSelections((prev) => {
      if (prev[item.itemId]) {
        const next = { ...prev };
        delete next[item.itemId];
        return next;
      }
      return {
        ...prev,
        [item.itemId]: {
          itemId: item.itemId,
          quantity: 1,
          hours: 6,
          mode: item.billingType === 'hourly' ? 'hourly' : 'unit',
        },
      };
    });
  };

  const handleUpdateQuotationItem = (itemId: string, patch: Partial<QuotationSelection>) => {
    setQuotationSelections((prev) => {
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

  const handleStartBookingViaCalendar = (serviceOrCategory?: string) => {
    if (serviceOrCategory) {
      setPendingServiceName(serviceOrCategory);
      setSelectedServices((prev) =>
        prev.includes(serviceOrCategory) ? prev : [...prev, serviceOrCategory]
      );
    }
    setDetailTarget(null);
    setBookingPageOpen(false);
    window.history.pushState({}, '', '/');
    setTimeout(() => {
      scrollToSection('calendar');
    }, 60);
  };

  const handleOpenDetailPage = (target: DetailPageTarget) => {
    const slug =
      target.type === 'project'
        ? `/project/${target.item.projectId}`
        : target.type === 'service'
          ? `/service/${target.item.serviceId}`
          : `/product/${target.item.itemId}`;
    window.history.pushState({}, '', slug);
    setDetailTarget(target);
    setBookingPageOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromDetail = () => {
    const sectionToScroll =
      detailTarget?.type === 'project'
        ? 'projects'
        : detailTarget?.type === 'product'
          ? 'quotation'
          : 'services';
    window.history.pushState({}, '', '/');
    setDetailTarget(null);
    setTimeout(() => {
      scrollToSection(sectionToScroll);
    }, 60);
  };

  // Tapping ANY date on the 30-day calendar immediately opens the new dedicated Booking Page
  const handleOpenDatePage = (dateStr: string, _status: CalendarStatus) => {
    setBookingDate(dateStr);
    window.history.pushState({}, '', '/book');
    setDetailTarget(null);
    setBookingPageOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromBookingPage = () => {
    window.history.pushState({}, '', '/');
    setBookingPageOpen(false);
    setTimeout(() => {
      scrollToSection('calendar');
    }, 60);
  };

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1B1410]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {isAdminRoute ? (
        <AdminPortal
          calendarSlots={calendarSlots}
          onCalendarUpdated={() => {
            void refreshServerCalendar();
          }}
          onExit={() => {
            void refreshServerCalendar();
            navigateAdmin(false);
          }}
        />
      ) : bookingPageOpen ? (
        <BookingPage
          initialDate={bookingDate}
          services={services}
          pricingItems={pricingItems}
          selectedServices={selectedServices}
          quotationSelections={quotationSelections}
          onToggleService={handleToggleService}
          calendarSlots={calendarSlots}
          onBookingSynced={() => {
            void refreshServerCalendar();
          }}
          onBack={handleBackFromBookingPage}
        />
      ) : detailTarget ? (
        <DetailViewPage
          target={detailTarget}
          quotationSelections={quotationSelections}
          onToggleQuotationItem={handleToggleQuotationItem}
          onUpdateQuotationItem={handleUpdateQuotationItem}
          onBookWithItem={(name) => handleStartBookingViaCalendar(name)}
          onBack={handleBackFromDetail}
        />
      ) : (
        <>
          <LiquidNavbar
            onBookClick={() => handleStartBookingViaCalendar()}
            onOpenAdmin={() => navigateAdmin(true)}
          />

          <ScrollFrameHero />

          <main>
            {/* 1. Founder & Studio Introduction */}
            <HeroSection
              onExploreWork={() => scrollToSection('projects')}
              onBookEvent={() => handleStartBookingViaCalendar()}
            />

            {/* 2. Already Made Projects (2x2 Grid -> Tap opens Detail Page) */}
            <ProjectsCarousel
              projects={projects}
              onOpenProject={(proj) => handleOpenDetailPage({ type: 'project', item: proj })}
            />

            {/* 3. Our Products & Estimator (2x2 Grid -> Tap opens Detail Page) */}
            <PricingAndQuotation
              pricingItems={pricingItems}
              selections={quotationSelections}
              onSelectionsChange={setQuotationSelections}
              onOpenProduct={(item) => handleOpenDetailPage({ type: 'product', item })}
              onProceedToCalendar={() => handleStartBookingViaCalendar()}
            />

            {/* 4. 30-Day Live Booking Calendar (Tap ANY date -> opens Booking Page) */}
            <BookingCalendarSection
              calendarSlots={calendarSlots}
              calendarLoading={calendarLoading}
              selectedDate={bookingDate}
              pendingServiceName={pendingServiceName}
              onClearPendingService={() => setPendingServiceName(undefined)}
              onOpenDatePage={handleOpenDatePage}
            />

            {/* 5. Rate Comparison Image Only (Half Our Estimation / Half Their Estimation) */}
            <BillComparisonSection content={billComparison} />

            {/* 6. Client Reviews (2x2 Grid) */}
            <ReviewsSection />

            {/* 7. Services (2x2 Sets -> Tap opens Detail Page) */}
            <ServicesSection
              services={services}
              onOpenService={(svc) => handleOpenDetailPage({ type: 'service', item: svc })}
            />

            {/* 8. Contact & Studio Location */}
            <ContactAndFooter
              services={services}
              onOpenAdmin={() => navigateAdmin(true)}
              onBookEvent={() => handleStartBookingViaCalendar()}
            />
          </main>

          <FloatingContactBar />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
