import { motion } from 'framer-motion';
import { ArrowRight, Droplets, MapPin, Wind } from 'lucide-react';
import { AppView, Language, WeatherResponse } from '../types';
import { TranslationDict } from '../i18n/translations';
import { getWeatherDescription } from '../lib/weatherCodes';
import { AppImage } from './AppImage';

interface HomeViewProps {
  t: TranslationDict;
  language: Language;
  onNavigate: (view: AppView) => void;
  weather: WeatherResponse | null;
  weatherLoading: boolean;
  weatherError: string | null;
  locationLabel: string;
  onRequestLocation: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_paddy_field_1798466090185.jpg';
const INSPECT_IMAGE = '/src/assets/images/inspect_leaf_closeup_1798466092085.jpg';
const WEATHER_IMAGE = '/src/assets/images/weather_monsoon_horizon_1798466091307.jpg';
const CROPS_IMAGE = '/src/assets/images/crops_soil_harvest_1798466094469.jpg';
const FARMER_IMAGE = '/src/assets/images/farmer_field_walk_1798466094737.jpg';

export function HomeView({
  t,
  language,
  onNavigate,
  weather,
  weatherLoading,
  weatherError,
  locationLabel,
  onRequestLocation,
}: HomeViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-20 sm:space-y-24 pb-16"
    >
      {/* Editorial Hero Split */}
      <section className="pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-[#565E55] tracking-wide">
              {t.home.eyebrow}
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.12] tracking-tight font-semibold text-[#202820]">
              {t.home.headline}
            </h1>
            <p className="text-base sm:text-lg text-[#565E55] leading-relaxed max-w-[54ch]">
              {t.home.subheadline}
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('inspect')}
                className="min-h-[48px] px-6 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {t.home.primaryCta}
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="min-h-[48px] px-6 py-3 bg-[#FFFFFF] text-[#234B36] border border-[#D4D9CD] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] active:scale-[0.99] transition-all inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
              >
                {t.home.secondaryCta}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[280px] lg:min-h-[400px] rounded-xl overflow-hidden bg-[#E8EAE3]">
              <AppImage
                src={HERO_IMAGE}
                alt={
                  language === 'te'
                    ? 'ఉదయపు వెలుతురులో పచ్చని వరి పొలాలు'
                    : 'Lush Indian rice paddy fields at sunrise'
                }
                fallbackTitle="PantaMitra AI"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Live Open-Meteo Weather Summary Strip */}
        <div className="mt-8 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-[#565E55]">
                <span>{t.home.liveWeatherLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#202820] font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#234B36]" />
                  {locationLabel}
                </span>
              </div>

              {weatherLoading ? (
                <div className="h-7 w-48 bg-[#E8EAE3] rounded animate-pulse mt-1" />
              ) : weather ? (
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-0.5">
                  <span className="font-display text-3xl font-semibold text-[#202820] tabular-nums">
                    {Math.round(weather.current.temperatureC)}°C
                  </span>
                  <span className="text-sm text-[#565E55]">
                    {getWeatherDescription(weather.current.weatherCode, language)}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-[#565E55] pt-1">
                  {weatherError || t.home.weatherUnavailable}
                </p>
              )}
            </div>

            {weather && !weatherLoading && (
              <div className="grid grid-cols-3 gap-6 md:gap-8 text-sm border-t md:border-t-0 md:border-l border-[#E8EAE3] pt-4 md:pt-0 md:pl-8">
                <div>
                  <span className="flex items-center gap-1.5 text-xs text-[#565E55]">
                    <Droplets className="w-3.5 h-3.5 text-[#719477]" />
                    {t.weather.humidity}
                  </span>
                  <span className="block font-semibold text-[#202820] tabular-nums mt-0.5">
                    {Math.round(weather.current.humidityPercent)}%
                  </span>
                </div>
                <div>
                  <span className="flex items-center gap-1.5 text-xs text-[#565E55]">
                    <Wind className="w-3.5 h-3.5 text-[#719477]" />
                    {t.weather.wind}
                  </span>
                  <span className="block font-semibold text-[#202820] tabular-nums mt-0.5">
                    {Math.round(weather.current.windSpeedKmh)} km/h
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[#565E55]">
                    {t.weather.rainChance}
                  </span>
                  <span className="block font-semibold text-[#202820] tabular-nums mt-0.5">
                    {weather.daily[0]?.precipitationProbMax ?? 0}%
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onRequestLocation}
                className="min-h-[42px] px-4 py-2 text-xs font-medium text-[#234B36] border border-[#D4D9CD] rounded-lg hover:bg-[#EFF1EA] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.home.detectLocation}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="min-h-[42px] px-4 py-2 text-xs font-medium text-[#202820] hover:text-[#234B36] underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.home.viewForecast}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules Section */}
      <section className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820] tracking-tight">
            {t.home.modulesTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#565E55]">
            {t.home.modulesSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              key: 'inspect' as AppView,
              image: INSPECT_IMAGE,
              alt: 'Farmer examining a green chilli leaf in morning sunlight',
              index: '01',
              title: t.home.inspectCardTitle,
              desc: t.home.inspectCardDesc,
              action: t.home.inspectCardAction,
            },
            {
              key: 'weather' as AppView,
              image: WEATHER_IMAGE,
              alt: 'Indian farmland under passing monsoon clouds',
              index: '02',
              title: t.home.weatherCardTitle,
              desc: t.home.weatherCardDesc,
              action: t.home.weatherCardAction,
            },
            {
              key: 'guide' as AppView,
              image: CROPS_IMAGE,
              alt: 'Young green crop seedlings in dark fertile farm soil',
              index: '03',
              title: t.home.guideCardTitle,
              desc: t.home.guideCardDesc,
              action: t.home.guideCardAction,
            },
          ].map((card) => (
            <article
              key={card.key}
              className="group flex flex-col bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl overflow-hidden transition-colors hover:border-[#C8CEBE]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E8EAE3]">
                <AppImage
                  src={card.image}
                  alt={card.alt}
                  fallbackTitle={card.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 flex flex-col flex-1 space-y-3">
                <p className="text-xs text-[#565E55] font-mono tabular-nums">
                  {card.index}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#202820]">
                  {card.title}
                </h3>
                <p className="text-sm text-[#565E55] leading-relaxed flex-1">
                  {card.desc}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(card.key)}
                    className="min-h-[40px] inline-flex items-center gap-2 text-sm font-medium text-[#234B36] hover:text-[#1B3B2A] transition-colors cursor-pointer"
                  >
                    {card.action}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Agricultural Safety Editorial Split */}
      <section className="border-t border-[#E8EAE3] pt-14 sm:pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="aspect-[4/5] w-full max-w-md mx-auto lg:mx-0 rounded-xl overflow-hidden bg-[#E8EAE3]">
              <AppImage
                src={FARMER_IMAGE}
                alt={
                  language === 'te'
                    ? 'ఉదయాన్నే పొలం గట్టుపై నడుస్తున్న రైతు'
                    : 'Indian farmer walking along a green paddy field ridge at sunrise'
                }
                fallbackTitle={t.brand}
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
            <p className="text-xs font-medium text-[#565E55]">
              {t.home.safetyEyebrow}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#202820] leading-[1.18] tracking-tight">
              {t.home.safetyTitle}
            </h2>
            <p className="text-base text-[#565E55] leading-relaxed max-w-[60ch]">
              {t.home.safetyBody}
            </p>
            <ul className="divide-y divide-[#E8EAE3] border-y border-[#E8EAE3]">
              {t.home.safetyPoints.map((point, idx) => (
                <li
                  key={idx}
                  className="py-4 flex items-baseline gap-4 text-sm sm:text-base text-[#202820]"
                >
                  <span className="font-mono text-xs text-[#234B36] shrink-0 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
