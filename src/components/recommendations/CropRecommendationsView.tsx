import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  ClipboardList,
  CloudSun,
  History,
  Info,
  Loader2,
  Sprout,
  Table2,
} from 'lucide-react';
import { DistrictOption, Language, WeatherResponse } from '../../types';
import { FarmerProfile, FarmRecord } from '../../types/onboarding';
import {
  AreaUnit,
  CropRecommendationResult,
  IrrigationAvailability,
  MeasurementSource,
  RainfallPattern,
  SavedRecommendationRecord,
  SeasonType,
  SoilNutrientInput,
  SoilTypeSource,
  SuitabilityLevel,
} from '../../types/recommendations';
import { SOIL_TYPES } from '../../data/districts';
import { RECOMMENDATION_STRINGS } from '../../i18n/recommendationTranslations';
import { formatWeatherSummaryForAI } from '../../lib/weatherCodes';

interface CropRecommendationsViewProps {
  session: Session;
  profile: FarmerProfile;
  farms: FarmRecord[];
  selectedDistrict: DistrictOption;
  weather: WeatherResponse | null;
  locationLabel: string;
  language: Language;
  onSaved?: () => void;
}

type ResultTab = 'cards' | 'comparison' | 'explanation';

function mapIrrigationFromFarm(raw?: string | null): IrrigationAvailability {
  const s = (raw || '').toLowerCase();
  if (s.includes('drip') || s.includes('sprinkler')) return 'drip_limited';
  if (s.includes('canal') || s.includes('bore') || s.includes('well') || s.includes('river')) {
    return 'canal_borewell';
  }
  return 'rainfed';
}

function mapSoilTypeFromFarm(raw?: string | null): string {
  if (!raw) return SOIL_TYPES[0].en;
  const lower = raw.toLowerCase();
  const match = SOIL_TYPES.find(
    (s) => lower.includes(s.id.split('_')[0]) || s.en.toLowerCase().includes(lower)
  );
  return match ? match.en : raw;
}

const SUITABILITY_STYLES: Record<SuitabilityLevel, { dot: string; text: string }> = {
  strong_fit: { dot: 'bg-[#234B36]', text: 'text-[#234B36]' },
  moderate_fit: { dot: 'bg-[#9A6F26]', text: 'text-[#7D5A1C]' },
  conditional_fit: { dot: 'bg-[#565E55]', text: 'text-[#565E55]' },
};

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : NaN;
}

function normalizeLegacyRecordToResult(
  rec: SavedRecommendationRecord
): CropRecommendationResult | null {
  const res = rec.advisory_result;
  if (!res) return null;
  if (Array.isArray(res.recommendations) && res.recommendations.length > 0 && res.overview) {
    return res as CropRecommendationResult;
  }
  // Support legacy crop_advisories records written by the earlier CropGuideView
  if (Array.isArray(res.recommendedCrops) && res.recommendedCrops.length > 0) {
    return {
      overview: res.seasonalOverview || '',
      climateAndWeatherNote: '',
      soilDataNote: rec.soil_type,
      dataProvenance: {
        soilType: 'farmer_estimate',
        ph: 'not_provided',
        nitrogen: 'not_provided',
        phosphorus: 'not_provided',
        potassium: 'not_provided',
        missingMeasurements: [],
      },
      recommendations: res.recommendedCrops.map((c) => ({
        cropName: c.cropName || 'Crop option',
        suitability: 'moderate_fit',
        suitabilityLabel: c.localSuitability || '',
        whyItSuits: c.whyItFits || '',
        soilConsiderations: c.soilPrepNote || '',
        waterConsiderations: c.waterNeed || '',
        waterNeedLevel: c.waterNeed || 'moderate',
        season: rec.season,
        growthDuration: c.durationRange || '',
        importantRisks: c.keyWatchouts ? [c.keyWatchouts] : [],
        additionalInfoRequired: [],
        cultivationConstraints: '',
      })),
      missingInfoSummary: [],
      safetyDisclaimer: '',
      model: 'gemini-helium',
      generatedAt: rec.created_at,
      inputsSnapshot: {
        village: '',
        district: rec.district_label,
        season: rec.season,
        rainfallPattern: 'moderate',
        irrigation: rec.water_source,
        farmArea: null,
        areaUnit: 'acres',
        soilType: rec.soil_type,
        soilTypeSource: 'farmer_estimate',
        ph: { value: null, source: 'not_provided' },
        nitrogenKgHa: { value: null, source: 'not_provided' },
        phosphorusKgHa: { value: null, source: 'not_provided' },
        potassiumKgHa: { value: null, source: 'not_provided' },
        farmerPreferences: '',
      },
    };
  }
  return null;
}

export function CropRecommendationsView({
  session,
  profile,
  farms,
  selectedDistrict,
  weather,
  locationLabel,
  language,
  onSaved,
}: CropRecommendationsViewProps) {
  const s = RECOMMENDATION_STRINGS[language];
  const primaryFarm = farms[0] ?? null;

  // Form state — prefill only factual profile/farm fields; NEVER prefill lab NPK/pH numbers
  const [soilType, setSoilType] = useState<string>(
    mapSoilTypeFromFarm(primaryFarm?.soil_type)
  );
  const [soilTypeSource, setSoilTypeSource] =
    useState<SoilTypeSource>('farmer_estimate');

  const [phValue, setPhValue] = useState('');
  const [phSource, setPhSource] = useState<Exclude<MeasurementSource, 'not_provided'>>('measured');
  const [nValue, setNValue] = useState('');
  const [nSource, setNSource] = useState<Exclude<MeasurementSource, 'not_provided'>>('measured');
  const [pValue, setPValue] = useState('');
  const [pSource, setPSource] = useState<Exclude<MeasurementSource, 'not_provided'>>('measured');
  const [kValue, setKValue] = useState('');
  const [kSource, setKSource] = useState<Exclude<MeasurementSource, 'not_provided'>>('measured');

  const [village, setVillage] = useState(
    primaryFarm?.village || profile.village || ''
  );
  const [district, setDistrict] = useState(
    primaryFarm?.district ||
      profile.district ||
      (language === 'te' ? selectedDistrict.nameTe : selectedDistrict.nameEn)
  );
  const [season, setSeason] = useState<SeasonType>('kharif');
  const [rainfallPattern, setRainfallPattern] = useState<RainfallPattern>('moderate');
  const [irrigation, setIrrigation] = useState<IrrigationAvailability>(
    mapIrrigationFromFarm(primaryFarm?.irrigation_type)
  );
  const [farmArea, setFarmArea] = useState(
    primaryFarm?.total_area ? String(primaryFarm.total_area) : ''
  );
  const [areaUnit, setAreaUnit] = useState<AreaUnit>(
    primaryFarm?.area_unit === 'hectares' ? 'hectares' : 'acres'
  );
  const [farmerPreferences, setFarmerPreferences] = useState('');
  const [includeWeather, setIncludeWeather] = useState(true);

  // Generation & save state
  const inFlightRef = useRef(false);
  const [generating, setGenerating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<CropRecommendationResult | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>('cards');
  const [viewingSavedId, setViewingSavedId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // History state
  const [history, setHistory] = useState<SavedRecommendationRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    setSchemaMissing(false);
    try {
      const res = await fetch('/api/v1/recommendations/history', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data?.code === 'SCHEMA_MISSING') {
        setSchemaMissing(true);
        setHistory([]);
        return;
      }
      if (!res.ok) {
        setHistoryError(data?.error || s.historyError);
        return;
      }
      setHistory((data?.records ?? []) as SavedRecommendationRecord[]);
    } catch {
      setHistoryError(s.historyError);
    } finally {
      setHistoryLoading(false);
    }
  }, [session.access_token, s.historyError]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const weatherSnapshot = useMemo(() => {
    if (!weather || !includeWeather) return null;
    return {
      source: 'open-meteo' as const,
      observedAt: weather.current.observedAt,
      temperatureC: weather.current.temperatureC,
      humidityPercent: weather.current.humidityPercent,
      precipitationMm: weather.current.precipitationMm,
      rainProbToday: weather.daily[0]?.precipitationProbMax ?? null,
    };
  }, [weather, includeWeather]);

  const buildMetricPayload = (
    raw: string,
    selectedSrc: Exclude<MeasurementSource, 'not_provided'>
  ): SoilNutrientInput => {
    const parsed = parseOptionalNumber(raw);
    if (parsed === null || Number.isNaN(parsed)) {
      return { value: null, source: 'not_provided' };
    }
    return { value: parsed, source: selectedSrc };
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;
    setFormError(null);
    setSaveError(null);
    setSavedSuccess(false);

    if (!district.trim() || !soilType.trim()) {
      setFormError(s.validationDistrictSoil);
      return;
    }

    const phNum = parseOptionalNumber(phValue);
    if (phNum !== null && (Number.isNaN(phNum) || phNum < 0 || phNum > 14)) {
      setFormError(s.validationPhRange);
      return;
    }

    const nNum = parseOptionalNumber(nValue);
    const pNum = parseOptionalNumber(pValue);
    const kNum = parseOptionalNumber(kValue);
    for (const val of [nNum, pNum, kNum]) {
      if (val !== null && (Number.isNaN(val) || val < 0 || val > 2000)) {
        setFormError(s.validationNpkRange);
        return;
      }
    }

    const areaNum = parseOptionalNumber(farmArea);
    if (areaNum !== null && (Number.isNaN(areaNum) || areaNum <= 0 || areaNum > 100000)) {
      setFormError(s.validationAreaPositive);
      return;
    }

    const weatherSummary =
      weather && includeWeather
        ? formatWeatherSummaryForAI(weather, locationLabel || district.trim())
        : null;

    inFlightRef.current = true;
    setGenerating(true);

    try {
      const res = await fetch('/api/v1/recommendations/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          language,
          village: village.trim(),
          district: district.trim(),
          state: primaryFarm?.state || profile.state || '',
          season,
          rainfallPattern,
          irrigation,
          farmArea: areaNum,
          areaUnit,
          farmerPreferences: farmerPreferences.trim(),
          soil: {
            soilType: soilType.trim(),
            soilTypeSource,
            ph: buildMetricPayload(phValue, phSource),
            nitrogenKgHa: buildMetricPayload(nValue, nSource),
            phosphorusKgHa: buildMetricPayload(pValue, pSource),
            potassiumKgHa: buildMetricPayload(kValue, kSource),
          },
          weatherSummary,
          weatherSnapshot,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 429 && data?.code === 'GEMINI_QUOTA_EXHAUSTED') {
        setFormError(data?.error || s.quotaError);
        return;
      }
      if (!res.ok) {
        setFormError(data?.error || s.errorGeneric);
        return;
      }

      setResult(data as CropRecommendationResult);
      setViewingSavedId(null);
      setActiveTab('cards');
    } catch {
      setFormError(s.errorGeneric);
    } finally {
      inFlightRef.current = false;
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!result || saving || savedSuccess || viewingSavedId) return;
    setSaving(true);
    setSaveError(null);
    try {
      const districtLabel = [result.inputsSnapshot.village, result.inputsSnapshot.district]
        .filter(Boolean)
        .join(', ');
      const res = await fetch('/api/v1/recommendations/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          districtLabel: districtLabel || district.trim(),
          soilType: result.inputsSnapshot.soilType,
          season: result.inputsSnapshot.season,
          waterSource: result.inputsSnapshot.irrigation,
          language,
          weatherSnapshot,
          result,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data?.code === 'SCHEMA_MISSING') {
        setSchemaMissing(true);
        setSaveError(s.historySchemaMissing);
        return;
      }
      if (!res.ok) {
        setSaveError(data?.error || s.saveError);
        return;
      }
      setSavedSuccess(true);
      setViewingSavedId(data?.record?.id ?? 'saved');
      await loadHistory();
      onSaved?.();
    } catch {
      setSaveError(s.saveError);
    } finally {
      setSaving(false);
    }
  };

  const renderProvenanceLabel = (src: MeasurementSource | SoilTypeSource) => {
    if (src === 'measured' || src === 'lab_tested') {
      return <span className="text-[#234B36] font-medium">{s.measuredTag}</span>;
    }
    if (src === 'estimated' || src === 'farmer_estimate') {
      return <span className="text-[#7D5A1C] font-medium">{s.estimatedTag}</span>;
    }
    return <span className="text-[#565E55]">{s.notProvidedTag}</span>;
  };

  const formatDate = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString(language === 'te' ? 'te-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const openSavedRecord = (rec: SavedRecommendationRecord) => {
    const normalized = normalizeLegacyRecordToResult(rec);
    if (!normalized) return;
    setResult(normalized);
    setViewingSavedId(rec.id);
    setSavedSuccess(true);
    setSaveError(null);
    setActiveTab('cards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-8"
    >
      {/* Page Header */}
      <div className="border-b border-[#E8EAE3] pb-6 space-y-1.5">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820] tracking-tight">
          {s.pageTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#565E55] max-w-3xl">
          {s.pageSubtitle}
        </p>
      </div>

      {/* Preliminary Guidance Safety Banner */}
      <div
        role="note"
        className="bg-[#FDF9F0] border border-[#E5CFA0] rounded-xl px-5 py-4 flex items-start gap-3"
      >
        <AlertTriangle className="w-4 h-4 text-[#9A6F26] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-semibold text-[#7D5A1C]">
            {s.safetyBannerTitle}
          </p>
          <p className="text-xs text-[#565E55] leading-relaxed">
            {s.safetyBannerBody}
          </p>
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleGenerate}
        className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-8"
      >
        {/* Soil Information Section */}
        <section className="space-y-5">
          <div className="border-b border-[#E8EAE3] pb-3">
            <h2 className="font-display text-xl font-semibold text-[#202820]">
              {s.soilSectionTitle}
            </h2>
            <p className="text-xs text-[#565E55] mt-1">{s.soilSectionHint}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#202820]">
                {s.soilTypeLabel} *
              </span>
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
              >
                {!SOIL_TYPES.some((st) => st.en === soilType) && (
                  <option value={soilType}>{soilType}</option>
                )}
                {SOIL_TYPES.map((st) => (
                  <option key={st.id} value={st.en}>
                    {language === 'te' ? `${st.te} (${st.en})` : st.en}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#202820] block">
                {s.soilTypeSourceLabel}
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(['farmer_estimate', 'lab_tested'] as SoilTypeSource[]).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSoilTypeSource(src)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      soilTypeSource === src
                        ? 'bg-[#234B36] text-white border-[#234B36]'
                        : 'bg-[#FFFFFF] text-[#202820] border-[#E8EAE3] hover:border-[#C7CEC0]'
                    }`}
                  >
                    {src === 'lab_tested' ? s.soilSourceLab : s.soilSourceEstimate}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Optional Lab Measurements */}
          <div className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#202820]">
                {s.optionalLabTitle}
              </h3>
              <p className="text-xs text-[#565E55] mt-0.5">
                {s.optionalLabHint} · {s.npkUnitHint}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                {
                  label: s.phLabel,
                  value: phValue,
                  setValue: setPhValue,
                  source: phSource,
                  setSource: setPhSource,
                  step: '0.1',
                  min: '0',
                  max: '14',
                },
                {
                  label: s.nitrogenLabel,
                  value: nValue,
                  setValue: setNValue,
                  source: nSource,
                  setSource: setNSource,
                  step: '1',
                  min: '0',
                  max: '2000',
                },
                {
                  label: s.phosphorusLabel,
                  value: pValue,
                  setValue: setPValue,
                  source: pSource,
                  setSource: setPSource,
                  step: '1',
                  min: '0',
                  max: '2000',
                },
                {
                  label: s.potassiumLabel,
                  value: kValue,
                  setValue: setKValue,
                  source: kSource,
                  setSource: setKSource,
                  step: '1',
                  min: '0',
                  max: '2000',
                },
              ].map((field) => {
                const hasVal = field.value.trim().length > 0;
                return (
                  <div key={field.label} className="space-y-2">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#202820]">
                        {field.label}
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step={field.step}
                        min={field.min}
                        max={field.max}
                        value={field.value}
                        onChange={(e) => field.setValue(e.target.value)}
                        placeholder={s.phPlaceholder}
                        className="w-full min-h-[42px] px-3 py-2 bg-[#FFFFFF] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
                      />
                    </label>
                    {hasVal ? (
                      <select
                        aria-label={`${field.label} ${s.measurementSourceLabel}`}
                        value={field.source}
                        onChange={(e) =>
                          field.setSource(
                            e.target.value as Exclude<MeasurementSource, 'not_provided'>
                          )
                        }
                        className="w-full min-h-[34px] px-2.5 py-1 bg-[#FFFFFF] border border-[#DCE2D7] rounded-md text-[11px] font-medium text-[#202820]"
                      >
                        <option value="measured">{s.sourceMeasured}</option>
                        <option value="estimated">{s.sourceEstimated}</option>
                      </select>
                    ) : (
                      <p className="text-[11px] text-[#565E55]">
                        {s.sourceNotProvided}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Location, Season, Rainfall & Water Section */}
        <section className="space-y-5">
          <div className="border-b border-[#E8EAE3] pb-3">
            <h2 className="font-display text-xl font-semibold text-[#202820]">
              {s.fieldSectionTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#202820]">
                {s.villageLabel}
              </span>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder={s.villagePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#202820]">
                {s.districtLabel} *
              </span>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                required
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
              />
            </label>
          </div>

          {/* Season Selector */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#202820] block">
              {s.seasonLabel}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['kharif', 'rabi', 'zaid'] as SeasonType[]).map((key) => {
                const active = season === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSeason(key)}
                    className={`text-left rounded-xl p-4 border transition-colors cursor-pointer space-y-1 ${
                      active
                        ? 'bg-[#234B36] text-white border-[#234B36]'
                        : 'bg-[#FFFFFF] text-[#202820] border-[#E8EAE3] hover:border-[#C7CEC0]'
                    }`}
                  >
                    <p className="text-sm font-semibold">{s.seasons[key].title}</p>
                    <p
                      className={`text-xs ${
                        active ? 'text-white/80' : 'text-[#565E55]'
                      }`}
                    >
                      {s.seasons[key].sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#202820]">
                {s.rainfallLabel}
              </span>
              <select
                value={rainfallPattern}
                onChange={(e) => setRainfallPattern(e.target.value as RainfallPattern)}
                className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820]"
              >
                {(['low', 'moderate', 'high', 'erratic'] as RainfallPattern[]).map(
                  (rp) => (
                    <option key={rp} value={rp}>
                      {s.rainfallOptions[rp]}
                    </option>
                  )
                )}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#202820]">
                {s.irrigationLabel}
              </span>
              <select
                value={irrigation}
                onChange={(e) => setIrrigation(e.target.value as IrrigationAvailability)}
                className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820]"
              >
                {(
                  ['rainfed', 'canal_borewell', 'drip_limited'] as IrrigationAvailability[]
                ).map((ir) => (
                  <option key={ir} value={ir}>
                    {s.irrigationOptions[ir]}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <label htmlFor="rec-farm-area" className="text-xs font-medium text-[#202820] block">
                {s.farmAreaLabel}
              </label>
              <div className="flex gap-2">
                <input
                  id="rec-farm-area"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0.1"
                  value={farmArea}
                  onChange={(e) => setFarmArea(e.target.value)}
                  placeholder={s.farmAreaPlaceholder}
                  className="flex-1 min-w-0 min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] tabular-nums"
                />
                <select
                  aria-label="Area unit"
                  value={areaUnit}
                  onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                  className="min-h-[44px] px-2.5 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-xs text-[#202820]"
                >
                  <option value="acres">{s.areaUnitAcres}</option>
                  <option value="hectares">{s.areaUnitHectares}</option>
                </select>
              </div>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#202820]">
              {s.preferencesLabel}
            </span>
            <textarea
              rows={2}
              maxLength={500}
              value={farmerPreferences}
              onChange={(e) => setFarmerPreferences(e.target.value)}
              placeholder={s.preferencesPlaceholder}
              className="w-full px-3.5 py-2.5 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] resize-y focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
            />
          </label>

          {/* Weather context checkbox */}
          <label className="flex items-start gap-2.5 text-xs text-[#202820] cursor-pointer">
            <input
              type="checkbox"
              checked={includeWeather && Boolean(weather)}
              disabled={!weather}
              onChange={(e) => setIncludeWeather(e.target.checked)}
              className="mt-0.5 accent-[#234B36]"
            />
            <span className="space-y-0.5">
              <span className="font-medium inline-flex items-center gap-1.5">
                <CloudSun className="w-3.5 h-3.5 text-[#234B36]" />
                {s.includeWeatherLabel}
              </span>
              <span className="block text-[#565E55]">
                {weather ? s.weatherAttached : s.weatherNotLoaded}
              </span>
            </span>
          </label>
        </section>

        {formError && (
          <div
            role="alert"
            className="bg-[#FDF2F2] border border-[#E8C5C5] rounded-lg px-4 py-3 text-xs sm:text-sm text-[#8A2C2C]"
          >
            <strong className="font-semibold">{s.errorTitle}:</strong> {formError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E8EAE3]">
          <p className="text-xs text-[#565E55]">{s.safetyBannerTitle}</p>
          <button
            type="submit"
            disabled={generating}
            className="min-h-[46px] px-6 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {s.generatingLabel}
              </>
            ) : (
              <>
                <Sprout className="w-4 h-4" />
                {s.generateButton}
              </>
            )}
          </button>
        </div>
      </form>

      {/* Generated / Selected Recommendation Workspace */}
      {result && (
        <section className="space-y-5">
          {/* Action bar + Tabs */}
          <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'cards' as ResultTab, label: s.tabCards, icon: Sprout },
                { key: 'comparison' as ResultTab, label: s.tabComparison, icon: Table2 },
                { key: 'explanation' as ResultTab, label: s.tabExplanation, icon: Info },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#234B36] text-white border-[#234B36]'
                        : 'bg-[#F8F8F4] text-[#202820] border-[#E8EAE3] hover:border-[#C7CEC0]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {viewingSavedId ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#234B36]">
                  <BookmarkCheck className="w-4 h-4" />
                  {s.savedButton}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="min-h-[40px] px-4 py-2 bg-[#FFFFFF] border border-[#234B36] text-[#234B36] hover:bg-[#F3F6F3] text-xs sm:text-sm font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {s.savingButton}
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-4 h-4" />
                      {s.saveButton}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {saveError && (
            <p role="alert" className="text-xs text-[#8A2C2C] px-1">
              {saveError}
            </p>
          )}

          {/* Tab 1: Crop Recommendation Cards */}
          {activeTab === 'cards' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {result.recommendations.map((crop) => {
                const style = SUITABILITY_STYLES[crop.suitability] || SUITABILITY_STYLES.moderate_fit;
                return (
                  <article
                    key={crop.cropName}
                    className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-4 flex flex-col"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-[#E8EAE3] pb-4">
                      <div className="space-y-1">
                        <h3 className="font-display text-2xl font-semibold text-[#202820]">
                          {crop.cropName}
                        </h3>
                        <p className="text-xs text-[#565E55]">
                          {s.seasonLabelCard}: <span className="text-[#202820]">{crop.season}</span> ·{' '}
                          {s.durationLabel}:{' '}
                          <span className="text-[#202820] tabular-nums">{crop.growthDuration}</span>
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${style.text}`}
                      >
                        <span aria-hidden="true" className={`w-2 h-2 rounded-full ${style.dot}`} />
                        {crop.suitabilityLabel || s.suitabilityLabels[crop.suitability]}
                      </span>
                    </div>

                    <div className="space-y-3 text-xs sm:text-sm text-[#565E55] leading-relaxed flex-1">
                      <div>
                        <p className="text-xs font-semibold text-[#202820] mb-0.5">
                          {s.whyItSuitsLabel}
                        </p>
                        <p>{crop.whyItSuits}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="bg-[#F8F8F4] rounded-lg p-3 space-y-0.5">
                          <p className="text-[11px] font-semibold text-[#202820]">
                            {s.soilNotesLabel}
                          </p>
                          <p className="text-xs">{crop.soilConsiderations}</p>
                        </div>
                        <div className="bg-[#F8F8F4] rounded-lg p-3 space-y-0.5">
                          <p className="text-[11px] font-semibold text-[#202820]">
                            {s.waterNotesLabel} ({s.waterNeedLabels[crop.waterNeedLevel]})
                          </p>
                          <p className="text-xs">{crop.waterConsiderations}</p>
                        </div>
                      </div>

                      {crop.cultivationConstraints && (
                        <div>
                          <p className="text-xs font-semibold text-[#202820] mb-0.5">
                            {s.constraintsLabel}
                          </p>
                          <p className="text-xs">{crop.cultivationConstraints}</p>
                        </div>
                      )}

                      {crop.importantRisks.length > 0 && (
                        <div className="border-l-2 border-[#D5A85C] pl-3 space-y-1">
                          <p className="text-xs font-semibold text-[#7D5A1C]">
                            {s.risksLabel}
                          </p>
                          <ul className="space-y-0.5 text-xs list-disc list-inside">
                            {crop.importantRisks.map((risk, idx) => (
                              <li key={idx}>{risk}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {crop.additionalInfoRequired.length > 0 && (
                        <div className="pt-1 border-t border-[#E8EAE3] space-y-1">
                          <p className="text-[11px] font-semibold text-[#202820]">
                            {s.additionalInfoLabel}
                          </p>
                          <ul className="space-y-0.5 text-xs list-disc list-inside">
                            {crop.additionalInfoRequired.map((info, idx) => (
                              <li key={idx}>{info}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Tab 2: Side-by-Side Comparison View */}
          {activeTab === 'comparison' && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E8EAE3]">
                <h3 className="font-display text-xl font-semibold text-[#202820]">
                  {s.comparisonTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs sm:text-sm">
                  <thead className="bg-[#F8F8F4] text-[#565E55] border-b border-[#E8EAE3]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">{s.colCrop}</th>
                      <th className="px-4 py-3 font-semibold">{s.colSuitability}</th>
                      <th className="px-4 py-3 font-semibold">{s.colSeason}</th>
                      <th className="px-4 py-3 font-semibold">{s.colDuration}</th>
                      <th className="px-4 py-3 font-semibold">{s.colWater}</th>
                      <th className="px-4 py-3 font-semibold">{s.colSoil}</th>
                      <th className="px-5 py-3 font-semibold">{s.colMainRisk}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EAE3]">
                    {result.recommendations.map((crop) => {
                      const style =
                        SUITABILITY_STYLES[crop.suitability] || SUITABILITY_STYLES.moderate_fit;
                      return (
                        <tr key={crop.cropName} className="align-top">
                          <td className="px-5 py-4 font-semibold text-[#202820] whitespace-nowrap">
                            {crop.cropName}
                          </td>
                          <td className={`px-4 py-4 font-medium whitespace-nowrap ${style.text}`}>
                            {s.suitabilityLabels[crop.suitability]}
                          </td>
                          <td className="px-4 py-4 text-[#565E55] whitespace-nowrap">
                            {crop.season}
                          </td>
                          <td className="px-4 py-4 text-[#565E55] tabular-nums whitespace-nowrap">
                            {crop.growthDuration}
                          </td>
                          <td className="px-4 py-4 text-[#565E55] whitespace-nowrap">
                            {s.waterNeedLabels[crop.waterNeedLevel]}
                          </td>
                          <td className="px-4 py-4 text-[#565E55] max-w-[220px]">
                            {crop.soilConsiderations}
                          </td>
                          <td className="px-5 py-4 text-[#7D5A1C] max-w-[220px]">
                            {crop.importantRisks[0] || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Explanation Panel & Soil Data Audit */}
          {activeTab === 'explanation' && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-7 space-y-6">
              <div className="border-b border-[#E8EAE3] pb-4">
                <h3 className="font-display text-2xl font-semibold text-[#202820]">
                  {s.explanationTitle}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#202820]">
                    {s.overviewHeading}
                  </h4>
                  <p className="text-sm text-[#565E55] leading-relaxed">
                    {result.overview}
                  </p>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#202820]">
                    {s.climateHeading}
                  </h4>
                  <p className="text-sm text-[#565E55] leading-relaxed">
                    {result.climateAndWeatherNote || '—'}
                  </p>
                </div>
              </div>

              {/* Input Data Provenance Table */}
              <div className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-xl p-5 space-y-3">
                <h4 className="text-xs font-semibold text-[#202820] flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-[#234B36]" />
                  {s.provenanceTitle}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs tabular-nums">
                  <div className="space-y-0.5">
                    <p className="text-[#565E55]">{s.soilTypeLabel}</p>
                    <p className="font-medium text-[#202820]">{result.inputsSnapshot.soilType}</p>
                    <p>{renderProvenanceLabel(result.dataProvenance.soilType)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[#565E55]">pH</p>
                    <p className="font-medium text-[#202820]">
                      {result.inputsSnapshot.ph.value !== null
                        ? result.inputsSnapshot.ph.value
                        : '—'}
                    </p>
                    <p>{renderProvenanceLabel(result.dataProvenance.ph)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[#565E55]">N (kg/ha)</p>
                    <p className="font-medium text-[#202820]">
                      {result.inputsSnapshot.nitrogenKgHa.value !== null
                        ? result.inputsSnapshot.nitrogenKgHa.value
                        : '—'}
                    </p>
                    <p>{renderProvenanceLabel(result.dataProvenance.nitrogen)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[#565E55]">P (kg/ha)</p>
                    <p className="font-medium text-[#202820]">
                      {result.inputsSnapshot.phosphorusKgHa.value !== null
                        ? result.inputsSnapshot.phosphorusKgHa.value
                        : '—'}
                    </p>
                    <p>{renderProvenanceLabel(result.dataProvenance.phosphorus)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[#565E55]">K (kg/ha)</p>
                    <p className="font-medium text-[#202820]">
                      {result.inputsSnapshot.potassiumKgHa.value !== null
                        ? result.inputsSnapshot.potassiumKgHa.value
                        : '—'}
                    </p>
                    <p>{renderProvenanceLabel(result.dataProvenance.potassium)}</p>
                  </div>
                </div>
                <p className="text-xs text-[#565E55] pt-2 border-t border-[#E8EAE3] leading-relaxed">
                  <strong className="text-[#202820]">{s.soilAuditHeading}:</strong>{' '}
                  {result.soilDataNote}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#202820]">
                  {s.missingInfoHeading}
                </h4>
                {result.missingInfoSummary.length > 0 ? (
                  <ul className="space-y-1 text-xs sm:text-sm text-[#565E55] list-disc list-inside">
                    {result.missingInfoSummary.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#234B36] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {s.noMissingInfo}
                  </p>
                )}
              </div>

              <div className="bg-[#FDF9F0] border border-[#E5CFA0] rounded-lg px-4 py-3 text-xs text-[#7D5A1C] leading-relaxed">
                {result.safetyDisclaimer || s.safetyBannerBody}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Saved Recommendations History */}
      <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E8EAE3] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#202820] inline-flex items-center gap-2">
              <History className="w-4 h-4 text-[#234B36]" />
              {s.historyTitle}
            </h2>
            <p className="text-xs text-[#565E55] mt-0.5">{s.historySubtitle}</p>
          </div>
          {history.length > 0 && (
            <span className="text-xs text-[#565E55] tabular-nums">
              {s.historyCountLabel}:{' '}
              <strong className="font-semibold text-[#202820]">{history.length}</strong>
            </span>
          )}
        </div>

        {schemaMissing && (
          <div className="px-6 py-4 bg-[#FDF9F0] text-xs text-[#7D5A1C]">
            {s.historySchemaMissing}
          </div>
        )}

        {historyError && (
          <div role="alert" className="px-6 py-4 text-xs text-[#8A2C2C]">
            {historyError}
          </div>
        )}

        {historyLoading ? (
          <div className="p-6 flex items-center gap-2 text-xs text-[#565E55]">
            <Loader2 className="w-4 h-4 animate-spin" />
            {s.historyLoading}
          </div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[#202820]">
              {s.historyEmptyTitle}
            </p>
            <p className="text-xs text-[#565E55] max-w-md mx-auto">
              {s.historyEmptyBody}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E8EAE3]">
            {history.map((rec) => {
              const count =
                rec.advisory_result?.recommendations?.length ||
                rec.advisory_result?.recommendedCrops?.length ||
                0;
              return (
                <li key={rec.id}>
                  <button
                    type="button"
                    onClick={() => openSavedRecord(rec)}
                    className="w-full px-6 py-4 text-left hover:bg-[#F8F8F4]/70 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-semibold text-[#202820] truncate">
                        {rec.district_label} · {rec.season.toUpperCase()}
                      </p>
                      <p className="text-xs text-[#565E55]">
                        {rec.soil_type} · {s.irrigationOptions[rec.water_source] || rec.water_source} ·{' '}
                        <span className="tabular-nums">
                          {count} {s.historyCropsCount}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span className="text-[#565E55] tabular-nums">
                        {formatDate(rec.created_at)}
                      </span>
                      <span className="text-[#234B36] font-medium">
                        {s.historyOpenButton} →
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </motion.div>
  );
}
