import { motion } from 'framer-motion';
import { MessageSquareText } from 'lucide-react';
import { Language, WeatherResponse } from '../../types';
import { DashboardSection } from '../../types/dashboard';
import {
  FarmerProfile,
  FarmRecord,
  FieldCropRecord,
} from '../../types/onboarding';
import { DashboardStrings } from '../../i18n/dashboardTranslations';
import { findLabel, SOIL_OPTIONS } from '../../data/indianFarming';

interface AssistantPlaceholderViewProps {
  profile: FarmerProfile;
  farms: FarmRecord[];
  crops: FieldCropRecord[];
  weather: WeatherResponse | null;
  language: Language;
  strings: DashboardStrings;
  onNavigate: (section: DashboardSection) => void;
}

export function AssistantPlaceholderView({
  profile,
  farms,
  crops,
  weather,
  language,
  strings,
  onNavigate,
}: AssistantPlaceholderViewProps) {
  const locationText = [profile.village, profile.district, profile.state]
    .filter(Boolean)
    .join(', ');
  const primarySoil = farms[0]?.soil_type
    ? findLabel(SOIL_OPTIONS, farms[0].soil_type, language)
    : strings.settings.notProvided;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-8"
    >
      <div className="space-y-1.5 border-b border-[#E8EAE3] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820]">
          {strings.assistant.title}
        </h1>
        <p className="text-sm text-[#565E55] max-w-2xl">
          {strings.assistant.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="w-11 h-11 rounded-lg bg-[#EFF4F0] text-[#234B36] flex items-center justify-center">
            <MessageSquareText className="w-5 h-5" strokeWidth={1.8} />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[#202820]">
              {strings.assistant.comingNextTitle}
            </h2>
            <p className="text-sm text-[#565E55] leading-relaxed">
              {strings.assistant.comingNextBody}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="min-h-[44px] px-4 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer"
            >
              {strings.assistant.openScanner}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="min-h-[44px] px-4 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] cursor-pointer"
            >
              {strings.assistant.openRecommendations}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('weather')}
              className="min-h-[44px] px-4 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#202820] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] cursor-pointer"
            >
              {strings.assistant.openWeather}
            </button>
          </div>
        </section>

        <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#202820]">
            {strings.assistant.contextTitle}
          </h2>
          <dl className="divide-y divide-[#E8EAE3] text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#565E55]">{strings.assistant.locationLabel}</dt>
              <dd className="text-[#202820] font-medium text-right">
                {locationText || strings.settings.notProvided}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#565E55]">{strings.assistant.soilLabel}</dt>
              <dd className="text-[#202820] font-medium text-right">
                {primarySoil}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#565E55]">{strings.assistant.cropsLabel}</dt>
              <dd className="text-[#202820] font-medium text-right">
                {crops.length > 0
                  ? crops
                      .slice(0, 4)
                      .map((c) => c.crop_name)
                      .join(', ')
                  : strings.assistant.noCropsYet}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#565E55]">{strings.assistant.weatherLabel}</dt>
              <dd className="text-[#202820] font-medium tabular-nums text-right">
                {weather
                  ? `${Math.round(weather.current.temperatureC)}°C · ${Math.round(weather.current.humidityPercent)}%`
                  : strings.assistant.noWeatherYet}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </motion.div>
  );
}
