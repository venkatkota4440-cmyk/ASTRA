import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  Info,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react';
import {
  DistrictOption,
  Language,
  WeatherAdvisoryResponse,
  WeatherResponse,
} from '../types';
import { FieldCropRecord } from '../types/onboarding';
import { TranslationDict } from '../i18n/translations';
import { WEATHER_STRINGS } from '../i18n/weatherTranslations';
import { FARMING_DISTRICTS } from '../data/districts';
import {
  CROP_GROWTH_STAGES,
  CROP_SUGGESTIONS,
  findLabel,
} from '../data/indianFarming';
import { getWeatherDescription } from '../lib/weatherCodes';
import { WeatherCharts } from './weather/WeatherCharts';

interface WeatherViewProps {
  t: TranslationDict;
  language: Language;
  selectedDistrict: DistrictOption;
  usingGps: boolean;
  coordsSource?: 'saved' | 'gps' | 'manual';
  coords?: { lat: number; lon: number };
  crops?: FieldCropRecord[];
  locationLabel?: string;
  locatingGps: boolean;
  gpsNotice: string | null;
  weather: WeatherResponse | null;
  loading: boolean;
  error: string | null;
  onSelectDistrict: (district: DistrictOption) => void;
  onApplyManualCoords?: (lat: number, lon: number) => void;
  onUseGps: () => void;
  onRefresh: () => void;
}

function WeatherConditionIcon({
  code,
  className = 'w-5 h-5',
}: {
  code: number;
  className?: string;
}) {
  if (code >= 95) return <CloudLightning className={className} strokeWidth={1.6} />;
  if (code >= 61 && code <= 82) return <CloudRain className={className} strokeWidth={1.6} />;
  if (code >= 51 && code <= 55) return <CloudDrizzle className={className} strokeWidth={1.6} />;
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return code === 2 ? (
      <CloudSun className={className} strokeWidth={1.6} />
    ) : (
      <Cloud className={className} strokeWidth={1.6} />
    );
  }
  return <Sun className={className} strokeWidth={1.6} />;
}

export function WeatherView({
  t,
  language,
  selectedDistrict,
  usingGps,
  coordsSource = usingGps ? 'gps' : 'manual',
  coords,
  crops = [],
  locationLabel,
  locatingGps,
  gpsNotice,
  weather,
  loading,
  error,
  onSelectDistrict,
  onApplyManualCoords,
  onUseGps,
  onRefresh,
}: WeatherViewProps) {
  const s = WEATHER_STRINGS[language];

  const activeLat = coords?.lat ?? weather?.latitude ?? selectedDistrict.latitude;
  const activeLon = coords?.lon ?? weather?.longitude ?? selectedDistrict.longitude;

  const firstCrop = crops[0];
  const [selectedCrop, setSelectedCrop] = useState<string>(
    firstCrop?.crop_name || ''
  );
  const [selectedStage, setSelectedStage] = useState<string>(
    firstCrop?.growth_stage || ''
  );

  // Sync default crop when saved farmer crops finish loading
  useEffect(() => {
    if (!selectedCrop && crops.length > 0) {
      setSelectedCrop(crops[0].crop_name);
      setSelectedStage(crops[0].growth_stage || '');
    }
  }, [crops, selectedCrop]);

  const [showManualCoords, setShowManualCoords] = useState(false);
  const [manualLat, setManualLat] = useState(activeLat.toFixed(4));
  const [manualLon, setManualLon] = useState(activeLon.toFixed(4));
  const [manualError, setManualError] = useState<string | null>(null);

  const [advisoryData, setAdvisoryData] =
    useState<WeatherAdvisoryResponse | null>(null);
  const [advisoryLoading, setAdvisoryLoading] = useState(false);
  const [advisoryError, setAdvisoryError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const resolvedLocation =
    locationLabel ||
    (usingGps
      ? `${activeLat.toFixed(2)}°N, ${activeLon.toFixed(2)}°E`
      : language === 'te'
      ? `${selectedDistrict.nameTe}, ${selectedDistrict.stateTe}`
      : `${selectedDistrict.nameEn}, ${selectedDistrict.stateEn}`);

  const stageLabelForApi = selectedStage
    ? findLabel(CROP_GROWTH_STAGES, selectedStage, language === 'te' ? 'te' : 'en')
    : '';

  const advisoryAbortRef = useRef<AbortController | null>(null);

  const fetchAdvisory = useCallback(
    async (opts?: { includeAi?: boolean; refresh?: boolean }) => {
      const wantsAi = Boolean(opts?.includeAi);
      advisoryAbortRef.current?.abort();
      const controller = new AbortController();
      advisoryAbortRef.current = controller;

      if (wantsAi) {
        setAiLoading(true);
      } else {
        setAdvisoryLoading(true);
        setAdvisoryError(null);
      }

      try {
        const params = new URLSearchParams({
          lat: activeLat.toFixed(4),
          lon: activeLon.toFixed(4),
          lang: language,
          location: resolvedLocation,
          includeAi: wantsAi ? '1' : '0',
        });
        if (selectedCrop.trim()) params.set('crop', selectedCrop.trim());
        if (stageLabelForApi) params.set('stage', stageLabelForApi);
        if (opts?.refresh) params.set('refresh', '1');

        const res = await fetch(`/api/v1/weather/advisory?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) {
          setAdvisoryError(data?.error || s.errorTitle);
          return;
        }
        setAdvisoryData(data as WeatherAdvisoryResponse);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setAdvisoryError(s.errorTitle);
      } finally {
        if (advisoryAbortRef.current === controller) {
          setAdvisoryLoading(false);
          setAiLoading(false);
        }
      }
    },
    [
      activeLat,
      activeLon,
      language,
      resolvedLocation,
      selectedCrop,
      stageLabelForApi,
      s.errorTitle,
    ]
  );

  useEffect(() => {
    return () => {
      advisoryAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    fetchAdvisory({ includeAi: false, refresh: false });
  }, [fetchAdvisory]);

  const handleRefreshAll = () => {
    onRefresh();
    fetchAdvisory({ includeAi: false, refresh: true });
  };

  const handleApplyCoords = (e: FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const lat = Number.parseFloat(manualLat);
    const lon = Number.parseFloat(manualLon);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setManualError(s.invalidCoords);
      return;
    }
    onApplyManualCoords?.(lat, lon);
    setShowManualCoords(false);
  };

  const formatDate = (dateStr: string) => {
    const parsed = new Date(`${dateStr}T00:00:00`);
    return parsed.toLocaleDateString(language === 'te' ? 'te-IN' : 'en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const formatTimestamp = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleString(language === 'te' ? 'te-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Prefer fresh Module 05 advisory snapshot, fall back to base weather prop
  const current = advisoryData?.current ?? weather?.current ?? null;
  const daily = advisoryData?.daily ?? weather?.daily ?? [];
  const hourlyNext24h =
    advisoryData?.hourlyNext24h ?? weather?.hourlyNext24h ?? [];
  const today = daily[0] ?? null;
  const isStale = Boolean(advisoryData?.stale ?? weather?.stale);
  const fetchedAt = advisoryData?.fetchedAt ?? weather?.fetchedAt ?? null;
  const isCached = Boolean(advisoryData?.cached ?? weather?.cached);
  const isInitialLoading = (loading && !current) || (advisoryLoading && !current);
  const combinedError = !current ? error || advisoryError : null;

  const uniqueCropOptions = Array.from(
    new Set([
      ...crops.map((c) => c.crop_name),
      ...CROP_SUGGESTIONS.map((c) => (language === 'te' ? c.te : c.en)),
    ])
  );

  const badgeText =
    coordsSource === 'saved'
      ? s.savedCoordsBadge
      : coordsSource === 'gps'
      ? s.gpsCoordsBadge
      : s.manualCoordsBadge;

  const severityStyle = (severity: 'warning' | 'watch' | 'info') => {
    if (severity === 'warning') {
      return 'bg-[#FDF4F4] border-[#DFB6B6] text-[#7D2626]';
    }
    if (severity === 'watch') {
      return 'bg-[#FDF9F0] border-[#E0C283] text-[#6A4A12]';
    }
    return 'bg-[#EFF5F1] border-[#CBDCCF] text-[#234B36]';
  };

  const priorityBadgeStyle = (priority: 'high' | 'moderate' | 'low') => {
    if (priority === 'high') return 'text-[#8A2C2C] bg-[#FDF4F4] border-[#DFB6B6]';
    if (priority === 'moderate') return 'text-[#6A4A12] bg-[#FDF9F0] border-[#E0C283]';
    return 'text-[#234B36] bg-[#EFF5F1] border-[#CBDCCF]';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8 pb-12"
    >
      {/* Header & Location Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 border-b border-[#E8EAE3] pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#234B36]">
            <MapPin className="w-3.5 h-3.5" />
            <span>{badgeText}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820] tracking-tight">
            {s.pageTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#565E55]">{s.pageSubtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-2.5 shrink-0">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="weather-district"
              className="text-xs font-medium text-[#565E55]"
            >
              {t.weather.selectDistrict}
            </label>
            <select
              id="weather-district"
              value={usingGps ? '__gps__' : selectedDistrict.id}
              onChange={(e) => {
                const match = FARMING_DISTRICTS.find(
                  (d) => d.id === e.target.value
                );
                if (match) onSelectDistrict(match);
              }}
              className="min-h-[42px] px-3 py-2 bg-[#FFFFFF] border border-[#D4D9CD] rounded-lg text-sm text-[#202820] cursor-pointer"
            >
              {usingGps && (
                <option value="__gps__">{resolvedLocation}</option>
              )}
              {FARMING_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {language === 'te'
                    ? `${d.nameTe} (${d.stateTe})`
                    : `${d.nameEn}, ${d.stateEn}`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onUseGps}
              disabled={locatingGps}
              className="min-h-[42px] px-3.5 py-2 bg-[#234B36] text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-[#1B3B2A] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LocateFixed className="w-4 h-4 shrink-0" />
              {locatingGps ? s.locating : s.useGps}
            </button>
            {onApplyManualCoords && (
              <button
                type="button"
                onClick={() => setShowManualCoords((prev) => !prev)}
                className="min-h-[42px] px-3 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#202820] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] whitespace-nowrap cursor-pointer"
              >
                {showManualCoords ? s.hideManual : s.manualToggle}
              </button>
            )}
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={loading || advisoryLoading}
              aria-label={s.refresh}
              className="min-h-[42px] min-w-[42px] px-2.5 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] rounded-lg hover:bg-[#EFF1EA] disabled:opacity-60 inline-flex items-center justify-center cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  loading || advisoryLoading ? 'animate-spin' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Optional Manual Coordinates Form */}
      {showManualCoords && onApplyManualCoords && (
        <form
          onSubmit={handleApplyCoords}
          className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1 space-y-1">
            <label htmlFor="manual-lat" className="text-xs font-medium text-[#565E55]">
              {s.manualLat}
            </label>
            <input
              id="manual-lat"
              type="number"
              step="0.0001"
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm tabular-nums"
            />
          </div>
          <div className="flex-1 space-y-1">
            <label htmlFor="manual-lon" className="text-xs font-medium text-[#565E55]">
              {s.manualLon}
            </label>
            <input
              id="manual-lon"
              type="number"
              step="0.0001"
              value={manualLon}
              onChange={(e) => setManualLon(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer"
          >
            {s.applyCoords}
          </button>
          {manualError && (
            <p role="alert" className="text-xs text-[#8A2C2C] sm:col-span-3">
              {manualError}
            </p>
          )}
        </form>
      )}

      {gpsNotice && (
        <div
          role="status"
          className="bg-[#FFFFFF] border border-[#D5A85C] rounded-lg px-4 py-3 text-xs sm:text-sm text-[#202820]"
        >
          {gpsNotice}
        </div>
      )}

      {/* Stale Data Guard */}
      {isStale && (
        <div
          role="alert"
          className="bg-[#FDF9F0] border border-[#D5A85C] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-[#6A4A12]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">{s.staleTitle}</p>
              <p className="text-xs leading-relaxed">{s.staleBody}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="min-h-[38px] px-4 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] whitespace-nowrap cursor-pointer"
          >
            {s.refresh}
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isInitialLoading && (
        <div className="space-y-6" aria-label={s.loading}>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="col-span-2 h-36 bg-[#E8EAE3]/70 rounded-xl animate-pulse" />
            <div className="h-36 bg-[#E8EAE3]/60 rounded-xl animate-pulse" />
            <div className="h-36 bg-[#E8EAE3]/60 rounded-xl animate-pulse" />
            <div className="h-36 bg-[#E8EAE3]/60 rounded-xl animate-pulse" />
            <div className="h-36 bg-[#E8EAE3]/60 rounded-xl animate-pulse" />
          </div>
          <div className="h-64 bg-[#E8EAE3]/60 rounded-xl animate-pulse" />
        </div>
      )}

      {/* Error State */}
      {!isInitialLoading && combinedError && (
        <div className="bg-[#FFFFFF] border border-[#D4D9CD] rounded-xl p-8 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#202820]">
            {s.errorTitle}
          </h2>
          <p className="text-sm text-[#565E55] max-w-md mx-auto">
            {combinedError}
          </p>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="min-h-[42px] px-5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer"
          >
            {s.errorRetry}
          </button>
        </div>
      )}

      {/* Main Content */}
      {!isInitialLoading && current && (
        <div className="space-y-8">
          {/* 1. Current Weather Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="col-span-2 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#565E55] truncate">
                    {resolvedLocation}
                  </p>
                  <p className="font-display text-5xl font-semibold text-[#202820] tabular-nums mt-1.5">
                    {Math.round(current.temperatureC)}°C
                  </p>
                </div>
                <WeatherConditionIcon
                  code={current.weatherCode}
                  className="w-8 h-8 text-[#D5A85C] shrink-0"
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#565E55]">
                <span className="font-medium text-[#202820]">
                  {getWeatherDescription(current.weatherCode, language)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {s.feelsLike} {Math.round(current.feelsLikeC)}°C
                </span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 flex flex-col justify-between">
              <Droplets className="w-5 h-5 text-[#4E7E8C]" strokeWidth={1.7} />
              <div className="mt-5">
                <p className="text-xs text-[#565E55]">{s.humidity}</p>
                <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums mt-1">
                  {Math.round(current.humidityPercent)}%
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 flex flex-col justify-between">
              <Umbrella className="w-5 h-5 text-[#4E7E8C]" strokeWidth={1.7} />
              <div className="mt-5">
                <p className="text-xs text-[#565E55]">{s.rainProb}</p>
                <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums mt-1">
                  {current.precipitationProbability !== null &&
                  current.precipitationProbability !== undefined
                    ? `${Math.round(current.precipitationProbability)}%`
                    : `${today?.precipitationProbMax ?? 0}%`}
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 flex flex-col justify-between">
              <CloudRain className="w-5 h-5 text-[#719477]" strokeWidth={1.7} />
              <div className="mt-5">
                <p className="text-xs text-[#565E55]">{s.rainfall}</p>
                <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums mt-1">
                  {current.precipitationMm.toFixed(1)}{' '}
                  <span className="text-xs font-sans font-normal text-[#565E55]">
                    mm
                  </span>
                </p>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 flex flex-col justify-between">
              <Wind className="w-5 h-5 text-[#719477]" strokeWidth={1.7} />
              <div className="mt-5">
                <p className="text-xs text-[#565E55]">{s.windSpeed}</p>
                <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums mt-1">
                  {Math.round(current.windSpeedKmh)}{' '}
                  <span className="text-xs font-sans font-normal text-[#565E55]">
                    km/h
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Compact Today Range + Crop Context Bar */}
          <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm">
              <Thermometer className="w-4 h-4 text-[#D5A85C] shrink-0" />
              <span className="text-[#565E55]">{s.dailyRange}:</span>
              <span className="font-semibold text-[#202820] tabular-nums">
                {today
                  ? `${Math.round(today.tempMaxC)}° / ${Math.round(today.tempMinC)}°C`
                  : '—'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <span className="text-xs font-medium text-[#565E55] whitespace-nowrap">
                {s.cropContextTitle}:
              </span>
              <select
                aria-label={s.cropLabel}
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="min-h-[38px] px-3 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-xs text-[#202820] cursor-pointer"
              >
                <option value="">{s.cropPlaceholder}</option>
                {uniqueCropOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                aria-label={s.stageLabel}
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value)}
                className="min-h-[38px] px-3 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-xs text-[#202820] cursor-pointer"
              >
                <option value="">{s.stageAny}</option>
                {CROP_GROWTH_STAGES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {language === 'te' ? st.te : st.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Weather Alerts */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#202820]">
              {s.alertsTitle}
            </h2>
            {advisoryData && advisoryData.alerts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {advisoryData.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    role={alert.severity === 'warning' ? 'alert' : 'status'}
                    className={`border rounded-xl p-4 flex items-start gap-3 ${severityStyle(
                      alert.severity
                    )}`}
                  >
                    {alert.severity === 'info' ? (
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">{alert.title}</p>
                        <span className="text-[11px] opacity-80">
                          · {alert.forecastPeriod}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed opacity-95">
                        {alert.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl px-5 py-4 text-xs text-[#565E55]">
                {s.alertsEmpty}
              </div>
            )}
          </section>

          {/* 3. Interactive Charts (7-Day Temp Range & Rainfall Outlook) */}
          {daily.length > 0 && (
            <WeatherCharts
              daily={daily}
              hourlyNext24h={hourlyNext24h}
              language={language}
              strings={s}
            />
          )}

          {/* 4. Seven-Day Forecast & 5. Farming Activity Advisories */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <section className="xl:col-span-7 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-[#E8EAE3]">
                <h2 className="font-display text-xl font-semibold text-[#202820]">
                  {s.forecastTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8F8F4] text-[#565E55] text-xs">
                    <tr className="border-b border-[#E8EAE3]">
                      <th className="text-left font-medium px-5 py-3">{s.colDate}</th>
                      <th className="text-left font-medium px-4 py-3">{s.colCondition}</th>
                      <th className="text-right font-medium px-4 py-3">{s.colRain}</th>
                      <th className="text-right font-medium px-4 py-3">{s.colWind}</th>
                      <th className="text-right font-medium px-4 py-3">{s.colUv}</th>
                      <th className="text-right font-medium px-5 py-3">{s.colTempRange}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EAE3]">
                    {daily.map((day) => (
                      <tr
                        key={day.date}
                        className="hover:bg-[#F8F8F4]/60 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-medium text-[#202820] whitespace-nowrap">
                          {formatDate(day.date)}
                        </td>
                        <td className="px-4 py-3.5 text-[#565E55] whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <WeatherConditionIcon
                              code={day.weatherCode}
                              className="w-4 h-4 text-[#719477] shrink-0"
                            />
                            {getWeatherDescription(day.weatherCode, language)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-[#202820] whitespace-nowrap">
                          {day.precipitationProbMax}%
                          {day.precipitationSumMm > 0
                            ? ` · ${day.precipitationSumMm.toFixed(1)}mm`
                            : ''}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-[#565E55] whitespace-nowrap">
                          {Math.round(day.windSpeedMaxKmh)} km/h
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-[#565E55] whitespace-nowrap">
                          {Math.round(day.uvIndexMax)}
                        </td>
                        <td className="px-5 py-3.5 text-right tabular-nums font-medium text-[#202820] whitespace-nowrap">
                          {Math.round(day.tempMaxC)}° / {Math.round(day.tempMinC)}°
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. Farming Activity Advisories */}
            <section className="xl:col-span-5 space-y-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#202820]">
                  {s.advisoriesTitle}
                </h2>
                <p className="text-xs text-[#565E55] mt-1">
                  {s.advisoriesSubtitle}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl divide-y divide-[#E8EAE3]">
                {(advisoryData?.advisories ?? []).map((adv) => (
                  <div key={adv.id} className="p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#234B36]">
                        {adv.title}
                      </h3>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 border rounded-full ${priorityBadgeStyle(
                          adv.priority
                        )}`}
                      >
                        {s.priorityLabels[adv.priority]}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#565E55] leading-relaxed">
                      {adv.summary}
                    </p>
                    <p className="text-[11px] font-medium text-[#202820]/80">
                      {adv.actionWindow}
                    </p>
                  </div>
                ))}
                {!advisoryLoading && (advisoryData?.advisories.length ?? 0) === 0 && (
                  <div className="p-5 text-xs text-[#565E55]">
                    {isStale ? s.staleBody : s.loading}
                  </div>
                )}
              </div>

              <div className="bg-[#F3F5EF] border border-[#DCE2D5] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#3C4A3B]">
                <ShieldCheck className="w-4 h-4 text-[#234B36] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{s.diseaseDisclaimer}</p>
              </div>
            </section>
          </div>

          {/* 6. Gemini AI Weather & Crop Implications */}
          <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8EAE3] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#234B36]">
                  <Sparkles className="w-4 h-4" strokeWidth={1.8} />
                  <h2 className="font-display text-xl font-semibold text-[#202820]">
                    {s.aiTitle}
                  </h2>
                </div>
                <p className="text-xs text-[#565E55]">{s.aiSubtitle}</p>
              </div>
              <button
                type="button"
                disabled={aiLoading || isStale}
                onClick={() => fetchAdvisory({ includeAi: true, refresh: false })}
                className="min-h-[40px] px-4 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] disabled:opacity-55 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {aiLoading
                  ? s.aiLoading
                  : advisoryData?.aiExplanation?.available
                  ? s.aiRefresh
                  : s.aiGenerate}
              </button>
            </div>

            {advisoryData?.aiExplanation?.available ? (
              <div className="space-y-5">
                <p className="text-sm text-[#202820] leading-relaxed">
                  {advisoryData.aiExplanation.overview}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#234B36]">
                      {s.aiImplicationsTitle}
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[#565E55] list-disc pl-5">
                      {advisoryData.aiExplanation.cropImplications.map(
                        (item, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {item}
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#234B36]">
                      {s.aiPrecautionsTitle}
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[#565E55] list-disc pl-5">
                      {advisoryData.aiExplanation.precautions.map((item, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="text-xs text-[#565E55] bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg px-4 py-2.5">
                  {advisoryData.aiExplanation.uncertaintyNote}
                </p>
              </div>
            ) : advisoryData?.aiExplanation && !advisoryData.aiExplanation.available ? (
              <p className="text-xs text-[#6A4A12] bg-[#FDF9F0] border border-[#E0C283] rounded-lg px-4 py-3">
                {advisoryData.aiExplanation.uncertaintyNote || s.aiUnavailable}
              </p>
            ) : null}
          </section>

          {/* 7. Last Updated Timestamp & Source Attribution */}
          <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#565E55] pt-2 border-t border-[#E8EAE3]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
              {fetchedAt && (
                <span>
                  {s.lastUpdated}: {formatTimestamp(fetchedAt)}
                </span>
              )}
              <span>·</span>
              <span>
                {s.observedAtLabel}: {current.observedAt.replace('T', ' ')}
              </span>
              <span>·</span>
              <span className="font-medium text-[#234B36]">
                {isCached ? s.cachedLabel : s.liveLabel}
              </span>
            </div>
            <span>{s.sourceAttribution}</span>
          </footer>
        </div>
      )}
    </motion.div>
  );
}
