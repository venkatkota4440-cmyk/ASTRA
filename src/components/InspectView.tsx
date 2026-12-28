import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, RefreshCw, ShieldAlert, Trash2, Upload } from 'lucide-react';
import {
  CropInspectionResult,
  DistrictOption,
  Language,
  WeatherResponse,
} from '../types';
import { TranslationDict } from '../i18n/translations';
import { FARMING_DISTRICTS, GROWTH_STAGES, SOIL_TYPES } from '../data/districts';
import { formatWeatherSummaryForAI } from '../lib/weatherCodes';

interface InspectViewProps {
  t: TranslationDict;
  language: Language;
  selectedDistrict: DistrictOption;
  weather: WeatherResponse | null;
  locationLabel: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_BYTES = 5 * 1024 * 1024;

type AllowedMime = (typeof ALLOWED_TYPES)[number];

export function InspectView({
  t,
  language,
  selectedDistrict,
  weather,
  locationLabel,
}: InspectViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<AllowedMime | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [cropName, setCropName] = useState('');
  const [districtId, setDistrictId] = useState(selectedDistrict.id);
  const [soilId, setSoilId] = useState('unsure');
  const [stageId, setStageId] = useState('unsure');
  const [farmerNotes, setFarmerNotes] = useState('');
  const [includeWeather, setIncludeWeather] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CropInspectionResult | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type as AllowedMime)) {
      setFileError(t.inspect.invalidFileType);
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileError(t.inspect.fileTooLarge);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setFileError(t.inspect.errorFallback);
        return;
      }
      setPreviewUrl(dataUrl);
      setImageBase64(dataUrl);
      setMimeType(file.type as AllowedMime);
      setResult(null);
    };
    reader.onerror = () => setFileError(t.inspect.errorFallback);
    reader.readAsDataURL(file);
  };

  const onFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const clearPhoto = () => {
    setPreviewUrl(null);
    setImageBase64(null);
    setMimeType(null);
    setFileError(null);
    setResult(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!imageBase64 || !mimeType) {
      setFileError(t.inspect.uploadTitle);
      return;
    }

    setSubmitting(true);
    setError(null);

    const chosenDistrict =
      FARMING_DISTRICTS.find((d) => d.id === districtId) ?? selectedDistrict;
    const chosenSoil = SOIL_TYPES.find((s) => s.id === soilId);
    const chosenStage = GROWTH_STAGES.find((s) => s.id === stageId);

    const locText =
      language === 'te'
        ? `${chosenDistrict.nameTe}, ${chosenDistrict.stateTe}`
        : `${chosenDistrict.nameEn}, ${chosenDistrict.stateEn}`;

    const weatherSummary =
      includeWeather && weather
        ? formatWeatherSummaryForAI(weather, locationLabel)
        : undefined;

    try {
      const res = await fetch('/api/inspect-crop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          language,
          cropName: cropName.trim() || undefined,
          locationLabel: locText,
          soilType: chosenSoil ? chosenSoil.en : undefined,
          growthStage: chosenStage ? chosenStage.en : undefined,
          farmerNotes: farmerNotes.trim() || undefined,
          weatherSummary,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || t.inspect.errorFallback);
        return;
      }
      setResult(data as CropInspectionResult);
    } catch {
      setError(t.inspect.errorFallback);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="py-8 sm:py-12 space-y-8 pb-16"
    >
      {/* Header */}
      <div className="space-y-3 border-b border-[#E8EAE3] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820] tracking-tight">
          {t.inspect.title}
        </h1>
        <p className="text-sm sm:text-base text-[#565E55] max-w-2xl">
          {t.inspect.subtitle}
        </p>
      </div>

      {/* Agricultural Safety Notice (uniform hairline border, no thick left bar) */}
      <div className="bg-[#FFFFFF] border border-[#D5A85C] rounded-xl p-4 sm:p-5 flex items-start gap-3.5">
        <ShieldAlert className="w-5 h-5 text-[#9A6F26] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#202820]">
            {t.inspect.safetyBannerTitle}
          </p>
          <p className="text-sm text-[#565E55] leading-relaxed">
            {t.inspect.safetyBannerBody}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-5"
        >
          {/* Hidden File Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={onFileInputChange}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={onFileInputChange}
          />

          {/* Photo Upload Area */}
          {!previewUrl ? (
            <div className="border border-dashed border-[#C8CEBE] rounded-xl p-6 bg-[#F8F8F4] text-center space-y-4">
              <div className="w-11 h-11 rounded-full bg-[#E8EAE3] text-[#234B36] flex items-center justify-center mx-auto">
                <Upload className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#202820]">
                  {t.inspect.uploadTitle}
                </p>
                <p className="text-xs text-[#565E55]">{t.inspect.uploadHint}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  {t.inspect.choosePhoto}
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  {t.inspect.takePhoto}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#E8EAE3] border border-[#E8EAE3]">
                <img
                  src={previewUrl}
                  alt="Selected crop leaf for inspection"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#234B36] border border-[#D4D9CD] rounded-lg hover:bg-[#EFF1EA] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t.inspect.changePhoto}
                </button>
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#565E55] hover:text-[#9A2E2E] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.inspect.removePhoto}
                </button>
              </div>
            </div>
          )}

          {fileError && (
            <p role="alert" className="text-xs font-medium text-[#9A2E2E]">
              {fileError}
            </p>
          )}

          {/* Optional Crop Context Fields */}
          <div className="space-y-4 pt-2 border-t border-[#E8EAE3]">
            <div>
              <label
                htmlFor="inspect-crop"
                className="block text-xs font-medium text-[#565E55] mb-1.5"
              >
                {t.inspect.cropNameLabel}
              </label>
              <input
                id="inspect-crop"
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder={t.inspect.cropNamePlaceholder}
                maxLength={120}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820] placeholder:text-[#777F76]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="inspect-district"
                  className="block text-xs font-medium text-[#565E55] mb-1.5"
                >
                  {t.inspect.districtLabel}
                </label>
                <select
                  id="inspect-district"
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
                >
                  {FARMING_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {language === 'te' ? d.nameTe : d.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="inspect-stage"
                  className="block text-xs font-medium text-[#565E55] mb-1.5"
                >
                  {t.inspect.stageLabel}
                </label>
                <select
                  id="inspect-stage"
                  value={stageId}
                  onChange={(e) => setStageId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
                >
                  {GROWTH_STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {language === 'te' ? s.te : s.en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="inspect-soil"
                className="block text-xs font-medium text-[#565E55] mb-1.5"
              >
                {t.inspect.soilLabel}
              </label>
              <select
                id="inspect-soil"
                value={soilId}
                onChange={(e) => setSoilId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {language === 'te' ? s.te : s.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="inspect-notes"
                className="block text-xs font-medium text-[#565E55] mb-1.5"
              >
                {t.inspect.notesLabel}
              </label>
              <textarea
                id="inspect-notes"
                rows={3}
                value={farmerNotes}
                onChange={(e) => setFarmerNotes(e.target.value)}
                placeholder={t.inspect.notesPlaceholder}
                maxLength={800}
                className="w-full px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820] placeholder:text-[#777F76] resize-none"
              />
            </div>

            {weather && (
              <label className="flex items-start gap-2.5 text-xs text-[#565E55] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeWeather}
                  onChange={(e) => setIncludeWeather(e.target.checked)}
                  className="mt-0.5 accent-[#234B36] w-4 h-4 shrink-0"
                />
                <span>
                  {t.inspect.includeWeather} ({locationLabel},{' '}
                  {Math.round(weather.current.temperatureC)}°C)
                </span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !previewUrl}
            className="w-full min-h-[48px] px-5 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? t.inspect.analyzing : t.inspect.submitButton}
          </button>
        </form>

        {/* Results Column */}
        <div className="lg:col-span-7 space-y-6">
          {submitting && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#234B36]">
                  {t.inspect.analyzing}
                </p>
                <p className="text-xs text-[#565E55]">{t.inspect.analyzingHint}</p>
              </div>
              <div className="h-5 w-2/3 bg-[#E8EAE3] rounded animate-pulse" />
              <div className="h-24 w-full bg-[#E8EAE3]/70 rounded-lg animate-pulse" />
              <div className="h-32 w-full bg-[#E8EAE3]/60 rounded-lg animate-pulse" />
            </div>
          )}

          {!submitting && error && (
            <div
              role="alert"
              className="bg-[#FFFFFF] border border-[#D4A5A5] rounded-xl p-6 space-y-2"
            >
              <h2 className="text-base font-semibold text-[#8A2C2C]">
                {t.inspect.errorTitle}
              </h2>
              <p className="text-sm text-[#565E55]">{error}</p>
            </div>
          )}

          {!submitting && !error && !result && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-8 sm:p-10 space-y-4">
              <p className="font-display text-xl font-semibold text-[#202820]">
                {language === 'te'
                  ? 'స్పష్టమైన ఫోటో మంచి పరిశీలనకు సహాయపడుతుంది'
                  : 'Tips for a helpful leaf photo'}
              </p>
              <ul className="divide-y divide-[#E8EAE3] text-sm text-[#565E55]">
                {(language === 'te'
                  ? [
                      'ప్రభావితమైన ఆకును పగటి వెలుతురులో ఫోటో తీయండి, నీడ పడకుండా చూసుకోండి.',
                      'సమస్య కనిపిస్తున్న భాగం దగ్గరగా మరియు స్పష్టంగా ఉండేలా తీయండి.',
                      'వీలైతే మీ పంట పేరు మరియు నేల రకాన్ని నమోదు చేయండి.',
                    ]
                  : [
                      'Take the photo in natural morning or indirect daylight without harsh shadows.',
                      'Keep the affected leaf or stem in sharp focus against a simple background.',
                      'Add crop name, growth stage, and soil type so the notes fit your field.',
                    ]
                ).map((tip, i) => (
                  <li key={i} className="py-3.5 flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[#234B36] shrink-0">
                      0{i + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!submitting && result && (
            <article className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-7">
              {/* Unboxed Metadata Header */}
              <div className="space-y-3 border-b border-[#E8EAE3] pb-5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#565E55]">
                  <span className="font-medium text-[#234B36]">
                    {t.inspect.resultEyebrow}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t.inspect.possibleOnlyLabel}</span>
                </div>
                <p className="font-display text-xl sm:text-2xl font-semibold text-[#202820] leading-snug">
                  {result.overallSummary}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#565E55] pt-1">
                  <span>
                    {t.inspect.imageQualityLabel}:{' '}
                    <strong className="text-[#202820] font-medium">
                      {t.inspect.qualityLabels[result.imageQuality]}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.inspect.severityLabel}:{' '}
                    <strong className="text-[#202820] font-medium">
                      {t.inspect.severityLabels[result.severityEstimate]}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Uncertainty Explanation */}
              <section className="space-y-1.5">
                <h2 className="text-sm font-semibold text-[#202820]">
                  {t.inspect.uncertaintyTitle}
                </h2>
                <p className="text-sm text-[#565E55] leading-relaxed">
                  {result.uncertaintyExplanation}
                </p>
                {result.imageQualityNote && (
                  <p className="text-xs text-[#565E55] pt-1">
                    {result.imageQualityNote}
                  </p>
                )}
              </section>

              {/* Possible Conditions */}
              {result.possibleConditions.length > 0 && (
                <section className="space-y-3 border-t border-[#E8EAE3] pt-6">
                  <h2 className="text-sm font-semibold text-[#202820]">
                    {t.inspect.possibleConditionsTitle}
                  </h2>
                  <div className="divide-y divide-[#E8EAE3]">
                    {result.possibleConditions.map((cond, idx) => (
                      <div key={idx} className="py-4 first:pt-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-base font-semibold text-[#234B36]">
                            {cond.name}
                          </h3>
                          <span className="text-xs text-[#565E55]">
                            {t.inspect.likelihoodLabels[cond.likelihood]}
                          </span>
                        </div>
                        <p className="text-sm text-[#202820]">
                          <span className="text-[#565E55]">
                            {t.inspect.visibleSignsLabel}:{' '}
                          </span>
                          {cond.visibleSigns}
                        </p>
                        <p className="text-sm text-[#565E55] leading-relaxed">
                          <span className="text-[#202820] font-medium">
                            {t.inspect.whyPossibleLabel}:{' '}
                          </span>
                          {cond.reasoning}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Follow-Up Questions */}
              {result.followUpQuestions.length > 0 && (
                <section className="space-y-2 border-t border-[#E8EAE3] pt-6">
                  <h2 className="text-sm font-semibold text-[#202820]">
                    {t.inspect.followUpTitle}
                  </h2>
                  <ul className="space-y-2 text-sm text-[#565E55]">
                    {result.followUpQuestions.map((q, i) => (
                      <li key={i} className="flex items-baseline gap-3">
                        <span className="font-mono text-xs text-[#719477] shrink-0">
                          0{i + 1}
                        </span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Safe Actions & Preventive Care */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#E8EAE3] pt-6">
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-[#202820]">
                    {t.inspect.safeActionsTitle}
                  </h2>
                  <ul className="space-y-2 text-sm text-[#565E55]">
                    {result.immediateSafeActions.map((item, i) => (
                      <li key={i} className="leading-relaxed">
                        — {item}
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-[#202820]">
                    {t.inspect.preventiveTitle}
                  </h2>
                  <ul className="space-y-2 text-sm text-[#565E55]">
                    {result.culturalAndPreventiveCare.map((item, i) => (
                      <li key={i} className="leading-relaxed">
                        — {item}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Chemical Safety & Officer Guidance */}
              <section className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg p-5 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-[#202820]">
                    {t.inspect.chemicalSafetyTitle}
                  </h2>
                  <p className="text-sm text-[#565E55] leading-relaxed">
                    {result.chemicalSafetyGuidance}
                  </p>
                </div>
                <div className="border-t border-[#E8EAE3] pt-3 space-y-1">
                  <h2 className="text-sm font-semibold text-[#234B36]">
                    {t.inspect.officerTitle}
                  </h2>
                  <p className="text-sm text-[#565E55] leading-relaxed">
                    {result.whenToContactOfficer}
                  </p>
                  <p className="text-xs text-[#202820] font-medium pt-1">
                    {result.recommendedSpecialist}
                  </p>
                </div>
              </section>

              {result.weatherContextNote && (
                <section className="border-t border-[#E8EAE3] pt-4 space-y-1">
                  <h2 className="text-xs font-medium text-[#565E55]">
                    {t.inspect.weatherContextTitle}
                  </h2>
                  <p className="text-sm text-[#565E55]">
                    {result.weatherContextNote}
                  </p>
                </section>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="min-h-[44px] px-5 py-2.5 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] cursor-pointer transition-colors"
                >
                  {t.inspect.startNew}
                </button>
              </div>
            </article>
          )}
        </div>
      </div>
    </motion.div>
  );
}
