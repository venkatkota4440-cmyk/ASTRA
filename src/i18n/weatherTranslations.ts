import { Language } from '../types';

export interface WeatherIntelligenceStrings {
  pageTitle: string;
  pageSubtitle: string;
  savedCoordsBadge: string;
  gpsCoordsBadge: string;
  manualCoordsBadge: string;
  locationLabel: string;
  useGps: string;
  locating: string;
  manualToggle: string;
  hideManual: string;
  manualLat: string;
  manualLon: string;
  applyCoords: string;
  invalidCoords: string;
  refresh: string;
  cropContextTitle: string;
  cropLabel: string;
  cropPlaceholder: string;
  stageLabel: string;
  stageAny: string;
  noCropSelected: string;
  currentTemp: string;
  feelsLike: string;
  humidity: string;
  rainfall: string;
  rainProb: string;
  windSpeed: string;
  dailyRange: string;
  alertsTitle: string;
  alertsEmpty: string;
  severityLabels: {
    warning: string;
    watch: string;
    info: string;
  };
  forecastTitle: string;
  colDate: string;
  colCondition: string;
  colRain: string;
  colWind: string;
  colUv: string;
  colTempRange: string;
  chartsTitle: string;
  tempChartTitle: string;
  rainChartTitle: string;
  tab7Day: string;
  tab24Hour: string;
  noRainExpected: string;
  advisoriesTitle: string;
  advisoriesSubtitle: string;
  priorityLabels: {
    high: string;
    moderate: string;
    low: string;
  };
  diseaseDisclaimer: string;
  aiTitle: string;
  aiSubtitle: string;
  aiGenerate: string;
  aiRefresh: string;
  aiLoading: string;
  aiImplicationsTitle: string;
  aiPrecautionsTitle: string;
  aiUnavailable: string;
  staleTitle: string;
  staleBody: string;
  lastUpdated: string;
  cachedLabel: string;
  liveLabel: string;
  observedAtLabel: string;
  sourceAttribution: string;
  loading: string;
  errorTitle: string;
  errorRetry: string;
}

export const WEATHER_STRINGS: Record<Language, WeatherIntelligenceStrings> = {
  en: {
    pageTitle: 'Weather Intelligence',
    pageSubtitle:
      'Real-time Open-Meteo conditions, 7-day rainfall outlook, and crop-aware field advisories.',
    savedCoordsBadge: 'Using saved farm coordinates',
    gpsCoordsBadge: 'Using live GPS coordinates',
    manualCoordsBadge: 'Using manual location',
    locationLabel: 'Location',
    useGps: 'Use my location',
    locating: 'Locating...',
    manualToggle: 'Manual coordinates',
    hideManual: 'Hide coordinates',
    manualLat: 'Latitude',
    manualLon: 'Longitude',
    applyCoords: 'Apply',
    invalidCoords: 'Enter valid latitude (-90 to 90) and longitude (-180 to 180).',
    refresh: 'Refresh weather',
    cropContextTitle: 'Crop Context',
    cropLabel: 'Crop',
    cropPlaceholder: 'Select crop (optional)',
    stageLabel: 'Growth stage',
    stageAny: 'Not specified',
    noCropSelected: 'General farm advisory',
    currentTemp: 'Current temperature',
    feelsLike: 'Feels like',
    humidity: 'Relative humidity',
    rainfall: 'Current rainfall',
    rainProb: 'Rain probability',
    windSpeed: 'Wind speed',
    dailyRange: 'Today high / low',
    alertsTitle: 'Weather Alerts',
    alertsEmpty: 'No severe weather thresholds triggered for the current 7-day forecast.',
    severityLabels: {
      warning: 'Warning',
      watch: 'Watch',
      info: 'Notice',
    },
    forecastTitle: 'Seven-Day Forecast',
    colDate: 'Date',
    colCondition: 'Condition',
    colRain: 'Rain',
    colWind: 'Max Wind',
    colUv: 'UV',
    colTempRange: 'Max / Min',
    chartsTitle: 'Forecast Trends',
    tempChartTitle: '7-Day Temperature Range (°C)',
    rainChartTitle: 'Rainfall Outlook',
    tab7Day: '7-day',
    tab24Hour: 'Next 24h',
    noRainExpected: 'Little to no rainfall forecasted in this window.',
    advisoriesTitle: 'Farming Activity Advisories',
    advisoriesSubtitle:
      'Guidance derived strictly from verified Open-Meteo readings and selected crop context.',
    priorityLabels: {
      high: 'High priority',
      moderate: 'Moderate',
      low: 'Routine',
    },
    diseaseDisclaimer:
      'Weather conditions alone cannot confirm that a crop disease is present. Always inspect leaves directly or consult your local Agriculture Officer.',
    aiTitle: 'AI Weather Implications',
    aiSubtitle:
      'Gemini explains potential farming implications strictly using verified Open-Meteo data.',
    aiGenerate: 'Explain with AI',
    aiRefresh: 'Regenerate',
    aiLoading: 'Analyzing verified weather data...',
    aiImplicationsTitle: 'Potential Crop Implications',
    aiPrecautionsTitle: 'Recommended Precautions',
    aiUnavailable:
      'AI explanation is temporarily unavailable. Deterministic weather advisories above remain active.',
    staleTitle: 'Weather data may be stale',
    staleBody:
      'The cached Open-Meteo reading is older than 15 minutes. Refresh weather before acting on field recommendations.',
    lastUpdated: 'Last updated',
    cachedLabel: 'Cached',
    liveLabel: 'Live',
    observedAtLabel: 'Observed',
    sourceAttribution: 'Weather data source: Open-Meteo API (open-meteo.com)',
    loading: 'Fetching live Open-Meteo weather data...',
    errorTitle: 'Weather data unavailable',
    errorRetry: 'Retry fetch',
  },
  te: {
    pageTitle: 'వాతావరణ సమాచారం & సలహాలు',
    pageSubtitle:
      'Open-Meteo నుండి తాజా వాతావరణం, 7 రోజుల వర్ష సూచన మరియు పంట ఆధారిత వ్యవసాయ సలహాలు.',
    savedCoordsBadge: 'సేవ్ చేసిన పొలం కోఆర్డినేట్లు ఉపయోగిస్తోంది',
    gpsCoordsBadge: 'లైవ్ GPS లొకేషన్ ఉపయోగిస్తోంది',
    manualCoordsBadge: 'మాన్యువల్ లొకేషన్ ఉపయోగిస్తోంది',
    locationLabel: 'ప్రాంతం',
    useGps: 'నా లొకేషన్ వాడండి',
    locating: 'లొకేషన్ గుర్తిస్తోంది...',
    manualToggle: 'మాన్యువల్ కోఆర్డినేట్లు',
    hideManual: 'దాచండి',
    manualLat: 'అక్షాంశం (Lat)',
    manualLon: 'రేఖాంశం (Lon)',
    applyCoords: 'వర్తింపజేయి',
    invalidCoords: 'సరైన అక్షాంశం (-90 నుండి 90), రేఖాంశం (-180 నుండి 180) నమోదు చేయండి.',
    refresh: 'తాజా వాతావరణం',
    cropContextTitle: 'పంట వివరాలు',
    cropLabel: 'పంట',
    cropPlaceholder: 'పంటను ఎంచుకోండి (ఐచ్ఛికం)',
    stageLabel: 'పెరుగుదల దశ',
    stageAny: 'పేర్కొనలేదు',
    noCropSelected: 'సాధారణ పొలం సలహాలు',
    currentTemp: 'ప్రస్తుత ఉష్ణోగ్రత',
    feelsLike: 'అనుభూతి',
    humidity: 'తేమ శాతం',
    rainfall: 'ప్రస్తుత వర్షపాతం',
    rainProb: 'వర్ష అవకాశం',
    windSpeed: 'గాలి వేగం',
    dailyRange: 'నేటి గరిష్ట / కనిష్ట',
    alertsTitle: 'వాతావరణ హెచ్చరికలు',
    alertsEmpty: 'వచ్చే 7 రోజులలో తీవ్రమైన వాతావరణ హెచ్చరికలు లేవు.',
    severityLabels: {
      warning: 'హెచ్చరిక',
      watch: 'గమనిక',
      info: 'సమాచారం',
    },
    forecastTitle: '7 రోజుల వాతావరణ సూచన',
    colDate: 'తేదీ',
    colCondition: 'స్థితి',
    colRain: 'వర్షం',
    colWind: 'గరిష్ట గాలి',
    colUv: 'UV',
    colTempRange: 'గరిష్ట / కనిష్ట',
    chartsTitle: 'వాతావరణ ధోరణులు',
    tempChartTitle: '7 రోజుల ఉష్ణోగ్రత పరిధి (°C)',
    rainChartTitle: 'వర్ష సూచన',
    tab7Day: '7 రోజులు',
    tab24Hour: 'రాబోయే 24 గం.',
    noRainExpected: 'ఈ సమయంలో వర్షపాతం చాలా తక్కువగా లేదా లేకపోవచ్చు.',
    advisoriesTitle: 'వ్యవసాయ పనుల సలహాలు',
    advisoriesSubtitle:
      'Open-Meteo యొక్క నిర్ధారిత రీడింగ్స్ మరియు మీ పంట ఆధారంగా రూపొందించబడినవి.',
    priorityLabels: {
      high: 'అధిక ప్రాధాన్యత',
      moderate: 'మధ్యస్థం',
      low: 'సాధారణం',
    },
    diseaseDisclaimer:
      'కేవలం వాతావరణం ఆధారంగా పంటకు వ్యాధి వచ్చిందని నిర్ధారించలేము. ఆకులను స్వయంగా పరిశీలించండి లేదా స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.',
    aiTitle: 'AI వాతావరణ విశ్లేషణ',
    aiSubtitle:
      'నిర్ధారిత Open-Meteo డేటాను ఉపయోగించి Gemini పంటపై ప్రభావాలను వివరిస్తుంది.',
    aiGenerate: 'AI వివరణ పొందండి',
    aiRefresh: 'మళ్లీ విశ్లేషించండి',
    aiLoading: 'నిర్ధారిత వాతావరణ డేటాను విశ్లేషిస్తోంది...',
    aiImplicationsTitle: 'పంటపై సంభావ్య ప్రభావాలు',
    aiPrecautionsTitle: 'తీసుకోవలసిన జాగ్రత్తలు',
    aiUnavailable:
      'AI వివరణ ప్రస్తుతం అందుబాటులో లేదు. పై వాతావరణ సలహాలు అందుబాటులో ఉన్నాయి.',
    staleTitle: 'వాతావరణ డేటా పాతది కావచ్చు',
    staleBody:
      'ఈ రీడింగ్ 15 నిమిషాల కంటే పాతది. పొలం పనుల నిర్ణయాలు తీసుకునే ముందు తాజా డేటా కోసం రిఫ్రెష్ చేయండి.',
    lastUpdated: 'చివరిసారి అప్‌డేట్',
    cachedLabel: 'క్యాష్',
    liveLabel: 'లైవ్',
    observedAtLabel: 'నమోదు సమయం',
    sourceAttribution: 'వాతావరణ మూలం: Open-Meteo API (open-meteo.com)',
    loading: 'తాజా Open-Meteo వాతావరణ డేటా వస్తోంది...',
    errorTitle: 'వాతావరణ డేటా అందుబాటులో లేదు',
    errorRetry: 'మళ్లీ ప్రయత్నించండి',
  },
};
