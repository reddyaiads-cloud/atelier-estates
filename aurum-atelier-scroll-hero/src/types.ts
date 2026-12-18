export type CalendarStatus = 'available' | 'booked' | 'pending' | 'unavailable';

export interface CalendarSlot {
  date: string; // YYYY-MM-DD
  status: CalendarStatus;
  bookingId: string;
  updatedAt?: unknown;
}

export interface BookingRequest {
  bookingId: string;
  customerName: string;
  customerPhone: string;
  eventDate: string; // YYYY-MM-DD
  eventCategory: string;
  eventLocation: string;
  guests: number;
  selectedServices: string[];
  estimatedBudget: string;
  additionalRequirements: string;
  status: 'pending' | 'booked' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceItem {
  serviceId: string;
  name: string;
  shortTag?: string;
  startingPrice?: string;
  description: string;
  details?: string;
  deliverables?: string[];
  image: string;
  active: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface ProjectItem {
  projectId: string;
  title: string;
  category: string;
  date: string;
  location: string;
  description: string;
  workPerformed?: string;
  materialsUsed?: string;
  decorationsUsed?: string;
  flowersUsed?: string;
  tentArrangements?: string;
  lightingArrangements?: string;
  images: string[];
  expenditure?: string;
  showExpenditure?: boolean;
  visibility: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export type PricingCategory =
  | 'Tent House'
  | 'Flowers'
  | 'Stage Decorations'
  | 'Lighting'
  | 'Sound Systems'
  | 'Furniture'
  | 'Additional Services';

export interface PricingItem {
  itemId: string;
  category: PricingCategory;
  itemName: string;
  description?: string;
  image?: string;
  hourlyPrice: number;
  unitPrice: number;
  billingType?: 'hourly' | 'unit' | 'both';
  active: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface BeforeAfterContent {
  docId: 'beforeAfter';
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeLabel: string;
  afterLabel: string;
  venueCaption: string;
  updatedAt?: unknown;
}

export interface ComparisonLineItem {
  label: string;
  amount: string;
}

export interface BillComparisonContent {
  docId: 'billComparison';
  otherProviderImageUrl: string;
  ourQuotationImageUrl: string;
  otherProviderTotal: string;
  ourQuotationTotal: string;
  otherProviderItems: ComparisonLineItem[];
  ourQuotationItems: ComparisonLineItem[];
  updatedAt?: unknown;
}

export interface QuotationSelection {
  itemId: string;
  quantity: number;
  hours: number;
  mode: 'hourly' | 'unit';
}

export interface ContactInquiry {
  inquiryId: string;
  name: string;
  phone: string;
  email?: string;
  eventDate?: string;
  message: string;
  createdAt?: unknown;
}
