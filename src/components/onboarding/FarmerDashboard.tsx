import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Session, SupabaseClient } from '@supabase/supabase-js';
import { Plus, Trash2 } from 'lucide-react';
import { DistrictOption, Language, WeatherResponse } from '../../types';
import {
  CropAdvisoryRow,
  DashboardSection,
} from '../../types/dashboard';
import { DiagnosisRecord } from '../../types/diagnosis';
import {
  AreaUnit,
  FarmerProfile,
  FarmRecord,
  FieldCropRecord,
  FieldRecord,
} from '../../types/onboarding';
import { ONBOARDING_STRINGS } from '../../i18n/onboardingTranslations';
import { DASHBOARD_STRINGS } from '../../i18n/dashboardTranslations';
import { TRANSLATIONS } from '../../i18n/translations';
import { FARMING_DISTRICTS } from '../../data/districts';
import {
  CROP_GROWTH_STAGES,
  CROP_SUGGESTIONS,
  findLabel,
  IRRIGATION_TYPES,
  SOIL_OPTIONS,
} from '../../data/indianFarming';
import { buildWeatherFieldNotes } from '../../lib/weatherCodes';
import { loadFarmerWorkspace } from '../../lib/supabaseClient';
import { DB_TABLES, LEGACY_TABLES, isTableMissingError } from '../../lib/dbContracts';
import { DashboardShell } from '../dashboard/DashboardShell';
import { OverviewView } from '../dashboard/OverviewView';
import { DiagnosisHistoryView } from '../dashboard/DiagnosisHistoryView';
import { PantaMitraAssistantView } from '../assistant/PantaMitraAssistantView';
import { SettingsView } from '../dashboard/SettingsView';
import { CropDiseaseScanner } from '../diagnosis/CropDiseaseScanner';
import { WeatherView } from '../WeatherView';
import { CropRecommendationsView } from '../recommendations/CropRecommendationsView';
import { MarketPricesView } from '../market/MarketPricesView';

interface FarmerDashboardProps {
  supabase: SupabaseClient;
  session: Session;
  profile: FarmerProfile;
  language: Language;
  initialSection?: DashboardSection;
  schemaSetupMode?: boolean;
  onSectionChange?: (section: DashboardSection) => void;
  onRetryProfile?: () => Promise<void>;
  onSessionExpired?: () => Promise<void>;
  onLanguageChange: (lang: Language) => void;
  onEditOnboarding: () => void;
  onSignOut: () => Promise<void>;
}

export function FarmerDashboard({
  supabase,
  session,
  profile,
  language,
  initialSection = 'overview',
  schemaSetupMode = false,
  onSectionChange,
  onRetryProfile,
  onSessionExpired,
  onLanguageChange,
  onEditOnboarding,
  onSignOut,
}: FarmerDashboardProps) {
  const ob = ONBOARDING_STRINGS[language];
  const dash = DASHBOARD_STRINGS[language];
  const t = TRANSLATIONS[language];

  const [section, setSection] = useState<DashboardSection>(initialSection);
  const [retryingSchema, setRetryingSchema] = useState(false);

  // Sync section when URL changes via browser Back/Forward
  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const handleSelectSection = useCallback(
    (next: DashboardSection) => {
      setSection(next);
      onSectionChange?.(next);
    },
    [onSectionChange]
  );

  const [farms, setFarms] = useState<FarmRecord[]>([]);
  const [fields, setFields] = useState<FieldRecord[]>([]);
  const [crops, setCrops] = useState<FieldCropRecord[]>([]);
  const [diagnoses, setDiagnoses] = useState<DiagnosisRecord[]>([]);
  const [advisories, setAdvisories] = useState<CropAdvisoryRow[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [diagnosisSchemaMissing, setDiagnosisSchemaMissing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackTone, setFeedbackTone] = useState<'success' | 'error'>('success');

  // Add Farm state
  const [showAddFarm, setShowAddFarm] = useState(false);
  const [newFarmName, setNewFarmName] = useState('');
  const [newFarmArea, setNewFarmArea] = useState('');
  const [newFarmUnit, setNewFarmUnit] = useState<AreaUnit>('acres');
  const [newFarmSoil, setNewFarmSoil] = useState('black_cotton');
  const [newFarmIrrigation, setNewFarmIrrigation] = useState('rainfed');
  const [savingFarm, setSavingFarm] = useState(false);

  // Add Field state
  const [addFieldFarmId, setAddFieldFarmId] = useState<string | null>(null);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldArea, setNewFieldArea] = useState('');
  const [savingField, setSavingField] = useState(false);

  // Add Crop state
  const [addCropTarget, setAddCropTarget] = useState<{
    farmId: string;
    fieldId: string;
    unit: AreaUnit;
  } | null>(null);
  const [cropName, setCropName] = useState('');
  const [cropVariety, setCropVariety] = useState('');
  const [cropSowingDate, setCropSowingDate] = useState('');
  const [cropArea, setCropArea] = useState('');
  const [cropStage, setCropStage] = useState('vegetative');
  const [savingCrop, setSavingCrop] = useState(false);

  // Grounded live Open-Meteo weather state
  const matchedDistrict: DistrictOption =
    FARMING_DISTRICTS.find(
      (d) =>
        profile.district &&
        (d.nameEn.toLowerCase().includes(profile.district.toLowerCase()) ||
          d.nameTe === profile.district)
    ) ?? FARMING_DISTRICTS[0];

  const [selectedDistrict, setSelectedDistrict] =
    useState<DistrictOption>(matchedDistrict);
  const [usingGps, setUsingGps] = useState(false);
  const [coordsSource, setCoordsSource] = useState<'saved' | 'gps' | 'manual'>('manual');
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({
    lat: matchedDistrict.latitude,
    lon: matchedDistrict.longitude,
  });
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const fetchWorkspace = useCallback(async () => {
    setLoadingWorkspace(true);
    setWorkspaceError(null);
    setDiagnosisSchemaMissing(false);

    const [ws, diagRes, advRes] = await Promise.all([
      loadFarmerWorkspace(supabase, session.user.id),
      fetch('/api/v1/diagnosis/history', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
        .then(async (r) => ({ status: r.status, body: await r.json() }))
        .catch(() => ({ status: 0, body: { records: [] } })),
      (async () => {
        const primary = await supabase
          .from(DB_TABLES.cropRecommendations)
          .select('id, district_label, soil_type, season, water_source, language, created_at')
          .eq('farmer_id', session.user.id)
          .order('created_at', { ascending: false })
          .limit(10);
        if (!isTableMissingError(primary.error)) return primary;
        return supabase
          .from(LEGACY_TABLES.cropAdvisories)
          .select('id, district_label, soil_type, season, water_source, language, created_at')
          .eq('farmer_id', session.user.id)
          .order('created_at', { ascending: false })
          .limit(10);
      })(),
    ]);

    if (ws.errorCode) {
      setWorkspaceError(
        ws.errorCode === 'PGRST205' ? ob.step5.schemaMissing : ob.step5.saveError
      );
    } else {
      setFarms(ws.farms);
      setFields(ws.fields);
      setCrops(ws.crops);
      const gpsFarm = ws.farms.find(
        (f) => f.latitude !== null && f.longitude !== null
      );
      if (gpsFarm && gpsFarm.latitude !== null && gpsFarm.longitude !== null) {
        setCoords({ lat: gpsFarm.latitude, lon: gpsFarm.longitude });
        setUsingGps(true);
        setCoordsSource('saved');
      }
    }

    if (diagRes.status === 401) {
      setLoadingWorkspace(false);
      await onSessionExpired?.();
      return;
    }

    if (diagRes.body?.code === 'SCHEMA_MISSING') {
      setDiagnosisSchemaMissing(true);
      setDiagnoses([]);
    } else if (Array.isArray(diagRes.body?.records)) {
      setDiagnoses(diagRes.body.records as DiagnosisRecord[]);
    }

    if (!advRes.error) {
      setAdvisories((advRes.data as CropAdvisoryRow[]) ?? []);
    }

    setLoadingWorkspace(false);
  }, [supabase, session.user.id, session.access_token, onSessionExpired, ob.step5.schemaMissing, ob.step5.saveError]);

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  const fetchWeather = useCallback(
    async (lat: number, lon: number) => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const res = await fetch(
          `/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
        );
        const data = await res.json();
        if (!res.ok) {
          setWeatherError(data?.error || t.home.weatherUnavailable);
          setWeather(null);
          return;
        }
        setWeather(data as WeatherResponse);
      } catch {
        setWeatherError(t.home.weatherUnavailable);
        setWeather(null);
      } finally {
        setWeatherLoading(false);
      }
    },
    [t.home.weatherUnavailable]
  );

  useEffect(() => {
    fetchWeather(coords.lat, coords.lon);
  }, [coords.lat, coords.lon, fetchWeather]);

  const handleLanguageChange = async (nextLang: Language) => {
    onLanguageChange(nextLang);
    await supabase
      .from('farmer_profiles')
      .update({ preferred_language: nextLang })
      .eq('id', session.user.id);
  };

  const handleAddFarm = async (e: FormEvent) => {
    e.preventDefault();
    const areaVal = Number.parseFloat(newFarmArea);
    if (!newFarmName.trim() || !Number.isFinite(areaVal) || areaVal <= 0) return;
    setSavingFarm(true);
    setFeedback(null);
    try {
      const { data: farmData, error: farmErr } = await supabase
        .from('farms')
        .insert({
          farmer_id: session.user.id,
          name: newFarmName.trim(),
          village: profile.village,
          district: profile.district,
          state: profile.state,
          pin_code: profile.pin_code,
          location_source: 'manual',
          total_area: areaVal,
          area_unit: newFarmUnit,
          soil_type: newFarmSoil,
          irrigation_type: newFarmIrrigation,
        })
        .select('*')
        .single();

      if (farmErr || !farmData) {
        setFeedbackTone('error');
        setFeedback(farmErr?.message || ob.step5.saveError);
        return;
      }

      const { error: fieldErr } = await supabase.from('fields').insert({
        farm_id: (farmData as FarmRecord).id,
        farmer_id: session.user.id,
        name: language === 'te' ? 'ప్రధాన భాగం' : 'Main Field',
        area: areaVal,
        area_unit: newFarmUnit,
        soil_type: newFarmSoil,
        irrigation_type: newFarmIrrigation,
      });
      setNewFarmName('');
      setNewFarmArea('');
      setShowAddFarm(false);
      if (fieldErr) {
        setFeedbackTone('error');
        setFeedback(fieldErr.message || ob.step5.saveError);
      } else {
        setFeedbackTone('success');
        setFeedback(ob.dashboard.savedSuccess);
      }
      await fetchWorkspace();
    } finally {
      setSavingFarm(false);
    }
  };

  const handleAddField = async (e: FormEvent, farm: FarmRecord) => {
    e.preventDefault();
    if (!newFieldName.trim()) return;
    setSavingField(true);
    setFeedback(null);
    try {
      const areaVal = newFieldArea.trim()
        ? Number.parseFloat(newFieldArea)
        : null;
      const { error } = await supabase.from('fields').insert({
        farm_id: farm.id,
        farmer_id: session.user.id,
        name: newFieldName.trim(),
        area:
          areaVal && Number.isFinite(areaVal) && areaVal > 0 ? areaVal : null,
        area_unit: farm.area_unit,
        soil_type: farm.soil_type,
        irrigation_type: farm.irrigation_type,
      });
      if (error) {
        setFeedbackTone('error');
        setFeedback(error.message || ob.step5.saveError);
        return;
      }
      setAddFieldFarmId(null);
      setNewFieldName('');
      setNewFieldArea('');
      setFeedbackTone('success');
      setFeedback(ob.dashboard.savedSuccess);
      await fetchWorkspace();
    } finally {
      setSavingField(false);
    }
  };

  const handleAddCrop = async (e: FormEvent) => {
    e.preventDefault();
    if (!addCropTarget) return;
    const areaVal = Number.parseFloat(cropArea);
    if (
      !cropName.trim() ||
      !cropSowingDate ||
      !Number.isFinite(areaVal) ||
      areaVal <= 0
    ) {
      return;
    }
    setSavingCrop(true);
    setFeedback(null);
    try {
      const { error } = await supabase.from('field_crops').insert({
        field_id: addCropTarget.fieldId,
        farm_id: addCropTarget.farmId,
        farmer_id: session.user.id,
        crop_name: cropName.trim(),
        variety: cropVariety.trim() || null,
        sowing_date: cropSowingDate,
        cultivation_area: areaVal,
        area_unit: addCropTarget.unit,
        growth_stage: cropStage,
      });
      if (error) {
        setFeedbackTone('error');
        setFeedback(error.message || ob.step5.saveError);
        return;
      }
      setAddCropTarget(null);
      setCropName('');
      setCropVariety('');
      setCropSowingDate('');
      setCropArea('');
      setFeedbackTone('success');
      setFeedback(ob.dashboard.savedSuccess);
      await fetchWorkspace();
    } finally {
      setSavingCrop(false);
    }
  };

  const handleDeleteCrop = async (cropId: string) => {
    setFeedback(null);
    const { error } = await supabase
      .from('field_crops')
      .delete()
      .eq('id', cropId)
      .eq('farmer_id', session.user.id);
    if (error) {
      setFeedbackTone('error');
      setFeedback(error.message || ob.step5.saveError);
      return;
    }
    setCrops((prev) => prev.filter((c) => c.id !== cropId));
  };

  const handleUseGps = () => {
    setGpsNotice(null);
    if (!navigator.geolocation) {
      setGpsNotice(t.weather.gpsUnsupported);
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        setUsingGps(true);
        setCoordsSource('gps');
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => {
        setLocatingGps(false);
        setGpsNotice(t.weather.gpsDenied);
      }
    );
  };

  const locationLabel = [profile.village, profile.district, profile.state]
    .filter(Boolean)
    .join(', ');

  // Only show genuine weather-derived field alerts (never fake alerts)
  const alerts = weather ? buildWeatherFieldNotes(weather, language) : [];

  return (
    <DashboardShell
      activeSection={section}
      onSelectSection={handleSelectSection}
      profile={profile}
      language={language}
      onLanguageChange={handleLanguageChange}
      onLogout={onSignOut}
      alerts={alerts}
      strings={dash}
    >
      {schemaSetupMode && (
        <div
          role="status"
          className="mb-6 bg-[#FDF9F0] border border-[#D5A85C] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm text-[#5E4212] leading-relaxed">
            {language === 'te'
              ? 'మీ Supabase ఖాతా ధృవీకరించబడింది, కానీ డేటాబేస్ పట్టికలు ఇంకా సృష్టించబడలేదు. సేవ్ చేసిన ప్రొఫైల్, పొలాలు మరియు పరిశీలనలు కోసం Supabase SQL Editor లో supabase/schema.sql ను రన్ చేయండి.'
              : 'Your session is verified, but the Supabase database tables have not been created yet. Run supabase/schema.sql in your Supabase SQL Editor to enable profile, farm, and diagnosis storage.'}
          </p>
          {onRetryProfile && (
            <button
              type="button"
              disabled={retryingSchema}
              onClick={async () => {
                setRetryingSchema(true);
                try {
                  await onRetryProfile();
                  await fetchWorkspace();
                } finally {
                  setRetryingSchema(false);
                }
              }}
              className="min-h-[38px] px-4 py-1.5 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {retryingSchema
                ? language === 'te'
                  ? 'తనిఖీ చేస్తోంది...'
                  : 'Checking...'
                : language === 'te'
                ? 'మళ్లీ తనిఖీ చేయండి'
                : 'Retry connection'}
            </button>
          )}
        </div>
      )}
      <AnimatePresence mode="wait">
        {section === 'overview' && (
          <OverviewView
            key="overview"
            profile={profile}
            language={language}
            strings={dash}
            weather={weather}
            weatherLoading={weatherLoading}
            weatherError={weatherError}
            farms={farms}
            fields={fields}
            crops={crops}
            diagnoses={diagnoses}
            advisories={advisories}
            workspaceLoading={loadingWorkspace}
            onNavigate={handleSelectSection}
          />
        )}

        {section === 'farms' && (
          <motion.div
            key="farms"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E8EAE3] pb-6">
              <div className="space-y-1.5">
                <h1 className="font-display text-3xl font-semibold text-[#202820]">
                  {ob.dashboard.myFarmsTitle}
                </h1>
                <p className="text-sm text-[#565E55]">
                  {locationLabel || profile.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddFarm((p) => !p)}
                className="min-h-[44px] px-4 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {ob.dashboard.addFarmButton}
              </button>
            </div>

            {workspaceError && (
              <div
                role="alert"
                className="text-sm text-[#8A2C2C] bg-[#FDF4F4] border border-[#DFB6B6] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <span>{workspaceError}</span>
                <button
                  type="button"
                  onClick={() => fetchWorkspace()}
                  className="text-xs font-medium underline underline-offset-4 cursor-pointer"
                >
                  {language === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
                </button>
              </div>
            )}

            {feedback && (
              <p
                role={feedbackTone === 'error' ? 'alert' : 'status'}
                className={`text-xs font-medium rounded-lg px-4 py-2.5 border ${
                  feedbackTone === 'error'
                    ? 'text-[#8A2C2C] bg-[#FDF4F4] border-[#DFB6B6]'
                    : 'text-[#234B36] bg-[#EFF5F0] border-[#C9DBC9]'
                }`}
              >
                {feedback}
              </p>
            )}

            {showAddFarm && (
              <form
                onSubmit={handleAddFarm}
                className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-semibold text-[#202820]">
                  {ob.dashboard.addFarmButton}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <input
                    type="text"
                    required
                    placeholder={ob.dashboard.farmNameLabel}
                    value={newFarmName}
                    onChange={(e) => setNewFarmName(e.target.value)}
                    className="min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm"
                  />
                  <input
                    type="number"
                    required
                    min="0.1"
                    step="0.1"
                    placeholder={ob.step3.totalArea}
                    value={newFarmArea}
                    onChange={(e) => setNewFarmArea(e.target.value)}
                    className="min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm tabular-nums"
                  />
                  <select
                    value={newFarmUnit}
                    onChange={(e) => setNewFarmUnit(e.target.value as AreaUnit)}
                    className="min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm"
                  >
                    <option value="acres">{ob.step3.acres}</option>
                    <option value="hectares">{ob.step3.hectares}</option>
                  </select>
                  <select
                    value={newFarmSoil}
                    onChange={(e) => setNewFarmSoil(e.target.value)}
                    className="min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm"
                  >
                    {SOIL_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s[language]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newFarmIrrigation}
                    onChange={(e) => setNewFarmIrrigation(e.target.value)}
                    className="min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm"
                  >
                    {IRRIGATION_TYPES.map((ir) => (
                      <option key={ir.id} value={ir.id}>
                        {ir[language]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="submit"
                    disabled={savingFarm}
                    className="min-h-[40px] px-4 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg cursor-pointer disabled:opacity-60"
                  >
                    {ob.dashboard.save}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddFarm(false)}
                    className="min-h-[40px] px-4 py-2 border border-[#D4D9CD] text-xs font-medium rounded-lg cursor-pointer"
                  >
                    {ob.dashboard.cancel}
                  </button>
                </div>
              </form>
            )}

            {loadingWorkspace ? (
              <div className="h-44 bg-[#E8EAE3]/60 rounded-xl animate-pulse" />
            ) : farms.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-10 text-center space-y-3">
                <p className="text-sm text-[#565E55]">{ob.dashboard.noFarmsYet}</p>
              </div>
            ) : (
              <div className="space-y-6">
                {farms.map((farm) => {
                  const farmFields = fields.filter((f) => f.farm_id === farm.id);
                  return (
                    <section
                      key={farm.id}
                      className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8EAE3] pb-4">
                        <div className="space-y-1">
                          <h2 className="font-display text-xl font-semibold text-[#234B36]">
                            {farm.name}
                          </h2>
                          <p className="text-xs text-[#565E55] tabular-nums">
                            {farm.total_area}{' '}
                            {farm.area_unit === 'acres'
                              ? ob.step3.acres
                              : ob.step3.hectares}
                            {' · '}
                            {findLabel(SOIL_OPTIONS, farm.soil_type, language)}
                            {' · '}
                            {findLabel(
                              IRRIGATION_TYPES,
                              farm.irrigation_type,
                              language
                            )}
                            {farm.latitude !== null && farm.longitude !== null
                              ? ` · GPS ${farm.latitude.toFixed(3)}, ${farm.longitude.toFixed(3)}`
                              : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setAddFieldFarmId(farm.id)}
                          className="min-h-[38px] px-3.5 py-1.5 border border-[#D4D9CD] text-[#234B36] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] cursor-pointer whitespace-nowrap"
                        >
                          + {ob.dashboard.addFieldButton}
                        </button>
                      </div>

                      {addFieldFarmId === farm.id && (
                        <form
                          onSubmit={(e) => handleAddField(e, farm)}
                          className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg p-4 flex flex-col sm:flex-row gap-2.5"
                        >
                          <input
                            type="text"
                            required
                            placeholder={ob.dashboard.fieldNameLabel}
                            value={newFieldName}
                            onChange={(e) => setNewFieldName(e.target.value)}
                            className="flex-1 min-h-[40px] px-3 py-1.5 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm"
                          />
                          <input
                            type="number"
                            min="0.1"
                            step="0.1"
                            placeholder={farm.area_unit}
                            value={newFieldArea}
                            onChange={(e) => setNewFieldArea(e.target.value)}
                            className="w-28 min-h-[40px] px-3 py-1.5 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm tabular-nums"
                          />
                          <button
                            type="submit"
                            disabled={savingField}
                            className="min-h-[40px] px-4 py-1.5 bg-[#234B36] text-white text-xs font-medium rounded-lg cursor-pointer"
                          >
                            {ob.dashboard.save}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddFieldFarmId(null)}
                            className="min-h-[40px] px-3 py-1.5 border border-[#D4D9CD] text-xs rounded-lg cursor-pointer"
                          >
                            {ob.dashboard.cancel}
                          </button>
                        </form>
                      )}

                      <div className="divide-y divide-[#E8EAE3]">
                        {farmFields.map((fld) => {
                          const fldCrops = crops.filter((c) => c.field_id === fld.id);
                          return (
                            <div key={fld.id} className="py-4 first:pt-1 space-y-3">
                              <div className="flex items-center justify-between gap-3">
                                <p className="text-sm font-semibold text-[#202820]">
                                  {fld.name}
                                  {fld.area ? (
                                    <span className="font-normal text-xs text-[#565E55] tabular-nums">
                                      {' '}
                                      · {fld.area}{' '}
                                      {fld.area_unit === 'acres'
                                        ? ob.step3.acres
                                        : ob.step3.hectares}
                                    </span>
                                  ) : null}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAddCropTarget({
                                      farmId: farm.id,
                                      fieldId: fld.id,
                                      unit: fld.area_unit,
                                    })
                                  }
                                  className="text-xs font-medium text-[#234B36] hover:underline underline-offset-4 cursor-pointer"
                                >
                                  + {ob.dashboard.addCropButton}
                                </button>
                              </div>

                              {addCropTarget?.fieldId === fld.id && (
                                <form
                                  onSubmit={handleAddCrop}
                                  className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                                >
                                  <datalist id="dash-crop-suggestions">
                                    {CROP_SUGGESTIONS.map((c) => (
                                      <option key={c.id} value={c[language]} />
                                    ))}
                                  </datalist>
                                  <input
                                    type="text"
                                    required
                                    list="dash-crop-suggestions"
                                    placeholder={ob.step4.cropName}
                                    value={cropName}
                                    onChange={(e) => setCropName(e.target.value)}
                                    className="min-h-[40px] px-3 py-1.5 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm"
                                  />
                                  <input
                                    type="text"
                                    placeholder={ob.step4.variety}
                                    value={cropVariety}
                                    onChange={(e) => setCropVariety(e.target.value)}
                                    className="min-h-[40px] px-3 py-1.5 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm"
                                  />
                                  <input
                                    type="date"
                                    required
                                    value={cropSowingDate}
                                    onChange={(e) => setCropSowingDate(e.target.value)}
                                    className="min-h-[40px] px-3 py-1.5 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm"
                                  />
                                  <input
                                    type="number"
                                    required
                                    min="0.1"
                                    step="0.1"
                                    placeholder={`${ob.step4.cultivationArea} (${fld.area_unit})`}
                                    value={cropArea}
                                    onChange={(e) => setCropArea(e.target.value)}
                                    className="min-h-[40px] px-3 py-1.5 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm tabular-nums"
                                  />
                                  <select
                                    value={cropStage}
                                    onChange={(e) => setCropStage(e.target.value)}
                                    className="min-h-[40px] px-3 py-1.5 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm"
                                  >
                                    {CROP_GROWTH_STAGES.map((st) => (
                                      <option key={st.id} value={st.id}>
                                        {st[language]}
                                      </option>
                                    ))}
                                  </select>
                                  <div className="flex gap-2">
                                    <button
                                      type="submit"
                                      disabled={savingCrop}
                                      className="flex-1 min-h-[40px] px-3 bg-[#234B36] text-white text-xs font-medium rounded-lg cursor-pointer"
                                    >
                                      {ob.dashboard.save}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setAddCropTarget(null)}
                                      className="min-h-[40px] px-3 border border-[#D4D9CD] text-xs rounded-lg cursor-pointer"
                                    >
                                      {ob.dashboard.cancel}
                                    </button>
                                  </div>
                                </form>
                              )}

                              {fldCrops.length === 0 ? (
                                <p className="text-xs text-[#565E55]">
                                  {ob.dashboard.noCropsYet}
                                </p>
                              ) : (
                                <ul className="space-y-2">
                                  {fldCrops.map((crop) => (
                                    <li
                                      key={crop.id}
                                      className="flex flex-wrap items-center justify-between gap-2 text-sm bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg px-4 py-2.5"
                                    >
                                      <div>
                                        <span className="font-medium text-[#202820]">
                                          {crop.crop_name}
                                          {crop.variety ? ` (${crop.variety})` : ''}
                                        </span>
                                        <span className="text-xs text-[#565E55] tabular-nums">
                                          {' · '}
                                          {crop.cultivation_area}{' '}
                                          {crop.area_unit === 'acres'
                                            ? ob.step3.acres
                                            : ob.step3.hectares}
                                          {' · '}
                                          {findLabel(
                                            CROP_GROWTH_STAGES,
                                            crop.growth_stage,
                                            language
                                          )}
                                          {' · '}
                                          {ob.dashboard.sownLabel}{' '}
                                          {crop.sowing_date}
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteCrop(crop.id)}
                                        aria-label={ob.dashboard.deleteCrop}
                                        className="text-xs text-[#565E55] hover:text-[#9A2E2E] inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {section === 'scanner' && (
          <CropDiseaseScanner
            key="scanner"
            session={session}
            language={language}
            farms={farms}
            fields={fields}
            crops={crops}
            weather={weather}
            locationLabel={locationLabel || selectedDistrict.nameEn}
            onDiagnosisSaved={fetchWorkspace}
          />
        )}

        {section === 'weather' && (
          <WeatherView
            key="weather"
            t={t}
            language={language}
            selectedDistrict={selectedDistrict}
            usingGps={usingGps}
            coordsSource={coordsSource}
            coords={coords}
            crops={crops}
            locationLabel={locationLabel || undefined}
            locatingGps={locatingGps}
            gpsNotice={gpsNotice}
            weather={weather}
            loading={weatherLoading}
            error={weatherError}
            onSelectDistrict={(d) => {
              setSelectedDistrict(d);
              setUsingGps(false);
              setCoordsSource('manual');
              setCoords({ lat: d.latitude, lon: d.longitude });
            }}
            onApplyManualCoords={(lat, lon) => {
              setUsingGps(true);
              setCoordsSource('manual');
              setCoords({ lat, lon });
            }}
            onUseGps={handleUseGps}
            onRefresh={() => fetchWeather(coords.lat, coords.lon)}
          />
        )}

        {section === 'market' && (
          <MarketPricesView
            key="market"
            profile={profile}
            language={language}
          />
        )}

        {section === 'recommendations' && (
          <CropRecommendationsView
            key="recommendations"
            session={session}
            profile={profile}
            farms={farms}
            selectedDistrict={selectedDistrict}
            weather={weather}
            locationLabel={locationLabel || selectedDistrict.nameEn}
            language={language}
            onSaved={() => void fetchWorkspace()}
          />
        )}

        {section === 'assistant' && (
          <PantaMitraAssistantView
            key="assistant"
            session={session}
            language={language}
            onLanguageChange={handleLanguageChange}
          />
        )}

        {section === 'history' && (
          <DiagnosisHistoryView
            key="history"
            session={session}
            records={diagnoses}
            loading={loadingWorkspace}
            schemaMissing={diagnosisSchemaMissing}
            language={language}
            onNavigate={handleSelectSection}
          />
        )}

        {section === 'settings' && (
          <SettingsView
            key="settings"
            supabase={supabase}
            session={session}
            profile={profile}
            language={language}
            strings={dash}
            onLanguageChange={handleLanguageChange}
            onEditOnboarding={onEditOnboarding}
            onLogout={onSignOut}
          />
        )}
      </AnimatePresence>
    </DashboardShell>
  );
}
