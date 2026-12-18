import type {
  BeforeAfterContent,
  BillComparisonContent,
  PricingItem,
  ProjectItem,
  ServiceItem,
} from '../types';

const siteAsset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export const HERO_FOUNDER_IMAGE = siteAsset('/src/assets/images/hero_founder_luxury_event_1797519648716.jpg');
export const MANDAP_IMAGE = siteAsset('/src/assets/images/service_wedding_mandap_1797519650647.jpg');
export const ROYAL_STAGE_DRAPE_IMAGE =
  siteAsset('/src/assets/images/royal_stage_drape_decor_1797521442661.jpg');
export const RECEPTION_LIGHTING_IMAGE =
  siteAsset('/src/assets/images/service_lighting_reception_1797519650880.jpg');
export const ROYAL_COURTYARD_IMAGE =
  siteAsset('/src/assets/images/project_royal_courtyard_1797519652855.jpg');
export const BEFORE_VENUE_IMAGE = siteAsset('/src/assets/images/before_empty_venue_1797519651506.jpg');
export const AFTER_VENUE_IMAGE = siteAsset('/src/assets/images/after_transformed_venue_1797519652749.jpg');
export const OUR_PEN_QUOTATION_IMAGE =
  siteAsset('/src/assets/images/our_pen_paper_quotation_1797521441435.jpg');
export const OTHER_VENDOR_PEN_IMAGE =
  siteAsset('/src/assets/images/other_vendor_pen_bill_1797521442188.jpg');
export const FLOWER_DECOR_IMAGE =
  siteAsset('/src/assets/images/service_flower_decor_1797524738488.jpg');
export const HALDI_MEHENDI_IMAGE =
  siteAsset('/src/assets/images/service_haldi_mehendi_1797524741223.jpg');
export const BIRTHDAY_SHOWER_IMAGE =
  siteAsset('/src/assets/images/service_birthday_shower_1797524739884.jpg');
export const SOUND_SYSTEMS_IMAGE =
  siteAsset('/src/assets/images/service_sound_systems_1797524742922.jpg');
export const CORPORATE_EVENT_IMAGE =
  siteAsset('/src/assets/images/service_corporate_event_1797524741326.jpg');
export const RECEPTION_GALA_IMAGE =
  siteAsset('/src/assets/images/service_reception_gala_1797524739469.jpg');

export interface ClientReviewItem {
  reviewId: string;
  reviewerName: string;
  eventDate: string;
  eventType: string;
  rating: number;
  comment: string;
}

export const DEFAULT_REVIEWS: ClientReviewItem[] = [
  {
    reviewId: 'rev-1',
    reviewerName: 'Karthik Deshmukh',
    eventDate: 'November 2026',
    eventType: 'Wedding Stage & Reception · Banashankari',
    rating: 5,
    comment:
      'Royal Celebration Bengaluru transformed our reception hall with ivory silk draping, fresh floral garlands, and warm chandeliers. Every item in their handwritten quotation matched the final setup without any surprise charges.',
  },
  {
    reviewId: 'rev-2',
    reviewerName: 'Meenakshi & Arjun Rao',
    eventDate: 'October 2026',
    eventType: 'Anniversary & Engagement · Jayanagar',
    rating: 5,
    comment:
      'Responded late at night since they operate 24 hours, walked us through the live booking calendar, and delivered our anniversary stage and floral lighting right on schedule.',
  },
  {
    reviewId: 'rev-3',
    reviewerName: 'Siddharth Kulkarni',
    eventDate: 'September 2026',
    eventType: 'Corporate Conference & Gala · Bengaluru',
    rating: 5,
    comment:
      'Clean stage backdrop, balanced acoustics across 350 delegates, and punctual overnight load-in. Far more organized and transparent than bundled contractors we used earlier.',
  },
  {
    reviewId: 'rev-4',
    reviewerName: 'Priya & Naveen Gowda',
    eventDate: 'August 2026',
    eventType: 'Baby Shower Celebration · Hanumanthnagar',
    rating: 5,
    comment:
      'Booked their floral arch, warm lighting, and brass seating setup for our baby shower. Fresh flowers stayed vibrant all evening and the direct WhatsApp coordination was effortless.',
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    serviceId: 'wedding-decorations',
    name: 'Wedding Decorations',
    shortTag: 'Full Venue Scenography',
    startingPrice: 'From ₹1,50,000',
    description:
      'Complete architectural styling for palace courtyards, heritage convention halls, and private residences with tailored ivory silk draping and botanical installations.',
    details:
      'Our flagship wedding decoration service oversees every spatial transition from ceremonial welcome arches and phera walkways to dining lounges and hospitality suites.',
    deliverables: [
      'Custom entrance archway & aisle framing',
      'Hand-draped silk canopies & ceiling installations',
      'Coordinated table scaping & linen curation',
      'Dedicated on-site design director throughout setup',
    ],
    image: MANDAP_IMAGE,
    active: true,
    sortOrder: 1,
  },
  {
    serviceId: 'wedding-stage-decorations',
    name: 'Wedding Stage Decorations',
    shortTag: 'Mandap & Focal Architecture',
    startingPrice: 'From ₹54,000',
    description:
      'Carved royal seating, pleated cream & gold silk drapes, fresh floral crown garlands, and multi-tiered reception stages crafted in-house.',
    details:
      'Designed as the focal anchor of your ceremony, our wedding stages combine traditional proportions, royal loveseats, chandeliers, and warm lighting with certified structural safety.',
    deliverables: [
      'Bespoke mandap or royal stage architecture',
      'Pleated cream & gold silk draping with floral valance',
      'Suspended crystal chandeliers & brass diya stands',
      'Carved couple loveseat & carpeted elevated dais',
    ],
    image: ROYAL_STAGE_DRAPE_IMAGE,
    active: true,
    sortOrder: 2,
  },
  {
    serviceId: 'reception-decorations',
    name: 'Reception Decorations',
    shortTag: 'Evening Gala Styling',
    startingPrice: 'From ₹65,000',
    description:
      'Candlelit banquet tables, suspended floral clouds, lounge clusters, and mirror-finish dance floors crafted for memorable evening receptions.',
    details:
      'We transform evening reception halls into warmly illuminated dining rooms with signature stage backdrops, lounge islands, and balanced camera-ready lighting.',
    deliverables: [
      'Signature reception backdrop & lounge islands',
      'Crystal & brass centerpiece table styling',
      'Custom welcome photo gallery wall',
      'Timber or reflective dance floor staging',
    ],
    image: RECEPTION_GALA_IMAGE,
    active: true,
    sortOrder: 3,
  },
  {
    serviceId: 'engagement-ceremonies',
    name: 'Engagement & Anniversary',
    shortTag: 'Ring Ceremonies & Milestones',
    startingPrice: 'From ₹38,000',
    description:
      'Refined floral ring-ceremony arches, anniversary party planning, pastel botanical runners, and intimate cocktail seating.',
    details:
      'Tailored for engagement evenings and milestone wedding anniversaries, balancing crisp floral geometry, warm amber lighting, and comfortable family seating.',
    deliverables: [
      'Floral ring-ceremony or anniversary stage arch',
      'Curated cocktail tables & tufted seating',
      'Soft ambient fairy lights & pin-spot accents',
      'Personalized welcome easel & floral monogram',
    ],
    image: AFTER_VENUE_IMAGE,
    active: true,
    sortOrder: 4,
  },
  {
    serviceId: 'birthday-parties',
    name: 'Birthday & Baby Shower',
    shortTag: 'Family Milestones & Baby Showers',
    startingPrice: 'From ₹25,000',
    description:
      'Thoughtful baby shower cradles & floral backdrops, milestone birthday dinner styling, and customized family celebration setups.',
    details:
      'Whether hosting a traditional Seemantha / baby shower in Hanumanthnagar or a 250-guest milestone birthday gala, we build bespoke floral backdrops and comfortable guest seating.',
    deliverables: [
      'Bespoke baby shower cradle or birthday backdrop',
      'Long-table dining or modular lounge zones',
      'Warm ambient lighting & custom acoustic setup',
      'Dedicated hospitality coordination',
    ],
    image: BIRTHDAY_SHOWER_IMAGE,
    active: true,
    sortOrder: 5,
  },
  {
    serviceId: 'tent-house-services',
    name: 'Tent House Services',
    shortTag: 'Weatherproof Marquees',
    startingPrice: 'From ₹95,000',
    description:
      'German hanger clear-span marquees, ivory pleated pagoda tents, waterproof raised flooring, and climate-ready outdoor enclosures.',
    details:
      'Our in-house tent house division builds seamless temporary pavilions on open lawns and temple grounds, complete with concealed trusses, rain guttering, and pleated ceilings.',
    deliverables: [
      'Heavy-duty aluminum German hanger structures',
      'Pleated ivory ceiling & sidewall draping',
      'Elevated wooden sub-flooring with plush carpeting',
      'VIP dining pavilions & covered service corridors',
    ],
    image: ROYAL_COURTYARD_IMAGE,
    active: true,
    sortOrder: 6,
  },
  {
    serviceId: 'flower-decorations',
    name: 'Flower Decorations',
    shortTag: 'Botanical Artistry',
    startingPrice: 'From ₹24,000',
    description:
      'Fresh-cut hydrangeas, garden roses, orchids, and traditional jasmine & marigold blooms styled on-site on the morning of your celebration.',
    details:
      'Sourced fresh from Bengaluru and Pune growers, our florals arrive chilled and are arranged by master florists across arches, chandeliers, and stage valances.',
    deliverables: [
      'Chilled farm-direct roses, orchids & hydrangeas',
      'Suspended floral chandeliers & pillar garlands',
      'Fragrant mogra, jasmine & marigold garlands',
      'Fresh table centerpieces & petal aisle styling',
    ],
    image: FLOWER_DECOR_IMAGE,
    active: true,
    sortOrder: 7,
  },
  {
    serviceId: 'lighting-arrangements',
    name: 'Lighting Arrangements',
    shortTag: 'Architectural Illumination',
    startingPrice: 'From ₹16,500',
    description:
      'Warm 2700K architectural uplighting, fairy-light canopies, crystal chandeliers, and precision pin-spotting for rich evening photography.',
    details:
      'Lighting defines the warmth of every event. Our technicians program amber dimming scenes, highlight architectural walls, and eliminate harsh shadows.',
    deliverables: [
      'Warm white & amber LED architectural uplights',
      'Overhead canopy string lights & Edison bulbs',
      'Crystal & brass chandelier rigging',
      'DMX scene control & dedicated technician',
    ],
    image: RECEPTION_LIGHTING_IMAGE,
    active: true,
    sortOrder: 8,
  },
  {
    serviceId: 'sound-systems',
    name: 'Sound Systems',
    shortTag: 'Concert-Grade Acoustics',
    startingPrice: 'From ₹12,500',
    description:
      'Clean line-array speakers, wireless microphones, DJ consoles, and acoustic balancing for live ensembles, weddings, and conferences.',
    details:
      'Engineered for clear vows, live classical ensembles, and energetic reception nights without bulky clutter around stage sightlines.',
    deliverables: [
      'Line-array PA speakers & concealed subwoofers',
      'Digital mixing console & wireless microphones',
      'Live band monitoring & DJ deck interface',
      'Full-event acoustic sound engineer on site',
    ],
    image: SOUND_SYSTEMS_IMAGE,
    active: true,
    sortOrder: 9,
  },
  {
    serviceId: 'corporate-events',
    name: 'Corporate & Conference',
    shortTag: 'Conferences, Launches & Galas',
    startingPrice: 'From ₹85,000',
    description:
      'Executive keynote stages, conference acoustics, brand-aligned gala dinners, and VIP hospitality lounges delivered across Bengaluru.',
    details:
      'Trusted by leadership teams and organizations for conferences, product unveilings, and annual awards nights with reliable AV redundancy and punctual setup.',
    deliverables: [
      'Clean geometric conference stage & registration desk',
      'Balanced hall acoustics & dual-mic redundancy',
      'VIP dining & networking lounge furniture',
      'Scheduled overnight load-in & teardown',
    ],
    image: CORPORATE_EVENT_IMAGE,
    active: true,
    sortOrder: 10,
  },
  {
    serviceId: 'custom-event-management',
    name: 'Custom Event Management',
    shortTag: '24-Hour Turnkey Direction',
    startingPrice: 'From ₹45,000',
    description:
      'End-to-end multi-day celebration direction covering vendor coordination, venue floorplans, and round-the-clock on-site management.',
    details:
      'From first consultation at our Banashankari studio to final guest departure, our producers orchestrate every timeline and vendor detail personally.',
    deliverables: [
      'Dedicated lead producer & master event timeline',
      'Floorplan engineering & technical briefs',
      'Guest arrival flow & hospitality coordination',
      '24-hour direct escalation & on-site team',
    ],
    image: HERO_FOUNDER_IMAGE,
    active: true,
    sortOrder: 11,
  },
  {
    serviceId: 'haldi-mehendi-decor',
    name: 'Haldi & Mehendi Decor',
    shortTag: 'Pre-Wedding Traditions',
    startingPrice: 'From ₹22,000',
    description:
      'Sunlit marigold curtains, brass urli backdrops, bolster gaddas, and vibrant floral umbrellas tailored for daytime Haldi & Mehendi functions.',
    details:
      'Crafted for terrace courtyards and home lawns across Bengaluru, blending fresh yellow marigold drapes, brass vessels, and comfortable floor seating.',
    deliverables: [
      'Fresh marigold & jasmine curtain backdrop',
      'Brass urlis, lotus accents & ceremonial seating',
      'Printed fabric umbrellas & gadda bolsters',
      'Daytime acoustic music & canopy shade',
    ],
    image: HALDI_MEHENDI_IMAGE,
    active: true,
    sortOrder: 12,
  },
];

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    projectId: 'royal-stage-banashankari',
    title: 'Royal Ivory Drape Stage',
    category: 'Wedding Stage & Reception',
    date: 'December 2025',
    location: 'Banashankari Convention Hall, Bengaluru',
    description:
      'A classic Bengaluru reception stage combining pleated ivory and champagne gold silk drapery, triple crystal chandeliers, a floral-crowned valance, and an antique carved velvet loveseat.',
    workPerformed:
      'Designed and fabricated the full 36-foot draped stage arch, hung three dimmable crystal chandeliers, installed floral tie-backs, and laid traditional carpeted risers.',
    materialsUsed:
      'Champagne gold & cream pleated raw silk, carved teakwood gold-leaf couple loveseat, brass oil lamps, and hand-woven ceremonial carpets.',
    decorationsUsed:
      'Triple crystal chandeliers, floral-crowned overhead beam, pleated step-skirted dais, and warm brass floor lamps.',
    flowersUsed:
      'Red and peach roses, white hydrangeas, marigolds, jasmine strings, and tropical foliage.',
    tentArrangements:
      'Concealed heavy-duty steel stage trussing behind full-height silk backdrops with fire-safe rigging.',
    lightingArrangements:
      'Warm amber stage uplights, pin-spots on the floral valance, and chandelier warm-dimming circuits.',
    images: [ROYAL_STAGE_DRAPE_IMAGE, MANDAP_IMAGE, RECEPTION_LIGHTING_IMAGE],
    expenditure: '₹5,40,000',
    showExpenditure: true,
    visibility: true,
    sortOrder: 1,
  },
  {
    projectId: 'royal-courtyard-reception',
    title: 'Ivory Silk Courtyard Gala',
    category: 'Wedding & Reception',
    date: 'November 2025',
    location: 'Bengaluru Palace Grounds',
    description:
      'A 650-guest evening wedding reception enclosed inside a custom 140-foot clear-span ivory silk tent house marquee, anchored by tall botanical columns.',
    workPerformed:
      'Engineered an all-weather clear-span marquee over open heritage lawns, installed elevated timber sub-flooring, and built twin 18-foot floral entry pillars.',
    materialsUsed:
      'German hanger aluminum trussing, flame-retardant ivory pleated silk, stone aisle tiles, and brushed brass frames.',
    decorationsUsed:
      '12 tiered brass crystal chandeliers, custom ivory reception bar facade, velvet lounge islands, and glass taper candles.',
    flowersUsed:
      'White hydrangeas, ivory roses, phalaenopsis orchids, and Italian ruscus foliage.',
    tentArrangements:
      '140ft x 70ft clear-span waterproof German hanger with pleated ivory roof lining and climate-ready dining bays.',
    lightingArrangements:
      '2700K warm architectural uplighting, 4,500 linear feet of micro-amber canopy lights, and DMX pin-spotting.',
    images: [ROYAL_COURTYARD_IMAGE, AFTER_VENUE_IMAGE, ROYAL_STAGE_DRAPE_IMAGE],
    expenditure: '₹14,80,000',
    showExpenditure: true,
    visibility: true,
    sortOrder: 2,
  },
  {
    projectId: 'heritage-mandap-sanctuary',
    title: 'Heritage Stone Mandap',
    category: 'Wedding Stage & Mandap',
    date: 'January 2026',
    location: 'South Bengaluru Heritage Courtyard',
    description:
      'An intimate twilight phera mandap framed by carved arches, suspended brass domes, and cascading ivory and blush rose garlands.',
    workPerformed:
      'Fabricated a bespoke arched brass mandap structure integrated cleanly into existing stone colonnades without invasive anchors.',
    materialsUsed:
      'Hand-hammered antique brass arches, teakwood ceremonial platform, Persian carpets, and ivory silk cushions.',
    decorationsUsed:
      'Suspended crystal dome chandelier, brass oil lamps, petal-lined walkway, and velvet guest seating.',
    flowersUsed:
      'Blush garden roses, white peonies, cascading white orchids, and fragrant mogra strings.',
    tentArrangements:
      'Open-air courtyard framing with discreet overhead clear-roof rain contingency rigging along perimeter arches.',
    lightingArrangements:
      'Warm amber grazing uplights, submerged brass lantern glow, and soft chandelier dimming.',
    images: [MANDAP_IMAGE, ROYAL_COURTYARD_IMAGE, AFTER_VENUE_IMAGE],
    expenditure: '₹9,40,000',
    showExpenditure: true,
    visibility: true,
    sortOrder: 3,
  },
  {
    projectId: 'twilight-canopy-soiree',
    title: 'Twilight Olive Reception',
    category: 'Reception & Anniversary',
    date: 'February 2026',
    location: 'Nandi Foothills Estate, Karnataka',
    description:
      'An open-air twilight banquet beneath a vaulted timber pavilion draped in thousands of warm canopy fairy lights with long linen dining tables.',
    workPerformed:
      'Designed bespoke banquet seating for 280 guests, rigged overhead warm canopy lighting across timber trusses, and deployed balanced acoustic audio.',
    materialsUsed:
      'Belgian oatmeal linen tablecloths, walnut chairs, crystal stemware, and matte brass charger plates.',
    decorationsUsed:
      'Low botanical table runners, pillar candle clusters, backlit bar facade, and custom welcome easel.',
    flowersUsed:
      'Ivory garden roses, white lisianthus, olive branches, and cream stock blooms.',
    tentArrangements:
      'Open timber pavilion augmented with transparent weather curtains and covered culinary staging.',
    lightingArrangements:
      'Overhead warm-white micro-LED canopy matrix, tree-canopy accent spots, and table pin-spotting.',
    images: [RECEPTION_LIGHTING_IMAGE, AFTER_VENUE_IMAGE, MANDAP_IMAGE],
    expenditure: '₹7,25,000',
    showExpenditure: true,
    visibility: true,
    sortOrder: 4,
  },
];

export const DEFAULT_PRICING: PricingItem[] = [
  {
    itemId: 'tent-german-hanger',
    category: 'Tent House',
    itemName: 'German Hanger Clear-Span Marquee (40ft × 80ft)',
    description: 'Weatherproof aluminum structure with pleated ivory silk ceiling and covered side gables.',
    image: ROYAL_COURTYARD_IMAGE,
    hourlyPrice: 12000,
    unitPrice: 95000,
    billingType: 'both',
    active: true,
    sortOrder: 1,
  },
  {
    itemId: 'tent-pagoda-pavilion',
    category: 'Tent House',
    itemName: 'Pagoda Hospitality Pavilion (20ft × 20ft)',
    description: 'High-peak canopy ideal for VIP reception lounges, buffet zones, or welcome desks.',
    image: AFTER_VENUE_IMAGE,
    hourlyPrice: 2800,
    unitPrice: 18500,
    billingType: 'both',
    active: true,
    sortOrder: 2,
  },
  {
    itemId: 'tent-carpet-flooring',
    category: 'Tent House',
    itemName: 'Raised Wooden Sub-Flooring & Plush Carpet (per 500 sq.ft)',
    description: 'Leveled moisture-barrier wooden deck finished in cream or brown hospitality carpet.',
    image: ROYAL_COURTYARD_IMAGE,
    hourlyPrice: 1800,
    unitPrice: 14000,
    billingType: 'both',
    active: true,
    sortOrder: 3,
  },
  {
    itemId: 'flower-mandap-arch',
    category: 'Flowers',
    itemName: 'Fresh Orchid & Rose Ceremonial Arch Installation',
    description: 'Chilled farm-fresh hydrangeas, ivory roses, and orchids arranged densely over structural arches.',
    image: FLOWER_DECOR_IMAGE,
    hourlyPrice: 4500,
    unitPrice: 38000,
    billingType: 'unit',
    active: true,
    sortOrder: 4,
  },
  {
    itemId: 'flower-chandelier-ring',
    category: 'Flowers',
    itemName: 'Suspended Floral Chandelier Ring (6ft Diameter)',
    description: 'Hanging botanical crown with cascading fresh blooms and integrated warm candle bulbs.',
    image: BIRTHDAY_SHOWER_IMAGE,
    hourlyPrice: 3000,
    unitPrice: 24000,
    billingType: 'unit',
    active: true,
    sortOrder: 5,
  },
  {
    itemId: 'flower-table-runner',
    category: 'Flowers',
    itemName: 'Long-Table Fresh Botanical Runner (per 8ft Table)',
    description: 'Low sculptural arrangement of garden roses, lisianthus, and eucalyptus with crystal votives.',
    image: RECEPTION_GALA_IMAGE,
    hourlyPrice: 900,
    unitPrice: 6500,
    billingType: 'unit',
    active: true,
    sortOrder: 6,
  },
  {
    itemId: 'stage-heritage-mandap',
    category: 'Stage Decorations',
    itemName: 'Architectural Brass & Ivory Mandap Structure',
    description: 'Custom-crafted four-pillar brass frame with elevated dais, carpeting, and backdrop drapery.',
    image: MANDAP_IMAGE,
    hourlyPrice: 9500,
    unitPrice: 78000,
    billingType: 'both',
    active: true,
    sortOrder: 7,
  },
  {
    itemId: 'stage-reception-backdrop',
    category: 'Stage Decorations',
    itemName: 'Royal Reception Stage & Pleated Gold Drape Backdrop (32ft)',
    description: 'Elevated carpeted stage with cream & gold silk drapes, floral valance, and carved couple loveseat.',
    image: ROYAL_STAGE_DRAPE_IMAGE,
    hourlyPrice: 7000,
    unitPrice: 54000,
    billingType: 'both',
    active: true,
    sortOrder: 8,
  },
  {
    itemId: 'light-fairy-canopy',
    category: 'Lighting',
    itemName: 'Warm 2700K Canopy Fairy-Light Matrix (per 1,000 sq.ft)',
    description: 'Dense warm-amber overhead micro-LED canopy with dimmer control for twilight ambiance.',
    image: RECEPTION_LIGHTING_IMAGE,
    hourlyPrice: 2200,
    unitPrice: 16500,
    billingType: 'both',
    active: true,
    sortOrder: 9,
  },
  {
    itemId: 'light-crystal-chandelier',
    category: 'Lighting',
    itemName: 'Grand Brass & Crystal Chandelier Rig (Set of 4)',
    description: 'Suspended heritage chandeliers with dedicated dimmer packs and safety rigging.',
    image: ROYAL_STAGE_DRAPE_IMAGE,
    hourlyPrice: 3200,
    unitPrice: 22000,
    billingType: 'both',
    active: true,
    sortOrder: 10,
  },
  {
    itemId: 'light-architectural-par',
    category: 'Lighting',
    itemName: 'Architectural LED Uplighting & Pin-Spot Package (24 Fixtures)',
    description: 'Warm amber wall-grazing PAR cans and narrow-beam pin-spots for floral and stage highlights.',
    image: RECEPTION_LIGHTING_IMAGE,
    hourlyPrice: 2500,
    unitPrice: 15000,
    billingType: 'both',
    active: true,
    sortOrder: 11,
  },
  {
    itemId: 'sound-line-array',
    category: 'Sound Systems',
    itemName: 'Concert Line-Array PA System & Dual Subwoofers',
    description: 'Balanced acoustic coverage for up to 500 guests with digital mixer and sound engineer.',
    image: SOUND_SYSTEMS_IMAGE,
    hourlyPrice: 3500,
    unitPrice: 26000,
    billingType: 'both',
    active: true,
    sortOrder: 12,
  },
  {
    itemId: 'sound-mic-dj-pack',
    category: 'Sound Systems',
    itemName: 'Wireless Shure Microphone Kit (4 Mics) & DJ Console Deck',
    description: 'Interference-free wireless handheld/lapel mics and Pioneer club-standard console.',
    image: SOUND_SYSTEMS_IMAGE,
    hourlyPrice: 1800,
    unitPrice: 12500,
    billingType: 'both',
    active: true,
    sortOrder: 13,
  },
  {
    itemId: 'furniture-banquet-set',
    category: 'Furniture',
    itemName: 'Linen Banquet Dining Set (Table + 10 Walnut Chairs)',
    description: '8ft rectangular or round dining table dressed in oatmeal linen with padded walnut chairs.',
    image: RECEPTION_GALA_IMAGE,
    hourlyPrice: 650,
    unitPrice: 4200,
    billingType: 'unit',
    active: true,
    sortOrder: 14,
  },
  {
    itemId: 'furniture-velvet-lounge',
    category: 'Furniture',
    itemName: 'Cream & Gold Carved Lounge Cluster (Seats 8)',
    description: 'Tufted curved sofa, brass coffee table, and twin accent armchairs for VIP cocktail zones.',
    image: HALDI_MEHENDI_IMAGE,
    hourlyPrice: 1400,
    unitPrice: 9800,
    billingType: 'unit',
    active: true,
    sortOrder: 15,
  },
  {
    itemId: 'extra-generator-backup',
    category: 'Additional Services',
    itemName: 'Silent Acoustic Diesel Generator Backup (62.5 kVA)',
    description: 'Dedicated silent power supply with fuel, cabling, and standby electrical operator.',
    image: HERO_FOUNDER_IMAGE,
    hourlyPrice: 2400,
    unitPrice: 16000,
    billingType: 'both',
    active: true,
    sortOrder: 16,
  },
  {
    itemId: 'extra-production-director',
    category: 'Additional Services',
    itemName: 'On-Site Production Crew & Event Coordinator Team (4 Staff)',
    description: 'Uniformed hospitality and technical crew managing cue sheets, vendor timing, and setup.',
    image: HERO_FOUNDER_IMAGE,
    hourlyPrice: 1600,
    unitPrice: 12000,
    billingType: 'both',
    active: true,
    sortOrder: 17,
  },
];

export const DEFAULT_BEFORE_AFTER: BeforeAfterContent = {
  docId: 'beforeAfter',
  beforeImageUrl: BEFORE_VENUE_IMAGE,
  afterImageUrl: AFTER_VENUE_IMAGE,
  beforeLabel: 'BEFORE',
  afterLabel: 'OUR WORK',
  venueCaption: 'Stone Courtyard Pavilion — Bare Truss Assembly to Candlelit Silk Banquet',
};

export const DEFAULT_BILL_COMPARISON: BillComparisonContent = {
  docId: 'billComparison',
  otherProviderImageUrl: OTHER_VENDOR_PEN_IMAGE,
  ourQuotationImageUrl: OUR_PEN_QUOTATION_IMAGE,
  otherProviderTotal: '₹6,85,000 (Sample Reference Bill)',
  ourQuotationTotal: '₹5,40,000 (Sample Transparent Quote)',
  otherProviderItems: [
    { label: 'Bundled Tent Structure (Unitemized Area)', amount: '₹2,50,000' },
    { label: 'Stage & Decking (No Material Spec)', amount: '₹1,80,000' },
    { label: 'Lighting Rig & LED Truss Package', amount: '₹1,95,000' },
    { label: 'Miscellaneous Fuel & Logistics Surcharges', amount: '₹60,000' },
  ],
  ourQuotationItems: [
    { label: 'Grand Hall Tent & Draping Architecture', amount: '₹1,50,000' },
    { label: 'Hospitality & Dining Setup (350 Guests)', amount: '₹2,97,500' },
    { label: 'Decor & Fresh Floral Mandap / Stage', amount: '₹55,000' },
    { label: 'Sound, Warm Lighting & Documentation', amount: '₹37,500' },
  ],
};
