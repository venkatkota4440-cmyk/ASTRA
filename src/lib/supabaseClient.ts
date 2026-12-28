import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { Language } from '../types';
import { AuthConfig } from '../types/auth';
import {
  FarmerProfile,
  FarmRecord,
  FieldCropRecord,
  FieldRecord,
  OnboardingDraft,
} from '../types/onboarding';

let cachedClient: SupabaseClient | null = null;
let cachedConfig: AuthConfig | null = null;

const PROFILE_COLUMNS =
  'id, full_name, email, phone, preferred_language, village, district, state, pin_code, farming_experience_years, onboarding_completed, onboarding_completed_at, created_at, updated_at';

export async function fetchAuthConfig(forceRefresh = false): Promise<AuthConfig> {
  if (!forceRefresh && cachedConfig && cachedConfig.configured) return cachedConfig;

  try {
    const res = await fetch('/api/auth/config', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as AuthConfig;
      if (data.configured) {
        cachedConfig = data;
      }
      return data;
    }
  } catch {
    // Fall through to unconfigured state without caching the failure
  }

  return {
    configured: false,
    supabaseUrl: '',
    supabaseAnonKey: '',
    googleEnabled: false,
    phoneAuthEnabled: false,
  };
}

export interface BackendSessionVerification {
  ok: boolean;
  status: number;
  profile: FarmerProfile | null;
  profileErrorCode: string | null;
  profileErrorMessage: string | null;
  schemaMissing: boolean;
  error: string | null;
}

export async function verifySessionWithBackend(
  accessToken: string
): Promise<BackendSessionVerification> {
  try {
    const res = await fetch('/api/auth/me', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const body = (await res.json().catch(() => ({}))) as {
      profile?: FarmerProfile | null;
      profileErrorCode?: string | null;
      profileErrorMessage?: string | null;
      schemaMissing?: boolean;
      error?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        profile: null,
        profileErrorCode: null,
        profileErrorMessage: null,
        schemaMissing: false,
        error: body.error || `Session verification failed (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      status: res.status,
      profile: body.profile ?? null,
      profileErrorCode: body.profileErrorCode ?? null,
      profileErrorMessage: body.profileErrorMessage ?? null,
      schemaMissing: Boolean(body.schemaMissing),
      error: null,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      profile: null,
      profileErrorCode: null,
      profileErrorMessage: null,
      schemaMissing: false,
      error: 'Unable to reach server to verify your session.',
    };
  }
}

export function buildDisplayProfileFromUser(
  user: User,
  fallbackLanguage: Language
): FarmerProfile {
  const meta = user.user_metadata ?? {};
  const preferredLang: Language =
    meta.preferred_language === 'en' || meta.preferred_language === 'te'
      ? meta.preferred_language
      : fallbackLanguage;
  return {
    id: user.id,
    full_name: typeof meta.full_name === 'string' ? meta.full_name.trim() : '',
    email: (user.email ?? '').trim(),
    phone:
      typeof meta.phone === 'string' && meta.phone.trim()
        ? meta.phone.trim()
        : user.phone ?? null,
    preferred_language: preferredLang,
    village: null,
    district: null,
    state: null,
    pin_code: null,
    farming_experience_years: null,
    onboarding_completed: false,
    onboarding_completed_at: null,
    created_at: user.created_at ?? new Date().toISOString(),
    updated_at: user.updated_at ?? new Date().toISOString(),
  };
}

export function getSupabaseClient(config: AuthConfig): SupabaseClient | null {
  if (!config.configured || !config.supabaseUrl || !config.supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'pantamitra_supabase_auth',
      },
    });
  }
  return cachedClient;
}

export async function ensureFarmerProfile(
  supabase: SupabaseClient,
  user: User,
  defaults?: {
    fullName?: string;
    phone?: string;
    preferredLanguage?: Language;
  }
): Promise<{
  profile: FarmerProfile | null;
  error: string | null;
  errorCode: string | null;
}> {
  const existingRes = await supabase
    .from('farmer_profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();

  if (existingRes.data) {
    return {
      profile: existingRes.data as FarmerProfile,
      error: null,
      errorCode: null,
    };
  }

  if (existingRes.error && existingRes.error.code === 'PGRST205') {
    return {
      profile: null,
      error: existingRes.error.message,
      errorCode: existingRes.error.code,
    };
  }

  const meta = user.user_metadata ?? {};
  const langCandidate: Language =
    defaults?.preferredLanguage ??
    (meta.preferred_language === 'en' || meta.preferred_language === 'te'
      ? meta.preferred_language
      : 'te');

  const payload = {
    id: user.id,
    full_name: (defaults?.fullName ?? meta.full_name ?? '').toString().trim(),
    email: (user.email ?? '').trim(),
    phone:
      (defaults?.phone ?? meta.phone ?? user.phone ?? '').toString().trim() ||
      null,
    preferred_language: langCandidate,
  };

  const upsertRes = await supabase
    .from('farmer_profiles')
    .upsert(payload, { onConflict: 'id', ignoreDuplicates: true })
    .select(PROFILE_COLUMNS)
    .maybeSingle();

  if (upsertRes.error) {
    return {
      profile: null,
      error: upsertRes.error.message,
      errorCode: upsertRes.error.code ?? null,
    };
  }

  if (upsertRes.data) {
    return {
      profile: upsertRes.data as FarmerProfile,
      error: null,
      errorCode: null,
    };
  }

  const refetch = await supabase
    .from('farmer_profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();

  return {
    profile: (refetch.data as FarmerProfile | null) ?? null,
    error: refetch.error?.message ?? null,
    errorCode: refetch.error?.code ?? null,
  };
}

export async function completeFarmerOnboarding(
  supabase: SupabaseClient,
  user: User,
  draft: OnboardingDraft,
  options?: { skipFarmCreate?: boolean }
): Promise<{
  profile: FarmerProfile | null;
  errorCode?: string;
  errorMessage?: string;
}> {
  const experience = draft.farmingExperience.trim()
    ? Number.parseInt(draft.farmingExperience.trim(), 10)
    : null;
  const cleanPhone = draft.phone.replace(/[\s-]/g, '').trim() || null;
  const cleanPin = draft.pinCode.trim() || null;

  // 1. Update farmer_profiles
  const profilePayload = {
    id: user.id,
    full_name: draft.fullName.trim(),
    email: (user.email ?? '').trim(),
    phone: cleanPhone,
    preferred_language: draft.preferredLanguage,
    village: draft.village.trim(),
    district: draft.district.trim(),
    state: draft.state.trim(),
    pin_code: cleanPin,
    farming_experience_years:
      experience !== null && Number.isFinite(experience) ? experience : null,
    onboarding_completed: true,
    onboarding_completed_at: new Date().toISOString(),
  };

  const profileRes = await supabase
    .from('farmer_profiles')
    .upsert(profilePayload, { onConflict: 'id' })
    .select(PROFILE_COLUMNS)
    .single();

  if (profileRes.error) {
    return {
      profile: null,
      errorCode: profileRes.error.code,
      errorMessage: profileRes.error.message,
    };
  }

  if (options?.skipFarmCreate) {
    return { profile: profileRes.data as FarmerProfile };
  }

  // 2. Create primary farm record
  const totalAreaNum = Number.parseFloat(draft.totalArea);
  const farmPayload = {
    farmer_id: user.id,
    name: draft.farmName.trim(),
    village: draft.village.trim(),
    district: draft.district.trim(),
    state: draft.state.trim(),
    pin_code: cleanPin,
    latitude: draft.useGps ? draft.latitude : null,
    longitude: draft.useGps ? draft.longitude : null,
    location_source: draft.useGps && draft.latitude !== null ? 'gps' : 'manual',
    total_area: totalAreaNum,
    area_unit: draft.areaUnit,
    soil_type: draft.soilType,
    irrigation_type: draft.irrigationType,
  };

  const farmRes = await supabase
    .from('farms')
    .insert(farmPayload)
    .select('*')
    .single();

  if (farmRes.error) {
    return {
      profile: profileRes.data as FarmerProfile,
      errorCode: farmRes.error.code,
      errorMessage: farmRes.error.message,
    };
  }

  const createdFarm = farmRes.data as FarmRecord;

  // 3. Create initial default field inside that farm
  const fieldRes = await supabase
    .from('fields')
    .insert({
      farm_id: createdFarm.id,
      farmer_id: user.id,
      name: draft.preferredLanguage === 'te' ? 'ప్రధాన భాగం' : 'Main Field',
      area: totalAreaNum,
      area_unit: draft.areaUnit,
      soil_type: draft.soilType,
      irrigation_type: draft.irrigationType,
    })
    .select('*')
    .single();

  if (fieldRes.error) {
    return {
      profile: profileRes.data as FarmerProfile,
      errorCode: fieldRes.error.code,
      errorMessage: fieldRes.error.message,
    };
  }

  const createdField = fieldRes.data as FieldRecord;

  // 4. Create all primary field_crops rows
  if (draft.crops.length > 0) {
    const cropRows = draft.crops.map((c) => ({
      field_id: createdField.id,
      farm_id: createdFarm.id,
      farmer_id: user.id,
      crop_name: c.cropName.trim(),
      variety: c.variety.trim() || null,
      sowing_date: c.sowingDate,
      cultivation_area: Number.parseFloat(c.cultivationArea),
      area_unit: draft.areaUnit,
      growth_stage: c.growthStage,
    }));

    const cropsRes = await supabase.from('field_crops').insert(cropRows);
    if (cropsRes.error) {
      return {
        profile: profileRes.data as FarmerProfile,
        errorCode: cropsRes.error.code,
        errorMessage: cropsRes.error.message,
      };
    }
  }

  return { profile: profileRes.data as FarmerProfile };
}

export interface FarmerWorkspaceData {
  farms: FarmRecord[];
  fields: FieldRecord[];
  crops: FieldCropRecord[];
  errorCode?: string;
}

export async function loadFarmerWorkspace(
  supabase: SupabaseClient,
  farmerId: string
): Promise<FarmerWorkspaceData> {
  const [farmsRes, fieldsRes, cropsRes] = await Promise.all([
    supabase
      .from('farms')
      .select('*')
      .eq('farmer_id', farmerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('fields')
      .select('*')
      .eq('farmer_id', farmerId)
      .order('created_at', { ascending: true }),
    supabase
      .from('field_crops')
      .select('*')
      .eq('farmer_id', farmerId)
      .order('created_at', { ascending: false }),
  ]);

  const errorCode =
    farmsRes.error?.code || fieldsRes.error?.code || cropsRes.error?.code;

  return {
    farms: (farmsRes.data as FarmRecord[]) ?? [],
    fields: (fieldsRes.data as FieldRecord[]) ?? [],
    crops: (cropsRes.data as FieldCropRecord[]) ?? [],
    errorCode,
  };
}
