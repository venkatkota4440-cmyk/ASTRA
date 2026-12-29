import { Language } from '../types';

export interface MarketStrings {
  title: string;
  subtitle: string;
  sourceLabel: string;
  priceUnit: string;
  refresh: string;
  refreshing: string;
  searchButton: string;
  clearFilters: string;
  filters: {
    stateLabel: string;
    allStates: string;
    districtLabel: string;
    districtPlaceholder: string;
    commodityLabel: string;
    commodityPlaceholder: string;
    marketLabel: string;
    marketPlaceholder: string;
    sortLabel: string;
    sortModalDesc: string;
    sortModalAsc: string;
    sortMarketAsc: string;
    quickCommoditiesLabel: string;
  };
  summary: {
    recordsShown: string;
    lowestMin: string;
    avgModal: string;
    highestMax: string;
    updatedLabel: string;
    cachedBadge: string;
    liveBadge: string;
    staleBadge: string;
  };
  table: {
    commodity: string;
    marketLocation: string;
    varietyGrade: string;
    minPrice: string;
    modalPrice: string;
    maxPrice: string;
    arrivalDate: string;
    quintalShort: string;
  };
  pagination: {
    showing: string;
    previous: string;
    next: string;
  };
  states: {
    loading: string;
    emptyTitle: string;
    emptyBody: string;
    setupTitle: string;
    setupBody: string;
    errorGeneric: string;
    staleNotice: string;
    disclaimer: string;
  };
  quickCommodities: Array<{ value: string; label: string }>;
}

export const INDIAN_MARKET_STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Karnataka',
  'Tamil Nadu',
  'Maharashtra',
  'Kerala',
  'Madhya Pradesh',
  'Gujarat',
  'Uttar Pradesh',
  'Punjab',
  'Rajasthan',
  'West Bengal',
  'Odisha',
  'Bihar',
  'Haryana',
] as const;

export const MARKET_STRINGS: Record<Language, MarketStrings> = {
  en: {
    title: 'Live Mandi Market Prices',
    subtitle:
      'Official daily wholesale commodity arrivals and prices from AGMARKNET via data.gov.in (₹ per quintal / 100 kg).',
    sourceLabel: 'Source: data.gov.in (AGMARKNET)',
    priceUnit: '₹ / Quintal',
    refresh: 'Refresh prices',
    refreshing: 'Refreshing...',
    searchButton: 'Apply filters',
    clearFilters: 'Clear filters',
    filters: {
      stateLabel: 'State',
      allStates: 'All India',
      districtLabel: 'District',
      districtPlaceholder: 'e.g. Guntur, Warangal',
      commodityLabel: 'Commodity / Crop',
      commodityPlaceholder: 'e.g. Chilli, Paddy, Tomato',
      marketLabel: 'Mandi / Market',
      marketPlaceholder: 'e.g. Tenali',
      sortLabel: 'Sort by',
      sortModalDesc: 'Modal price: High to Low',
      sortModalAsc: 'Modal price: Low to High',
      sortMarketAsc: 'Market name: A to Z',
      quickCommoditiesLabel: 'Quick crop filters',
    },
    summary: {
      recordsShown: 'Mandi entries',
      lowestMin: 'Lowest min price',
      avgModal: 'Average modal price',
      highestMax: 'Highest max price',
      updatedLabel: 'Fetched',
      cachedBadge: 'Cached',
      liveBadge: 'Live',
      staleBadge: 'Stale cache',
    },
    table: {
      commodity: 'Commodity',
      marketLocation: 'Market & District',
      varietyGrade: 'Variety / Grade',
      minPrice: 'Min',
      modalPrice: 'Modal',
      maxPrice: 'Max',
      arrivalDate: 'Date',
      quintalShort: '/qtl',
    },
    pagination: {
      showing: 'Showing',
      previous: 'Previous',
      next: 'Next',
    },
    states: {
      loading: 'Fetching live mandi prices from data.gov.in...',
      emptyTitle: 'No matching mandi entries found',
      emptyBody:
        'Daily AGMARKNET reports depend on market reporting schedules. Try clearing district or commodity filters, or pick another state.',
      setupTitle: 'Connect your data.gov.in API key',
      setupBody:
        'To display live mandi prices safely, add your key as the server-side secret DATA_GOV_IN_API_KEY in Settings → Secrets and restart the server. For security, API keys are never stored in browser code.',
      errorGeneric: 'Could not reach data.gov.in market prices right now. Please try again shortly.',
      staleNotice:
        'Showing the most recent cached AGMARKNET data because the live government API is temporarily unavailable.',
      disclaimer:
        'Indicative APMC wholesale prices reported on data.gov.in (₹ per 100 kg quintal). Confirm actual auction rates and grading directly at your local mandi before selling.',
    },
    quickCommodities: [
      { value: 'Chillies', label: 'Chilli' },
      { value: 'Paddy(Dhan)(Common)', label: 'Paddy' },
      { value: 'Tomato', label: 'Tomato' },
      { value: 'Cotton', label: 'Cotton' },
      { value: 'Turmeric', label: 'Turmeric' },
      { value: 'Onion', label: 'Onion' },
      { value: 'Groundnut', label: 'Groundnut' },
      { value: 'Maize', label: 'Maize' },
    ],
  },
  te: {
    title: 'ప్రత్యక్ష మార్కెట్ (మండి) ధరలు',
    subtitle:
      'data.gov.in (AGMARKNET) నుండి అధికారిక రోజువారీ టోకు పంట ధరలు (₹ / క్వింటాలు లేదా 100 కిలోలు).',
    sourceLabel: 'మూలం: data.gov.in (AGMARKNET)',
    priceUnit: '₹ / క్వింటాలు',
    refresh: 'ధరలను రిఫ్రెష్ చేయండి',
    refreshing: 'లోడ్ అవుతోంది...',
    searchButton: 'ఫిల్టర్లు వర్తింపజేయండి',
    clearFilters: 'ఫిల్టర్లు క్లియర్ చేయండి',
    filters: {
      stateLabel: 'రాష్ట్రం',
      allStates: 'అఖిల భారతదేశం',
      districtLabel: 'జిల్లా',
      districtPlaceholder: 'ఉదా: గుంటూరు, వరంగల్',
      commodityLabel: 'పంట / ఉత్పత్తి',
      commodityPlaceholder: 'ఉదా: మిర్చి, వరి, టమోటా',
      marketLabel: 'మార్కెట్ / మండి',
      marketPlaceholder: 'ఉదా: తెనాలి',
      sortLabel: 'క్రమం',
      sortModalDesc: 'మోడల్ ధర: ఎక్కువ నుండి తక్కువ',
      sortModalAsc: 'మోడల్ ధర: తక్కువ నుండి ఎక్కువ',
      sortMarketAsc: 'మార్కెట్ పేరు: A - Z',
      quickCommoditiesLabel: 'ప్రధాన పంటల ఫిల్టర్లు',
    },
    summary: {
      recordsShown: 'మండి నమోదులు',
      lowestMin: 'కనిష్ఠ ధర',
      avgModal: 'సగటు మోడల్ ధర',
      highestMax: 'గరిష్ఠ ధర',
      updatedLabel: 'సమయం',
      cachedBadge: 'క్యాష్',
      liveBadge: 'ప్రత్యక్షం',
      staleBadge: 'పాత నిల్వ డేటా',
    },
    table: {
      commodity: 'పంట',
      marketLocation: 'మార్కెట్ & జిల్లా',
      varietyGrade: 'రకం / గ్రేడ్',
      minPrice: 'కనిష్ఠం',
      modalPrice: 'మోడల్',
      maxPrice: 'గరిష్ఠం',
      arrivalDate: 'తేదీ',
      quintalShort: '/క్విం',
    },
    pagination: {
      showing: 'చూపిస్తోంది',
      previous: 'మునుపటిది',
      next: 'తరువాతిది',
    },
    states: {
      loading: 'data.gov.in నుండి ప్రత్యక్ష మండి ధరలు లోడ్ అవుతున్నాయి...',
      emptyTitle: 'సరిపోయే మార్కెట్ ధరలు కనుగొనబడలేదు',
      emptyBody:
        'రోజువారీ AGMARKNET నివేదికలు మార్కెట్ సమయాలపై ఆధారపడి ఉంటాయి. జిల్లా లేదా పంట ఫిల్టర్లను తొలగించి మళ్లీ ప్రయత్నించండి.',
      setupTitle: 'మీ data.gov.in API కీని కనెక్ట్ చేయండి',
      setupBody:
        'ప్రత్యక్ష మండి ధరలను సురక్షితంగా చూపించడానికి Settings → Secrets లో DATA_GOV_IN_API_KEY పేరుతో మీ కీని జోడించి సర్వర్‌ను రీస్టార్ట్ చేయండి.',
      errorGeneric: 'ప్రస్తుతం data.gov.in నుండి మార్కెట్ ధరలు అందుబాటులో లేవు. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
      staleNotice:
        'ప్రభుత్వ API తాత్కాలికంగా అందుబాటులో లేనందున చివరిసారి సేవ్ చేసిన AGMARKNET డేటా చూపబడుతోంది.',
      disclaimer:
        'ఇవి data.gov.in లో నమోదైన సూచిక టోకు ధరలు (₹ / 100 కిలోల క్వింటాలు). విక్రయించే ముందు మీ స్థానిక మార్కెట్ యార్డులో అసలు వేలం ధరలను ధృవీకరించండి.',
    },
    quickCommodities: [
      { value: 'Chillies', label: 'మిర్చి' },
      { value: 'Paddy(Dhan)(Common)', label: 'వరి' },
      { value: 'Tomato', label: 'టమోటా' },
      { value: 'Cotton', label: 'పత్తి' },
      { value: 'Turmeric', label: 'పసుపు' },
      { value: 'Onion', label: 'ఉల్లిపాయ' },
      { value: 'Groundnut', label: 'వేరుశెనగ' },
      { value: 'Maize', label: 'మొక్కజొన్న' },
    ],
  },
};
