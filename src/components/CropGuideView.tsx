import { FormEvent, useState } from 'react';
import { motion } from 'framer-motion';
import { Sprout } from 'lucide-react';
import {
  CropGuidanceResult,
  DistrictOption,
  Language,
  WeatherResponse,
} from '../types';
import { TranslationDict } from '../i18n/translations';
import { FARMING_DISTRICTS, SOIL_TYPES } from '../data/districts';
import { formatWeatherSummaryForAI } from '../lib/weatherCodes';

interface CropGuideViewProps {
  t: TranslationDict;
  language: Language;
  selectedDistrict: DistrictOption;
  weather: WeatherResponse | null;
  locationLabel: string;
}

export function CropGuideView({
  t,
  language,
  selectedDistrict,
  weather,
  locationLabel,
}: CropGuideViewProps) {
  const [districtId, setDistrictId] = useState(selectedDistrict.id);
  const [soilId, setSoilId] = useState('black_cotton');
  const [season, setSeason] = useState<'kharif' | 'rabi' | 'zaid'>('kharif');
  const [waterSource, setWaterSource] = useState<
    'rainfed' | 'canal_borewell' | 'drip_limited'
  >('rainfed');
  const [farmSizeAcres, setFarmSizeAcres] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CropGuidanceResult | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const district =
      FARMING_DISTRICTS.find((d) => d.id === districtId) ?? selectedDistrict;
    const soil = SOIL_TYPES.find((s) => s.id === soilId) ?? SOIL_TYPES[0];
    const districtLabel =
      language === 'te'
        ? `${district.nameTe}, ${district.stateTe}`
        : `${district.nameEn}, ${district.stateEn}`;

    const weatherSummary =
      weather && district.id === selectedDistrict.id
        ? formatWeatherSummaryForAI(weather, locationLabel)
        : undefined;

    try {
      const res = await fetch('/api/crop-guidance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          districtLabel,
          soilType: soil.en,
          season,
          waterSource,
          farmSizeAcres: farmSizeAcres.trim() || undefined,
          weatherSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || t.guide.errorTitle);
        return;
      }
      setResult(data as CropGuidanceResult);
    } catch {
      setError(t.guide.errorTitle);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="py-8 sm:py-12 space-y-8 pb-16"
    >
      <div className="space-y-2 border-b border-[#E8EAE3] pb-6 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820] tracking-tight">
          {t.guide.title}
        </h1>
        <p className="text-sm sm:text-base text-[#565E55]">{t.guide.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-5"
        >
          <div>
            <label
              htmlFor="guide-district"
              className="block text-xs font-medium text-[#565E55] mb-1.5"
            >
              {t.guide.districtLabel}
            </label>
            <select
              id="guide-district"
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
            >
              {FARMING_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {language === 'te'
                    ? `${d.nameTe} (${d.stateTe})`
                    : `${d.nameEn}, ${d.stateEn}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="guide-soil"
              className="block text-xs font-medium text-[#565E55] mb-1.5"
            >
              {t.guide.soilLabel}
            </label>
            <select
              id="guide-soil"
              value={soilId}
              onChange={(e) => setSoilId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
            >
              {SOIL_TYPES.filter((s) => s.id !== 'unsure').map((s) => (
                <option key={s.id} value={s.id}>
                  {language === 'te' ? s.te : s.en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#565E55] mb-1.5">
              {t.guide.seasonLabel}
            </span>
            <div className="grid grid-cols-1 gap-1.5 p-1 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg">
              {(['kharif', 'rabi', 'zaid'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeason(s)}
                  className={`min-h-[40px] px-3 py-2 text-sm font-medium rounded-md text-left transition-colors cursor-pointer ${
                    season === s
                      ? 'bg-[#234B36] text-white'
                      : 'text-[#565E55] hover:text-[#202820]'
                  }`}
                >
                  {t.guide.seasons[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="guide-water"
              className="block text-xs font-medium text-[#565E55] mb-1.5"
            >
              {t.guide.waterLabel}
            </label>
            <select
              id="guide-water"
              value={waterSource}
              onChange={(e) =>
                setWaterSource(
                  e.target.value as 'rainfed' | 'canal_borewell' | 'drip_limited'
                )
              }
              className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
            >
              {(['rainfed', 'canal_borewell', 'drip_limited'] as const).map(
                (w) => (
                  <option key={w} value={w}>
                    {t.guide.waterSources[w]}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="guide-size"
              className="block text-xs font-medium text-[#565E55] mb-1.5"
            >
              {t.guide.farmSizeLabel}
            </label>
            <input
              id="guide-size"
              type="text"
              inputMode="decimal"
              value={farmSizeAcres}
              onChange={(e) => setFarmSizeAcres(e.target.value)}
              placeholder={t.guide.farmSizePlaceholder}
              maxLength={20}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820] placeholder:text-[#777F76]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] px-5 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? t.guide.loading : t.guide.submitButton}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          {loading && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-4">
              <p className="text-sm font-medium text-[#234B36]">
                {t.guide.loading}
              </p>
              <div className="h-6 w-1/2 bg-[#E8EAE3] rounded animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="h-40 bg-[#E8EAE3]/70 rounded-xl animate-pulse" />
                <div className="h-40 bg-[#E8EAE3]/70 rounded-xl animate-pulse" />
              </div>
            </div>
          )}

          {!loading && error && (
            <div
              role="alert"
              className="bg-[#FFFFFF] border border-[#D4A5A5] rounded-xl p-6 space-y-1.5"
            >
              <h2 className="text-base font-semibold text-[#8A2C2C]">
                {t.guide.errorTitle}
              </h2>
              <p className="text-sm text-[#565E55]">{error}</p>
            </div>
          )}

          {!loading && !error && !result && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-10 text-center space-y-3">
              <Sprout
                className="w-8 h-8 text-[#719477] mx-auto"
                strokeWidth={1.6}
              />
              <h2 className="font-display text-xl font-semibold text-[#202820]">
                {t.guide.emptyTitle}
              </h2>
              <p className="text-sm text-[#565E55] max-w-md mx-auto leading-relaxed">
                {t.guide.emptyBody}
              </p>
            </div>
          )}

          {!loading && result && (
            <div className="space-y-6">
              <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-7 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#202820]">
                  {t.guide.overviewTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#565E55] leading-relaxed">
                  {result.seasonalOverview}
                </p>
                {result.weatherNote && (
                  <p className="text-xs text-[#565E55] pt-2 border-t border-[#E8EAE3]">
                    <strong className="text-[#202820] font-medium">
                      {t.guide.weatherNoteTitle}:{' '}
                    </strong>
                    {result.weatherNote}
                  </p>
                )}
              </section>

              <section className="space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#202820]">
                  {t.guide.cropsTitle}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.recommendedCrops.map((crop, idx) => (
                    <article
                      key={idx}
                      className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-3"
                    >
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-semibold text-[#234B36]">
                          {crop.cropName}
                        </h3>
                        <p className="text-xs text-[#565E55]">
                          {crop.durationRange} ·{' '}
                          {t.guide.waterLevels[crop.waterNeed]}
                        </p>
                      </div>
                      <p className="text-sm text-[#202820] leading-relaxed">
                        {crop.whyItFits}
                      </p>
                      <div className="border-t border-[#E8EAE3] pt-3 space-y-2 text-xs text-[#565E55]">
                        <p>
                          <strong className="text-[#202820] font-medium">
                            {t.guide.soilPrepLabel}:{' '}
                          </strong>
                          {crop.soilPrepNote}
                        </p>
                        <p>
                          <strong className="text-[#202820] font-medium">
                            {t.guide.watchoutsLabel}:{' '}
                          </strong>
                          {crop.keyWatchouts}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6">
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-[#202820]">
                    {t.guide.soilHealthTitle}
                  </h2>
                  <ul className="space-y-2 text-sm text-[#565E55]">
                    {result.soilHealthTips.map((tip, i) => (
                      <li key={i} className="leading-relaxed">
                        — {tip}
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold text-[#202820]">
                    {t.guide.nextStepsTitle}
                  </h2>
                  <ul className="space-y-2 text-sm text-[#565E55]">
                    {result.nextSteps.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        — {step}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-xl px-5 py-4 text-sm text-[#565E55]">
                <strong className="text-[#202820] font-medium">
                  {t.guide.safetyReminderTitle}:{' '}
                </strong>
                {result.safetyReminder}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
