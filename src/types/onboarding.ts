import { Language } from '../types';

export type AreaUnit = 'acres' | 'hectares';

export interface FarmerProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_language: Language;
  village: string | null;
  district: string | null;
  state: string | null;
  pin_code: string | null;
  farming_experience_years: number | null;
  onboarding_completed: boolean;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface FarmRecord {
  id: string;
  farmer_id: string;
  name: string;
  village: string | null;
  district: string | null;
  state: string | null;
  pin_code: string | null;
  latitude: number | null;
  longitude: number | null;
  location_source: 'gps' | 'manual';
  total_area: number;
  area_unit: AreaUnit;
  soil_type: string;
  irrigation_type: string;
  created_at: string;
}

export interface FieldRecord {
  id: string;
  farm_id: string;
  farmer_id: string;
  name: string;
  area: number | null;
  area_unit: AreaUnit;
  soil_type: string | null;
  irrigation_type: string | null;
  created_at: string;
}

export interface FieldCropRecord {
  id: string;
  field_id: string;
  farm_id: string;
  farmer_id: string;
  crop_name: string;
  variety: string | null;
  sowing_date: string;
  cultivation_area: number;
  area_unit: AreaUnit;
  growth_stage: string;
  created_at: string;
}

export interface OnboardingCropDraft {
  localId: string;
  cropName: string;
  variety: string;
  sowingDate: string;
  cultivationArea: string;
  growthStage: string;
}

export interface OnboardingDraft {
  step: number;
  // Step 1 — Personal info
  fullName: string;
  phone: string;
  preferredLanguage: Language;
  village: string;
  district: string;
  state: string;
  pinCode: string;
  // Step 2 — Farm location
  farmName: string;
  useGps: boolean;
  latitude: number | null;
  longitude: number | null;
  // Step 3 — Farm info
  totalArea: string;
  areaUnit: AreaUnit;
  soilType: string;
  irrigationType: string;
  farmingExperience: string;
  // Step 4 — Primary crops
  crops: OnboardingCropDraft[];
}
