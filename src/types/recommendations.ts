import { Language } from '../types';

export type SeasonType = 'kharif' | 'rabi' | 'zaid';

export type IrrigationAvailability = 'rainfed' | 'canal_borewell' | 'drip_limited';

export type RainfallPattern = 'low' | 'moderate' | 'high' | 'erratic';

export type MeasurementSource = 'measured' | 'estimated' | 'not_provided';

export type SoilTypeSource = 'lab_tested' | 'farmer_estimate';

export type AreaUnit = 'acres' | 'hectares';

export type SuitabilityLevel = 'strong_fit' | 'moderate_fit' | 'conditional_fit';

export interface SoilNutrientInput {
  value: number | null;
  source: MeasurementSource;
}

export interface CropRecommendationSoilInput {
  soilType: string;
  soilTypeSource: SoilTypeSource;
  ph: SoilNutrientInput;
  nitrogenKgHa: SoilNutrientInput;
  phosphorusKgHa: SoilNutrientInput;
  potassiumKgHa: SoilNutrientInput;
}

export interface CropRecommendationRequest {
  language: Language;
  village: string;
  district: string;
  state?: string;
  season: SeasonType;
  rainfallPattern: RainfallPattern;
  irrigation: IrrigationAvailability;
  farmArea: number | null;
  areaUnit: AreaUnit;
  farmerPreferences: string;
  soil: CropRecommendationSoilInput;
  weatherSummary?: string | null;
  weatherSnapshot?: {
    source: 'open-meteo';
    observedAt: string;
    temperatureC: number;
    humidityPercent: number;
    precipitationMm: number;
    rainProbToday: number | null;
  } | null;
}

export interface CropRecommendationItem {
  cropName: string;
  suitability: SuitabilityLevel;
  suitabilityLabel: string;
  whyItSuits: string;
  soilConsiderations: string;
  waterConsiderations: string;
  waterNeedLevel: 'low' | 'moderate' | 'high';
  season: string;
  growthDuration: string;
  importantRisks: string[];
  additionalInfoRequired: string[];
  cultivationConstraints: string;
}

export interface CropRecommendationResult {
  overview: string;
  climateAndWeatherNote: string;
  soilDataNote: string;
  dataProvenance: {
    soilType: SoilTypeSource;
    ph: MeasurementSource;
    nitrogen: MeasurementSource;
    phosphorus: MeasurementSource;
    potassium: MeasurementSource;
    missingMeasurements: string[];
  };
  recommendations: CropRecommendationItem[];
  missingInfoSummary: string[];
  safetyDisclaimer: string;
  model: string;
  generatedAt: string;
  inputsSnapshot: {
    village: string;
    district: string;
    season: SeasonType;
    rainfallPattern: RainfallPattern;
    irrigation: IrrigationAvailability;
    farmArea: number | null;
    areaUnit: AreaUnit;
    soilType: string;
    soilTypeSource: SoilTypeSource;
    ph: SoilNutrientInput;
    nitrogenKgHa: SoilNutrientInput;
    phosphorusKgHa: SoilNutrientInput;
    potassiumKgHa: SoilNutrientInput;
    farmerPreferences: string;
  };
}

export interface SavedRecommendationRecord {
  id: string;
  district_label: string;
  soil_type: string;
  season: SeasonType;
  water_source: IrrigationAvailability;
  language: Language;
  weather_snapshot: CropRecommendationRequest['weatherSnapshot'] | null;
  advisory_result: Partial<CropRecommendationResult> & {
    seasonalOverview?: string;
    recommendedCrops?: Array<{
      cropName?: string;
      localSuitability?: string;
      whyItFits?: string;
      durationRange?: string;
      waterNeed?: 'low' | 'moderate' | 'high';
      keyWatchouts?: string;
      soilPrepNote?: string;
    }>;
  };
  created_at: string;
}
