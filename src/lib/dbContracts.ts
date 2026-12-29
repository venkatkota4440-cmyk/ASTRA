/**
 * PantaMitra AI — Module 09 Canonical Database & Storage Contracts
 * Single source of truth shared between backend (server.ts) and frontend (src/).
 */

export const DB_TABLES = {
  farmerProfiles: 'farmer_profiles',
  farms: 'farms',
  fields: 'fields',
  fieldCrops: 'field_crops',
  diagnoses: 'diagnoses',
  weatherRecords: 'weather_records',
  cropRecommendations: 'crop_recommendations',
  conversations: 'conversations',
  conversationMessages: 'conversation_messages',
} as const;

export const LEGACY_TABLES = {
  cropDiagnoses: 'crop_diagnoses',
  cropAdvisories: 'crop_advisories',
} as const;

export const STORAGE_BUCKETS = {
  farmerCropImages: 'farmer-crop-images',
  legacyCropImages: 'crop-images',
} as const;

export type DiagnosisSeverityEnum = 'low' | 'moderate' | 'high' | 'uncertain';
export type SeasonEnum = 'kharif' | 'rabi' | 'zaid';
export type WaterSourceEnum = 'rainfed' | 'canal_borewell' | 'drip_limited';
export type CropStatusEnum = 'active' | 'harvested' | 'fallow' | 'failed';
export type SupportedLanguageEnum = 'en' | 'te';

export function isTableMissingError(err: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === 'PGRST205' || err.code === '42P01') return true;
  const msg = (err.message || '').toLowerCase();
  return msg.includes('could not find the table') || msg.includes('does not exist');
}
