import { Language } from '../types';

export interface RecommendationStrings {
  pageTitle: string;
  pageSubtitle: string;
  safetyBannerTitle: string;
  safetyBannerBody: string;
  // Form sections
  soilSectionTitle: string;
  soilSectionHint: string;
  soilTypeLabel: string;
  soilTypeSourceLabel: string;
  soilSourceLab: string;
  soilSourceEstimate: string;
  optionalLabTitle: string;
  optionalLabHint: string;
  phLabel: string;
  phPlaceholder: string;
  nitrogenLabel: string;
  phosphorusLabel: string;
  potassiumLabel: string;
  npkUnitHint: string;
  measurementSourceLabel: string;
  sourceNotProvided: string;
  sourceMeasured: string;
  sourceEstimated: string;
  // Field & climate context
  fieldSectionTitle: string;
  villageLabel: string;
  villagePlaceholder: string;
  districtLabel: string;
  seasonLabel: string;
  seasons: {
    kharif: { title: string; sub: string };
    rabi: { title: string; sub: string };
    zaid: { title: string; sub: string };
  };
  rainfallLabel: string;
  rainfallOptions: {
    low: string;
    moderate: string;
    high: string;
    erratic: string;
  };
  irrigationLabel: string;
  irrigationOptions: {
    rainfed: string;
    canal_borewell: string;
    drip_limited: string;
  };
  farmAreaLabel: string;
  farmAreaPlaceholder: string;
  areaUnitAcres: string;
  areaUnitHectares: string;
  preferencesLabel: string;
  preferencesPlaceholder: string;
  includeWeatherLabel: string;
  weatherAttached: string;
  weatherNotLoaded: string;
  // Actions & states
  generateButton: string;
  generatingLabel: string;
  saveButton: string;
  savingButton: string;
  savedButton: string;
  saveError: string;
  validationDistrictSoil: string;
  validationPhRange: string;
  validationNpkRange: string;
  validationAreaPositive: string;
  errorTitle: string;
  errorGeneric: string;
  quotaError: string;
  // Results view tabs
  tabCards: string;
  tabComparison: string;
  tabExplanation: string;
  // Provenance labels
  provenanceTitle: string;
  measuredTag: string;
  estimatedTag: string;
  notProvidedTag: string;
  // Card fields
  suitabilityLabels: {
    strong_fit: string;
    moderate_fit: string;
    conditional_fit: string;
  };
  waterNeedLabels: {
    low: string;
    moderate: string;
    high: string;
  };
  whyItSuitsLabel: string;
  soilNotesLabel: string;
  waterNotesLabel: string;
  seasonLabelCard: string;
  durationLabel: string;
  constraintsLabel: string;
  risksLabel: string;
  additionalInfoLabel: string;
  // Comparison table
  comparisonTitle: string;
  colCrop: string;
  colSuitability: string;
  colSeason: string;
  colDuration: string;
  colWater: string;
  colSoil: string;
  colMainRisk: string;
  // Explanation panel
  explanationTitle: string;
  overviewHeading: string;
  climateHeading: string;
  soilAuditHeading: string;
  missingInfoHeading: string;
  noMissingInfo: string;
  // History
  historyTitle: string;
  historySubtitle: string;
  historyLoading: string;
  historyEmptyTitle: string;
  historyEmptyBody: string;
  historyOpenButton: string;
  historyBackToForm: string;
  historyCountLabel: string;
  historySchemaMissing: string;
  historyError: string;
  historyCropsCount: string;
}

export const RECOMMENDATION_STRINGS: Record<Language, RecommendationStrings> = {
  en: {
    pageTitle: 'Smart Crop Recommendation Engine',
    pageSubtitle:
      'Explore preliminary crop options suited to your soil details, season, rainfall pattern, and irrigation availability — without yield or profit promises.',
    safetyBannerTitle: 'Preliminary guidance — verify with local agricultural experts',
    safetyBannerBody:
      'Recommendations are AI-assisted suggestions for planning only. They do not guarantee yields, market prices, or profits, and never prescribe specific fertilizer doses or pesticide mixing ratios. Always confirm with a local Agriculture Officer, KVK, or soil-testing lab.',
    soilSectionTitle: 'Soil information',
    soilSectionHint:
      'Leave pH or NPK blank if you do not have them — missing values are never guessed or filled in automatically.',
    soilTypeLabel: 'Soil type',
    soilTypeSourceLabel: 'How is this soil type known?',
    soilSourceLab: 'Lab tested',
    soilSourceEstimate: 'Farmer estimate',
    optionalLabTitle: 'Optional soil test measurements',
    optionalLabHint:
      'Clearly mark whether each value comes from a soil lab report or is a personal estimate.',
    phLabel: 'Soil pH (0–14)',
    phPlaceholder: 'Leave blank if unknown',
    nitrogenLabel: 'Nitrogen — N (kg/ha)',
    phosphorusLabel: 'Phosphorus — P (kg/ha)',
    potassiumLabel: 'Potassium — K (kg/ha)',
    npkUnitHint: 'Enter lab values in kg/ha only if available',
    measurementSourceLabel: 'Source',
    sourceNotProvided: 'Not provided',
    sourceMeasured: 'Lab measured',
    sourceEstimated: 'Farmer estimate',
    fieldSectionTitle: 'Location, season & water',
    villageLabel: 'Village (optional)',
    villagePlaceholder: 'e.g., Tenali',
    districtLabel: 'District',
    seasonLabel: 'Cropping season',
    seasons: {
      kharif: { title: 'Kharif', sub: 'Jun – Oct · Monsoon' },
      rabi: { title: 'Rabi', sub: 'Nov – Mar · Winter' },
      zaid: { title: 'Zaid', sub: 'Mar – Jun · Summer' },
    },
    rainfallLabel: 'Typical rainfall pattern',
    rainfallOptions: {
      low: 'Low / scarce rainfall',
      moderate: 'Moderate / normal rainfall',
      high: 'High / heavy rainfall',
      erratic: 'Erratic / uneven rainfall',
    },
    irrigationLabel: 'Irrigation availability',
    irrigationOptions: {
      rainfed: 'Rainfed only',
      canal_borewell: 'Canal or borewell access',
      drip_limited: 'Drip / limited water source',
    },
    farmAreaLabel: 'Farm area (optional)',
    farmAreaPlaceholder: 'e.g., 2.5',
    areaUnitAcres: 'Acres',
    areaUnitHectares: 'Hectares',
    preferencesLabel: 'Farmer preferences (optional)',
    preferencesPlaceholder:
      'e.g., prefer short-duration crops, lower water demand, pulses, or intercropping options',
    includeWeatherLabel: 'Include live Open-Meteo weather context',
    weatherAttached: 'Live weather snapshot will be shared with Gemini',
    weatherNotLoaded: 'Live weather unavailable — recommendations will rely on season & rainfall inputs',
    generateButton: 'Generate crop recommendations',
    generatingLabel: 'Analyzing soil, season & climate...',
    saveButton: 'Save recommendation',
    savingButton: 'Saving...',
    savedButton: 'Saved to history',
    saveError: 'Unable to save recommendation to Supabase. Please retry.',
    validationDistrictSoil: 'Please provide both a district and soil type.',
    validationPhRange: 'Soil pH must be between 0 and 14.',
    validationNpkRange: 'Soil nutrient values (N, P, K) must be between 0 and 2000 kg/ha.',
    validationAreaPositive: 'Farm area must be a positive number.',
    errorTitle: 'Could not generate recommendations',
    errorGeneric: 'Recommendation request failed. Please check your connection and retry.',
    quotaError:
      'Free-tier AI quota is temporarily reached. Please wait a short while and try again.',
    tabCards: 'Crop cards',
    tabComparison: 'Comparison view',
    tabExplanation: 'Explanation & data audit',
    provenanceTitle: 'Input data status',
    measuredTag: 'Lab measured',
    estimatedTag: 'Farmer estimate',
    notProvidedTag: 'Not provided',
    suitabilityLabels: {
      strong_fit: 'Strong fit',
      moderate_fit: 'Moderate fit',
      conditional_fit: 'Conditional fit',
    },
    waterNeedLabels: {
      low: 'Low water',
      moderate: 'Moderate water',
      high: 'High water',
    },
    whyItSuitsLabel: 'Why it may suit your field',
    soilNotesLabel: 'Soil considerations',
    waterNotesLabel: 'Water considerations',
    seasonLabelCard: 'Season',
    durationLabel: 'Typical duration',
    constraintsLabel: 'Local cultivation constraints',
    risksLabel: 'Important risks to watch',
    additionalInfoLabel: 'Additional information required',
    comparisonTitle: 'Side-by-side crop comparison',
    colCrop: 'Crop',
    colSuitability: 'Suitability',
    colSeason: 'Season',
    colDuration: 'Duration',
    colWater: 'Water need',
    colSoil: 'Soil note',
    colMainRisk: 'Key risk',
    explanationTitle: 'How these options were evaluated',
    overviewHeading: 'Overall assessment',
    climateHeading: 'Climate & weather context',
    soilAuditHeading: 'Soil data quality note',
    missingInfoHeading: 'Additional data needed before sowing',
    noMissingInfo: 'All key soil and field inputs were supplied.',
    historyTitle: 'Saved recommendations',
    historySubtitle: 'Private crop planning records stored in your farmer account.',
    historyLoading: 'Loading saved recommendations...',
    historyEmptyTitle: 'No saved recommendations yet',
    historyEmptyBody:
      'Generate crop recommendations above and click Save recommendation to keep them here.',
    historyOpenButton: 'Open report',
    historyBackToForm: 'New recommendation',
    historyCountLabel: 'Saved',
    historySchemaMissing:
      'The crop_recommendations table is not available in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql).',
    historyError: 'Unable to load saved recommendations right now.',
    historyCropsCount: 'crop options',
  },
  te: {
    pageTitle: 'స్మార్ట్ పంట సిఫార్సు ఇంజిన్',
    pageSubtitle:
      'మీ నేల వివరాలు, సీజన్, వర్షపాత విధానం మరియు నీటిపారుదల ఆధారంగా ప్రాథమిక పంట ఎంపికలను తెలుసుకోండి — దిగుబడి లేదా లాభాల హామీలు ఉండవు.',
    safetyBannerTitle: 'ప్రాథమిక సూచన మాత్రమే — స్థానిక వ్యవసాయ నిపుణులతో ధృవీకరించండి',
    safetyBannerBody:
      'ఈ సిఫార్సులు ప్రణాళిక కోసం AI సహాయక సూచనలు మాత్రమే. ఇవి దిగుబడి, ధరలు లేదా లాభాలకు హామీ ఇవ్వవు మరియు ఎరువులు లేదా పురుగుమందుల మోతాదులను సూచించవు. ఎల్లప్పుడూ స్థానిక వ్యవసాయ అధికారి, KVK లేదా మట్టి పరీక్షా కేంద్రాన్ని సంప్రదించండి.',
    soilSectionTitle: 'నేల సమాచారం',
    soilSectionHint:
      'pH లేదా NPK వివరాలు లేకపోతే ఖాళీగా ఉంచండి — లేని కొలతలను అంచనా వేసి నింపము.',
    soilTypeLabel: 'నేల రకం',
    soilTypeSourceLabel: 'ఈ నేల రకం ఎలా తెలిసింది?',
    soilSourceLab: 'ల్యాబ్ పరీక్ష',
    soilSourceEstimate: 'రైతు అంచనా',
    optionalLabTitle: 'ఐచ్ఛిక మట్టి పరీక్ష కొలతలు',
    optionalLabHint:
      'ప్రతి విలువ ల్యాబ్ పరీక్ష నుండి వచ్చిందా లేదా వ్యక్తిగత అంచనానా స్పష్టంగా ఎంచుకోండి.',
    phLabel: 'నేల pH (0–14)',
    phPlaceholder: 'తెలియకపోతే ఖాళీగా ఉంచండి',
    nitrogenLabel: 'నత్రజని — N (కి.గ్రా/హెక్టార్)',
    phosphorusLabel: 'భాస్వరం — P (కి.గ్రా/హెక్టార్)',
    potassiumLabel: 'పొటాషియం — K (కి.గ్రా/హెక్టార్)',
    npkUnitHint: 'ల్యాబ్ రిపోర్ట్ అందుబాటులో ఉన్నప్పుడే కి.గ్రా/హెక్టార్‌లో నమోదు చేయండి',
    measurementSourceLabel: 'మూలం',
    sourceNotProvided: 'నమోదు చేయలేదు',
    sourceMeasured: 'ల్యాబ్ కొలత',
    sourceEstimated: 'రైతు అంచనా',
    fieldSectionTitle: 'ప్రాంతం, సీజన్ & నీటి వసతి',
    villageLabel: 'గ్రామం (ఐచ్ఛికం)',
    villagePlaceholder: 'ఉదా., తెనాలి',
    districtLabel: 'జిల్లా',
    seasonLabel: 'పంట సీజన్',
    seasons: {
      kharif: { title: 'ఖరీఫ్', sub: 'జూన్ – అక్టో · వర్షాకాలం' },
      rabi: { title: 'రబీ', sub: 'నవంబర్ – మార్చి · శీతాకాలం' },
      zaid: { title: 'జైద్ / వేసవి', sub: 'మార్చి – జూన్ · వేసవి' },
    },
    rainfallLabel: 'సాధారణ వర్షపాత విధానం',
    rainfallOptions: {
      low: 'తక్కువ / స్వల్ప వర్షపాతం',
      moderate: 'మధ్యస్థ / సాధారణ వర్షపాతం',
      high: 'ఎక్కువ / భారీ వర్షపాతం',
      erratic: 'అనిశ్చిత / అసమాన వర్షపాతం',
    },
    irrigationLabel: 'నీటిపారుదల వసతి',
    irrigationOptions: {
      rainfed: 'వర్షాధారం మాత్రమే',
      canal_borewell: 'కాలువ లేదా బోర్‌వెల్ వసతి',
      drip_limited: 'డ్రిప్ / పరిమిత నీటి వసతి',
    },
    farmAreaLabel: 'పొలం విస్తీర్ణం (ఐచ్ఛికం)',
    farmAreaPlaceholder: 'ఉదా., 2.5',
    areaUnitAcres: 'ఎకరాలు',
    areaUnitHectares: 'హెక్టార్లు',
    preferencesLabel: 'రైతు ప్రాధాన్యతలు (ఐచ్ఛికం)',
    preferencesPlaceholder:
      'ఉదా., తక్కువ కాలపు పంటలు, తక్కువ నీరు అవసరమైనవి, పప్పుధాన్యాలు లేదా అంతర పంటలు',
    includeWeatherLabel: 'ప్రత్యక్ష Open-Meteo వాతావరణ సమాచారాన్ని జోడించండి',
    weatherAttached: 'ప్రత్యక్ష వాతావరణ సారాంశం Gemini కు పంపబడుతుంది',
    weatherNotLoaded: 'ప్రత్యక్ష వాతావరణం అందుబాటులో లేదు — సీజన్ & వర్షపాతం ఆధారంగా సూచనలు',
    generateButton: 'పంట సిఫార్సులు పొందండి',
    generatingLabel: 'నేల, సీజన్ & వాతావరణాన్ని పరిశీలిస్తోంది...',
    saveButton: 'సిఫార్సు సేవ్ చేయండి',
    savingButton: 'సేవ్ చేస్తోంది...',
    savedButton: 'చరిత్రలో సేవ్ అయింది',
    saveError: 'Supabase లో సిఫార్సు సేవ్ చేయలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    validationDistrictSoil: 'దయచేసి జిల్లా మరియు నేల రకాన్ని నమోదు చేయండి.',
    validationPhRange: 'నేల pH విలువ 0 నుండి 14 మధ్య ఉండాలి.',
    validationNpkRange: 'N, P, K విలువలు 0 నుండి 2000 కి.గ్రా/హెక్టార్ మధ్య ఉండాలి.',
    validationAreaPositive: 'పొలం విస్తీర్ణం ధనాత్మక సంఖ్యగా ఉండాలి.',
    errorTitle: 'సిఫార్సులు రూపొందించలేకపోయాము',
    errorGeneric: 'అభ్యర్థన విఫలమైంది. దయచేసి ఇంటర్నెట్ కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి.',
    quotaError:
      'ఉచిత AI కోటా తాత్కాలికంగా పూర్తయింది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
    tabCards: 'పంట కార్డులు',
    tabComparison: 'పోలిక వీక్షణ',
    tabExplanation: 'వివరణ & డేటా సమీక్ష',
    provenanceTitle: 'నమోదు చేసిన డేటా స్థితి',
    measuredTag: 'ల్యాబ్ కొలత',
    estimatedTag: 'రైతు అంచనా',
    notProvidedTag: 'నమోదు చేయలేదు',
    suitabilityLabels: {
      strong_fit: 'మంచి అనుకూలత',
      moderate_fit: 'మధ్యస్థ అనుకూలత',
      conditional_fit: 'షరతులతో అనుకూలత',
    },
    waterNeedLabels: {
      low: 'తక్కువ నీరు',
      moderate: 'మధ్యస్థ నీరు',
      high: 'ఎక్కువ నీరు',
    },
    whyItSuitsLabel: 'మీ పొలానికి ఎందుకు అనుకూలం కావచ్చు',
    soilNotesLabel: 'నేల అంశాలు',
    waterNotesLabel: 'నీటి అంశాలు',
    seasonLabelCard: 'సీజన్',
    durationLabel: 'సాధారణ కాలపరిమితి',
    constraintsLabel: 'స్థానిక సాగు పరిమితులు',
    risksLabel: 'గమనించాల్సిన ముఖ్య ప్రమాదాలు',
    additionalInfoLabel: 'ఇంకా అవసరమైన అదనపు సమాచారం',
    comparisonTitle: 'పంటల పోలిక పట్టిక',
    colCrop: 'పంట',
    colSuitability: 'అనుకూలత',
    colSeason: 'సీజన్',
    colDuration: 'కాలపరిమితి',
    colWater: 'నీటి అవసరం',
    colSoil: 'నేల గమనిక',
    colMainRisk: 'ప్రధాన ప్రమాదం',
    explanationTitle: 'ఈ పంట ఎంపికలను ఎలా పరిశీలించాము',
    overviewHeading: 'మొత్తం సమీక్ష',
    climateHeading: 'వాతావరణ నేపథ్యం',
    soilAuditHeading: 'నేల డేటా నాణ్యత గమనిక',
    missingInfoHeading: 'విత్తే ముందు అవసరమైన అదనపు వివరాలు',
    noMissingInfo: 'ప్రధాన నేల మరియు పొలం వివరాలు అందించబడ్డాయి.',
    historyTitle: 'సేవ్ చేసిన సిఫార్సులు',
    historySubtitle: 'మీ రైతు ఖాతాలో సురక్షితంగా ఉన్న పంట ప్రణాళిక రికార్డులు.',
    historyLoading: 'సేవ్ చేసిన సిఫార్సులు లోడ్ అవుతున్నాయి...',
    historyEmptyTitle: 'ఇంకా సేవ్ చేసిన సిఫార్సులు లేవు',
    historyEmptyBody:
      'పైన పంట సిఫార్సులను రూపొందించి, సిఫార్సు సేవ్ చేయండి క్లిక్ చేస్తే అవి ఇక్కడ కనిపిస్తాయి.',
    historyOpenButton: 'నివేదిక చూడండి',
    historyBackToForm: 'కొత్త సిఫార్సు',
    historyCountLabel: 'సేవ్ చేసినవి',
    historySchemaMissing:
      'Supabase లో crop_recommendations పట్టిక అందుబాటులో లేదు. supabase/migrations/ (లేదా supabase/schema.sql) రన్ చేయండి.',
    historyError: 'ప్రస్తుతం సేవ్ చేసిన సిఫార్సులను లోడ్ చేయలేకపోయాము.',
    historyCropsCount: 'పంట ఎంపికలు',
  },
};
