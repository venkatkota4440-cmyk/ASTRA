export type DashboardSection =
  | 'overview'
  | 'farms'
  | 'scanner'
  | 'weather'
  | 'market'
  | 'recommendations'
  | 'assistant'
  | 'history'
  | 'settings';

export interface CropInspectionRow {
  id: string;
  crop_name: string | null;
  location_label: string | null;
  soil_type: string | null;
  growth_stage: string | null;
  language: 'en' | 'te';
  ai_result: {
    overallSummary?: string;
    severityEstimate?: string;
    possibleConditions?: { name: string }[];
  } | null;
  created_at: string;
}

export interface CropAdvisoryRow {
  id: string;
  district_label: string;
  soil_type: string;
  season: string;
  water_source: string;
  language: 'en' | 'te';
  created_at: string;
}
