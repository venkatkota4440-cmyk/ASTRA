export type Language = 'en' | 'te';

export type AppView = 'home' | 'inspect' | 'weather' | 'guide' | 'records';

export interface DistrictOption {
  id: string;
  nameEn: string;
  nameTe: string;
  stateEn: string;
  stateTe: string;
  latitude: number;
  longitude: number;
  typicalSoil: string;
}

export interface WeatherCurrent {
  temperatureC: number;
  feelsLikeC: number;
  humidityPercent: number;
  precipitationMm: number;
  precipitationProbability: number | null;
  windSpeedKmh: number;
  weatherCode: number;
  isDay: boolean;
  observedAt: string;
}

export interface WeatherHourlyItem {
  time: string;
  temperatureC: number | null;
  humidityPercent: number | null;
  precipitationMm: number;
  precipitationProbability: number | null;
}

export interface WeatherDailyItem {
  date: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipitationSumMm: number;
  precipitationProbMax: number;
  windSpeedMaxKmh: number;
  uvIndexMax: number;
}

export interface WeatherResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  fetchedAt: string;
  cached?: boolean;
  cacheAgeSeconds?: number;
  stale?: boolean;
  source: 'open-meteo';
  current: WeatherCurrent;
  daily: WeatherDailyItem[];
  hourlyNext24h?: WeatherHourlyItem[];
}

export type WeatherAlertSeverity = 'info' | 'watch' | 'warning';

export interface WeatherAlertItem {
  id: string;
  severity: WeatherAlertSeverity;
  category: 'rain' | 'drainage' | 'heat' | 'humidity' | 'wind' | 'thunderstorm';
  title: string;
  message: string;
  forecastPeriod: string;
}

export interface WeatherAdvisoryCard {
  id: string;
  category:
    | 'rain_preparation'
    | 'drainage'
    | 'irrigation'
    | 'heat_stress'
    | 'humidity_monitoring'
    | 'wind_safety'
    | 'field_scouting';
  priority: 'high' | 'moderate' | 'low';
  title: string;
  summary: string;
  actionWindow: string;
}

export interface WeatherAiExplanation {
  available: boolean;
  model: string | null;
  overview: string;
  cropImplications: string[];
  precautions: string[];
  uncertaintyNote: string;
  generatedAt: string | null;
  error?: string | null;
}

export interface WeatherAdvisoryResponse {
  locationLabel: string;
  latitude: number;
  longitude: number;
  timezone: string;
  cropName: string | null;
  growthStage: string | null;
  language: Language;
  source: 'open-meteo';
  observedAt: string;
  fetchedAt: string;
  cached: boolean;
  cacheAgeSeconds: number;
  stale: boolean;
  current: WeatherCurrent;
  daily: WeatherDailyItem[];
  hourlyNext24h: WeatherHourlyItem[];
  alerts: WeatherAlertItem[];
  advisories: WeatherAdvisoryCard[];
  aiExplanation: WeatherAiExplanation | null;
}

export interface CropInspectionRequest {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  language: Language;
  cropName?: string;
  locationLabel?: string;
  soilType?: string;
  growthStage?: string;
  farmerNotes?: string;
  weatherSummary?: string;
}

export interface PossibleCondition {
  name: string;
  likelihood: 'low' | 'moderate' | 'possible_higher';
  visibleSigns: string;
  reasoning: string;
}

export interface CropInspectionResult {
  imageQuality: 'clear' | 'fair' | 'unclear';
  imageQualityNote: string;
  diagnosisStatus: 'possible_observation_only';
  overallSummary: string;
  severityEstimate: 'low' | 'moderate' | 'high' | 'uncertain';
  uncertaintyExplanation: string;
  possibleConditions: PossibleCondition[];
  followUpQuestions: string[];
  immediateSafeActions: string[];
  culturalAndPreventiveCare: string[];
  chemicalSafetyGuidance: string;
  whenToContactOfficer: string;
  recommendedSpecialist: string;
  weatherContextNote: string;
  analyzedAt: string;
}

export interface CropGuidanceRequest {
  language: Language;
  districtLabel: string;
  soilType: string;
  season: 'kharif' | 'rabi' | 'zaid';
  waterSource: 'rainfed' | 'canal_borewell' | 'drip_limited';
  farmSizeAcres?: string;
  weatherSummary?: string;
}

export interface RecommendedCropItem {
  cropName: string;
  localSuitability: string;
  whyItFits: string;
  durationRange: string;
  waterNeed: 'low' | 'moderate' | 'high';
  keyWatchouts: string;
  soilPrepNote: string;
}

export interface CropGuidanceResult {
  seasonalOverview: string;
  weatherNote: string;
  recommendedCrops: RecommendedCropItem[];
  soilHealthTips: string[];
  nextSteps: string[];
  safetyReminder: string;
  generatedAt: string;
}

export interface ServiceStatusResponse {
  geminiConfigured: boolean;
  openMeteoAvailable: boolean;
  supabaseConfigured: boolean;
  supabaseUrlSet: boolean;
  authMode: 'supabase_ready' | 'setup_required';
}
