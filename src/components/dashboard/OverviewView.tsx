import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CloudRain,
  CloudSun,
  MapPin,
  MessageSquareText,
  ScanLine,
  Sprout,
} from 'lucide-react';
import { Language, WeatherResponse } from '../../types';
import {
  CropAdvisoryRow,
  DashboardSection,
} from '../../types/dashboard';
import { DiagnosisRecord } from '../../types/diagnosis';
import {
  FarmerProfile,
  FarmRecord,
  FieldCropRecord,
  FieldRecord,
} from '../../types/onboarding';
import { DashboardStrings } from '../../i18n/dashboardTranslations';
import {
  buildWeatherFieldNotes,
  getWeatherDescription,
} from '../../lib/weatherCodes';

interface OverviewViewProps {
  profile: FarmerProfile;
  language: Language;
  strings: DashboardStrings;
  weather: WeatherResponse | null;
  weatherLoading: boolean;
  weatherError: string | null;
  farms: FarmRecord[];
  fields: FieldRecord[];
  crops: FieldCropRecord[];
  diagnoses: DiagnosisRecord[];
  advisories: CropAdvisoryRow[];
  workspaceLoading: boolean;
  onNavigate: (section: DashboardSection) => void;
}

const cardMotion = {
  hidden: { opacity: 0, y: 10 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.24,
      delay: i * 0.04,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  }),
};

export function OverviewView({
  profile,
  language,
  strings,
  weather,
  weatherLoading,
  weatherError,
  farms,
  fields,
  crops,
  diagnoses,
  advisories,
  workspaceLoading,
  onNavigate,
}: OverviewViewProps) {
  const todayFormatted = new Date().toLocaleDateString(
    language === 'te' ? 'te-IN' : 'en-IN',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
  );

  const farmerName = profile.full_name || profile.email;
  const locationText = [profile.village, profile.district, profile.state]
    .filter(Boolean)
    .join(', ');

  const totalAcres = farms.reduce((sum, f) => {
    const area = Number(f.total_area) || 0;
    return sum + (f.area_unit === 'hectares' ? area * 2.471 : area);
  }, 0);

  const fieldAlerts = weather ? buildWeatherFieldNotes(weather, language) : [];
  const latestDiagnosis = diagnoses[0] ?? null;

  // Build unified recent activity feed strictly from authenticated farmer's real Supabase rows
  interface ActivityItem {
    id: string;
    date: string;
    kind: string;
    title: string;
    detail: string;
    target: DashboardSection;
  }

  const activityItems: ActivityItem[] = [
    ...diagnoses.slice(0, 3).map((diag) => ({
      id: `diag-${diag.id}`,
      date: diag.created_at,
      kind: strings.recentActivity.inspectionLabel,
      title: diag.crop_name,
      detail: diag.result_json?.low_confidence
        ? strings.recentActivity.preliminaryNote
        : diag.result_json?.likely_problem || strings.recentActivity.preliminaryNote,
      target: 'history' as DashboardSection,
    })),
    ...advisories.slice(0, 2).map((adv) => ({
      id: `adv-${adv.id}`,
      date: adv.created_at,
      kind: strings.recentActivity.advisoryLabel,
      title: adv.district_label,
      detail: `${adv.season.toUpperCase()} · ${adv.soil_type}`,
      target: 'recommendations' as DashboardSection,
    })),
    ...crops.slice(0, 3).map((crop) => ({
      id: `crop-${crop.id}`,
      date: crop.created_at,
      kind: strings.recentActivity.cropAddedLabel,
      title: crop.crop_name,
      detail: `${crop.cultivation_area} ${crop.area_unit} · ${crop.sowing_date}`,
      target: 'farms' as DashboardSection,
    })),
    ...farms.slice(0, 2).map((farm) => ({
      id: `farm-${farm.id}`,
      date: farm.created_at,
      kind: strings.recentActivity.farmUpdatedLabel,
      title: farm.name,
      detail: `${farm.total_area} ${farm.area_unit}`,
      target: 'farms' as DashboardSection,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  const formatShortDate = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString(language === 'te' ? 'te-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
    });
  };

  const formatTime = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleTimeString(language === 'te' ? 'te-IN' : 'en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getDailyImpact = (
    rainProb: number,
    rainMm: number,
    tempMax: number,
    windMax: number
  ) => {
    if (rainMm >= 15 || rainProb >= 75) {
      return language === 'te'
        ? 'భారీ వర్ష సూచన — పిచికారీ ఆపండి, డ్రైనేజీ తెరిచి ఉంచండి.'
        : 'Heavy rain risk — pause spraying and clear drainage.';
    }
    if (rainProb >= 50 || rainMm >= 3) {
      return language === 'te'
        ? 'పిచికారీ వాయిదా వేయండి; డ్రైనేజీ చూడండి.'
        : 'Pause spraying; check field drainage.';
    }
    if (tempMax >= 36) {
      return language === 'te'
        ? 'ఉదయం లేదా సాయంత్రం నీరు పెట్టండి.'
        : 'Prefer morning or evening irrigation.';
    }
    if (windMax >= 22) {
      return language === 'te'
        ? 'గాలి ఎక్కువగా ఉంది; పిచికారీలో జాగ్రత్త.'
        : 'Higher wind — caution during spraying.';
    }
    return language === 'te'
      ? 'సాధారణ పొలం పనులకు అనుకూలం.'
      : 'Suitable for routine field checks.';
  };

  // Live Open-Meteo precipitation alert summary (strictly from verified readings)
  const SEVERE_RAIN_CODES = new Set([65, 82, 95, 96, 99]);
  const nextThreeDays = weather ? weather.daily.slice(0, 3) : [];
  const peakRainDay = nextThreeDays.reduce(
    (best, day) => {
      if (!best) return day;
      if (day.precipitationSumMm !== best.precipitationSumMm) {
        return day.precipitationSumMm > best.precipitationSumMm ? day : best;
      }
      return day.precipitationProbMax > best.precipitationProbMax ? day : best;
    },
    nextThreeDays[0] ?? null
  );

  const precipAlertLevel: 'warning' | 'watch' | 'none' = !weather
    ? 'none'
    : weather.current.precipitationMm >= 5 ||
      SEVERE_RAIN_CODES.has(weather.current.weatherCode) ||
      nextThreeDays.some(
        (d) => SEVERE_RAIN_CODES.has(d.weatherCode) || d.precipitationSumMm >= 15
      )
    ? 'warning'
    : weather.current.precipitationMm > 0 ||
      (peakRainDay &&
        (peakRainDay.precipitationProbMax >= 50 ||
          peakRainDay.precipitationSumMm >= 3))
    ? 'watch'
    : 'none';

  const formatShortDayLabel = (isoDate: string) => {
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString(language === 'te' ? 'te-IN' : 'en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const precipAlertMessage = (() => {
    if (!weather || !peakRainDay) return '';
    const dayLabel = formatShortDayLabel(peakRainDay.date);
    const rainNow = weather.current.precipitationMm;
    const peakMm = peakRainDay.precipitationSumMm;
    const peakProb = peakRainDay.precipitationProbMax;
    if (language === 'te') {
      if (precipAlertLevel === 'warning') {
        return `${dayLabel} నాటికి గరిష్టంగా ${peakMm.toFixed(1)} మి.మీ వర్షం (${peakProb}% అవకాశం) అంచనా. నీరు నిల్వ ఉండకుండా కాలువలను శుభ్రంగా ఉంచండి మరియు పిచికారీ పనులను వాయిదా వేయండి.`;
      }
      if (precipAlertLevel === 'watch') {
        return rainNow > 0
          ? `ప్రస్తుతం ${rainNow.toFixed(1)} మి.మీ వర్షం నమోదైంది. ${dayLabel} నాటికి ${peakMm.toFixed(1)} మి.మీ (${peakProb}% అవకాశం) అంచనా ఉంది — నీటిపారుదల మరియు పిచికారీ సమయాన్ని సర్దుబాటు చేయండి.`
          : `${dayLabel} నాటికి ${peakMm.toFixed(1)} మి.మీ వర్షం (${peakProb}% అవకాశం) అంచనా ఉంది. తదుపరి 24–72 గంటల నీటిపారుదల పనులను సమీక్షించుకోండి.`;
      }
      return `${strings.weatherPreview.alertCalmBody} (${strings.weatherPreview.peak3DayLabel}: ${peakProb}%, ${peakMm.toFixed(1)} మి.మీ)`;
    }
    if (precipAlertLevel === 'warning') {
      return `Open-Meteo forecasts up to ${peakMm.toFixed(1)} mm (${peakProb}% chance) by ${dayLabel}. Clear field drainage channels and hold off on foliar spraying.`;
    }
    if (precipAlertLevel === 'watch') {
      return rainNow > 0
        ? `${rainNow.toFixed(1)} mm recorded now, with ${peakMm.toFixed(1)} mm (${peakProb}% chance) expected by ${dayLabel}. Adjust irrigation and delay spraying until surfaces dry.`
        : `Up to ${peakMm.toFixed(1)} mm (${peakProb}% chance) expected by ${dayLabel}. Review irrigation plans and monitor lower field plots for pooling.`;
    }
    return `${strings.weatherPreview.alertCalmBody} (${strings.weatherPreview.peak3DayLabel}: ${peakProb}%, ${peakMm.toFixed(1)} mm).`;
  })();

  // Localized crop impact notes grounded strictly in saved crops + Open-Meteo readings
  const uniqueCrops = (() => {
    const seen = new Set<string>();
    const out: FieldCropRecord[] = [];
    for (const c of crops) {
      const key = c.crop_name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(c);
      if (out.length === 3) break;
    }
    return out;
  })();

  const cropImpactNotes = (() => {
    if (!weather) return [];
    const peakProb = peakRainDay?.precipitationProbMax ?? 0;
    const peakMm = peakRainDay?.precipitationSumMm ?? 0;
    const peakTemp = Math.max(
      ...nextThreeDays.map((d) => d.tempMaxC),
      weather.current.temperatureC
    );
    const humidity = Math.round(weather.current.humidityPercent);
    const peakWind = Math.max(
      ...nextThreeDays.map((d) => d.windSpeedMaxKmh),
      weather.current.windSpeedKmh
    );

    const buildNote = (cropLabel: string, stage?: string | null) => {
      const stageSuffix = stage
        ? language === 'te'
          ? ` (${stage})`
          : ` (${stage})`
        : '';
      if (language === 'te') {
        if (precipAlertLevel === 'warning' || precipAlertLevel === 'watch') {
          return {
            crop: `${cropLabel}${stageSuffix}`,
            note: `${peakProb}% వర్ష అవకాశం (${peakMm.toFixed(1)} మి.మీ) మరియు ${humidity}% తేమ వల్ల ఆకులు తడిగా ఉంటాయి — నీటి నిల్వ లేకుండా చూసి, వర్షం తగ్గిన తర్వాత ఆకులను పరిశీలించండి.`,
          };
        }
        if (peakTemp >= 36) {
          return {
            crop: `${cropLabel}${stageSuffix}`,
            note: `గరిష్ట ఉష్ణోగ్రత ${Math.round(peakTemp)}°C వరకు చేరవచ్చు — తేమ నిలిచి ఉండేలా ఉదయం లేదా సాయంత్రం మాత్రమే నీరు పెట్టండి.`,
          };
        }
        if (humidity >= 78) {
          return {
            crop: `${cropLabel}${stageSuffix}`,
            note: `గాలిలో తేమ ${humidity}% గా అధికంగా ఉంది — లోపలి ఆకులను ఉదయం వేళ గమనించి గాలి ప్రసరణ ఉండేలా చూడండి.`,
          };
        }
        if (peakWind >= 22) {
          return {
            crop: `${cropLabel}${stageSuffix}`,
            note: `గాలి వేగం ${Math.round(peakWind)} కి.మీ/గం వరకు వెళ్లే అవకాశం — ఎత్తైన మొక్కలకు ఆధారాన్ని చూసి పిచికారీలో జాగ్రత్త వహించండి.`,
          };
        }
        return {
          crop: `${cropLabel}${stageSuffix}`,
          note: `ప్రస్తుతం ${Math.round(weather.current.temperatureC)}°C, ${humidity}% తేమ — సాధారణ పంట తనిఖీ మరియు నీటిపారుదల నిర్వహణకు అనుకూలం.`,
        };
      }
      if (precipAlertLevel === 'warning' || precipAlertLevel === 'watch') {
        return {
          crop: `${cropLabel}${stageSuffix}`,
          note: `${peakProb}% rain chance (${peakMm.toFixed(1)} mm) with ${humidity}% humidity can prolong leaf wetness — prevent root-zone pooling and scout foliage once dry.`,
        };
      }
      if (peakTemp >= 36) {
        return {
          crop: `${cropLabel}${stageSuffix}`,
          note: `Daytime highs near ${Math.round(peakTemp)}°C — schedule irrigation in early morning or evening to limit heat stress and evaporation.`,
        };
      }
      if (humidity >= 78) {
        return {
          crop: `${cropLabel}${stageSuffix}`,
          note: `Relative humidity is elevated at ${humidity}% — inspect lower canopy leaves in the morning and check airflow between rows.`,
        };
      }
      if (peakWind >= 22) {
        return {
          crop: `${cropLabel}${stageSuffix}`,
          note: `Peak wind may reach ${Math.round(peakWind)} km/h — check plant staking where needed and avoid spraying during gusts.`,
        };
      }
      return {
        crop: `${cropLabel}${stageSuffix}`,
        note: `Steady readings (${Math.round(weather.current.temperatureC)}°C, ${humidity}% humidity) support routine scouting and scheduled irrigation.`,
      };
    };

    if (uniqueCrops.length > 0) {
      return uniqueCrops.map((c) => buildNote(c.crop_name, c.growth_stage));
    }
    return [buildNote(strings.weatherPreview.cropImpactsGeneralLabel)];
  })();

  return (
    <div className="space-y-9">
      {/* Greeting Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E8EAE3] pb-6"
      >
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#202820]">
            {strings.header.greeting}, {farmerName}
          </h1>
          <p className="text-sm sm:text-base text-[#565E55]">
            {strings.header.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#565E55]">
          <span className="inline-flex items-center gap-1 text-[#202820] font-medium">
            <MapPin className="w-3.5 h-3.5 text-[#234B36]" />
            {locationText || strings.header.villageMissing}
          </span>
          <span aria-hidden="true">·</span>
          <span>{todayFormatted}</span>
          <span aria-hidden="true">·</span>
          <span>{language === 'te' ? 'తెలుగు' : 'English'}</span>
        </div>
      </motion.section>

      {/* Four Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* A. Local Weather */}
        <motion.button
          type="button"
          custom={0}
          variants={cardMotion}
          initial="hidden"
          animate="show"
          onClick={() => onNavigate('weather')}
          className="text-left bg-[#FFFFFF] border border-[#E8EAE3] hover:border-[#C7CEC0] rounded-xl p-5 flex flex-col justify-between space-y-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#565E55]">
            {strings.cards.weatherTitle}
          </p>
          {weatherLoading ? (
            <div className="space-y-2">
              <div className="h-8 w-20 bg-[#E8EAE3] rounded animate-pulse" />
              <div className="h-4 w-32 bg-[#E8EAE3]/70 rounded animate-pulse" />
            </div>
          ) : weather ? (
            <div className="space-y-1">
              <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums">
                {Math.round(weather.current.temperatureC)}°C
              </p>
              <p className="text-xs text-[#202820]">
                {getWeatherDescription(weather.current.weatherCode, language)}
              </p>
              <p className="text-[11px] text-[#565E55] tabular-nums pt-1">
                {strings.cards.rainProbLabel}:{' '}
                {weather.daily[0]?.precipitationProbMax ?? 0}% ·{' '}
                {strings.cards.weatherSource} · {formatTime(weather.fetchedAt)}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#565E55] leading-relaxed">
              {weatherError || strings.cards.weatherUnavailable}
            </p>
          )}
        </motion.button>

        {/* B. My Fields */}
        <motion.button
          type="button"
          custom={1}
          variants={cardMotion}
          initial="hidden"
          animate="show"
          onClick={() => onNavigate('farms')}
          className="text-left bg-[#FFFFFF] border border-[#E8EAE3] hover:border-[#C7CEC0] rounded-xl p-5 flex flex-col justify-between space-y-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#565E55]">
            {strings.cards.fieldsTitle}
          </p>
          {workspaceLoading ? (
            <div className="space-y-2">
              <div className="h-8 w-16 bg-[#E8EAE3] rounded animate-pulse" />
              <div className="h-4 w-28 bg-[#E8EAE3]/70 rounded animate-pulse" />
            </div>
          ) : fields.length > 0 ? (
            <div className="space-y-1">
              <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums">
                {fields.length}
              </p>
              <p className="text-xs text-[#202820]">
                {strings.cards.fieldsRegistered}
              </p>
              <p className="text-[11px] text-[#565E55] tabular-nums pt-1">
                {totalAcres.toFixed(1)} {language === 'te' ? 'ఎకరాలు' : 'ac'}{' '}
                {strings.cards.totalCultivated}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#565E55] leading-relaxed">
              {strings.cards.fieldsEmpty}
            </p>
          )}
        </motion.button>

        {/* C. Crop Health */}
        <motion.button
          type="button"
          custom={2}
          variants={cardMotion}
          initial="hidden"
          animate="show"
          onClick={() => onNavigate('history')}
          className="text-left bg-[#FFFFFF] border border-[#E8EAE3] hover:border-[#C7CEC0] rounded-xl p-5 flex flex-col justify-between space-y-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#565E55]">
            {strings.cards.healthTitle}
          </p>
          {workspaceLoading ? (
            <div className="space-y-2">
              <div className="h-8 w-16 bg-[#E8EAE3] rounded animate-pulse" />
              <div className="h-4 w-28 bg-[#E8EAE3]/70 rounded animate-pulse" />
            </div>
          ) : diagnoses.length > 0 ? (
            <div className="space-y-1">
              <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums">
                {diagnoses.length}
              </p>
              <p className="text-xs text-[#202820]">
                {strings.cards.diagnosesRecorded}
              </p>
              {latestDiagnosis && (
                <p className="text-[11px] text-[#565E55] truncate pt-1">
                  {strings.cards.latestLabel}: {latestDiagnosis.crop_name}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#565E55] leading-relaxed">
              {strings.cards.healthEmpty}
            </p>
          )}
        </motion.button>

        {/* D. Farm Activity */}
        <motion.button
          type="button"
          custom={3}
          variants={cardMotion}
          initial="hidden"
          animate="show"
          onClick={() => onNavigate('farms')}
          className="text-left bg-[#FFFFFF] border border-[#E8EAE3] hover:border-[#C7CEC0] rounded-xl p-5 flex flex-col justify-between space-y-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#565E55]">
            {strings.cards.activityTitle}
          </p>
          {workspaceLoading ? (
            <div className="space-y-2">
              <div className="h-8 w-16 bg-[#E8EAE3] rounded animate-pulse" />
              <div className="h-4 w-28 bg-[#E8EAE3]/70 rounded animate-pulse" />
            </div>
          ) : (
            <div className="space-y-1">
              <p className="font-display text-3xl font-semibold text-[#202820] tabular-nums">
                {crops.length}
              </p>
              <p className="text-xs text-[#202820]">
                {strings.cards.cropsTracked}
              </p>
              <p className="text-[11px] text-[#565E55] tabular-nums pt-1">
                {fieldAlerts.length > 0
                  ? `${fieldAlerts.length} ${strings.cards.alertsCount}`
                  : strings.cards.noPendingAlerts}
              </p>
            </div>
          )}
        </motion.button>
      </section>

      {/* Quick Actions */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#202820]">
          {strings.quickActions.title}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              target: 'scanner' as DashboardSection,
              icon: ScanLine,
              title: strings.quickActions.scanLeaf,
              desc: strings.quickActions.scanLeafDesc,
              primary: true,
            },
            {
              target: 'weather' as DashboardSection,
              icon: CloudSun,
              title: strings.quickActions.checkWeather,
              desc: strings.quickActions.checkWeatherDesc,
              primary: false,
            },
            {
              target: 'recommendations' as DashboardSection,
              icon: Sprout,
              title: strings.quickActions.getRecommendations,
              desc: strings.quickActions.getRecommendationsDesc,
              primary: false,
            },
            {
              target: 'assistant' as DashboardSection,
              icon: MessageSquareText,
              title: strings.quickActions.askAssistant,
              desc: strings.quickActions.askAssistantDesc,
              primary: false,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => onNavigate(item.target)}
                className={`group text-left rounded-xl p-5 flex flex-col justify-between space-y-4 transition-all cursor-pointer active:scale-[0.99] ${
                  item.primary
                    ? 'bg-[#234B36] text-white hover:bg-[#1B3B2A]'
                    : 'bg-[#FFFFFF] border border-[#E8EAE3] text-[#202820] hover:border-[#C7CEC0]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <Icon
                    className={`w-5 h-5 ${
                      item.primary ? 'text-[#E7CFA2]' : 'text-[#234B36]'
                    }`}
                    strokeWidth={1.8}
                  />
                  <ArrowRight
                    className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                      item.primary ? 'text-white/75' : 'text-[#565E55]'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p
                    className={`text-xs leading-relaxed ${
                      item.primary ? 'text-white/80' : 'text-[#565E55]'
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Weather Preview + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Weather Preview (Verified Open-Meteo Only) */}
        <section className="xl:col-span-7 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E8EAE3] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#202820]">
                {strings.weatherPreview.title}
              </h2>
              <p className="text-xs text-[#565E55] mt-0.5">
                {strings.weatherPreview.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('weather')}
              className="text-xs font-medium text-[#234B36] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              {strings.weatherPreview.viewFull} →
            </button>
          </div>

          {weatherLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 bg-[#E8EAE3]/60 rounded animate-pulse" />
              ))}
            </div>
          ) : !weather ? (
            <div className="p-8 text-center text-sm text-[#565E55]">
              {strings.weatherPreview.unavailable}
            </div>
          ) : (
            <div className="divide-y divide-[#E8EAE3]">
              {/* Live Open-Meteo Precipitation Alert Banner */}
              <div
                role={precipAlertLevel === 'none' ? 'status' : 'alert'}
                className={`px-6 py-4 flex items-start gap-3 ${
                  precipAlertLevel === 'warning'
                    ? 'bg-[#FDF2F2] border-b border-[#E8C5C5]'
                    : precipAlertLevel === 'watch'
                    ? 'bg-[#FDF9F0] border-b border-[#E5CFA0]'
                    : 'bg-[#F6FAF7] border-b border-[#DCE7DD]'
                }`}
              >
                {precipAlertLevel === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-[#8A2C2C] shrink-0 mt-0.5" />
                ) : precipAlertLevel === 'watch' ? (
                  <CloudRain className="w-4 h-4 text-[#9A6F26] shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#234B36] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={`text-xs font-semibold ${
                        precipAlertLevel === 'warning'
                          ? 'text-[#8A2C2C]'
                          : precipAlertLevel === 'watch'
                          ? 'text-[#7D5A1C]'
                          : 'text-[#234B36]'
                      }`}
                    >
                      {precipAlertLevel === 'warning'
                        ? strings.weatherPreview.alertWarningTitle
                        : precipAlertLevel === 'watch'
                        ? strings.weatherPreview.alertWatchTitle
                        : strings.weatherPreview.alertCalmTitle}
                    </p>
                    {weather.stale && (
                      <span className="text-[11px] font-medium text-[#7D5A1C]">
                        {strings.weatherPreview.staleBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#202820] leading-relaxed tabular-nums">
                    {precipAlertMessage}
                  </p>
                </div>
              </div>

              {/* Current Readings Summary */}
              <div className="px-6 py-3 bg-[#F8F8F4] flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#565E55] tabular-nums">
                <span>
                  {strings.weatherPreview.rainNow}:{' '}
                  <strong className="text-[#202820] font-medium">
                    {weather.current.precipitationMm.toFixed(1)} mm
                  </strong>
                </span>
                <span>
                  {strings.weatherPreview.humidity}:{' '}
                  <strong className="text-[#202820] font-medium">
                    {Math.round(weather.current.humidityPercent)}%
                  </strong>
                </span>
                <span>
                  {strings.weatherPreview.wind}:{' '}
                  <strong className="text-[#202820] font-medium">
                    {Math.round(weather.current.windSpeedKmh)} km/h
                  </strong>
                </span>
              </div>

              {/* Localized Crop Impact Notes */}
              {cropImpactNotes.length > 0 && (
                <div className="px-6 py-4 bg-[#FFFFFF] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#202820]">
                      {strings.weatherPreview.cropImpactsHeading}
                    </h3>
                    <span className="text-[11px] text-[#565E55]">
                      {strings.weatherPreview.cropImpactsDisclaimer}
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {cropImpactNotes.map((item) => (
                      <li
                        key={item.crop}
                        className="border-l-2 border-[#234B36]/40 pl-3 py-0.5 space-y-0.5"
                      >
                        <p className="text-xs font-semibold text-[#234B36]">
                          {item.crop}
                        </p>
                        <p className="text-xs text-[#565E55] leading-relaxed tabular-nums">
                          {item.note}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 5-Day Forecast Rows */}
              {weather.daily.slice(0, 5).map((day) => {
                const dateLabel = formatShortDayLabel(day.date);
                const isHeavyRain =
                  SEVERE_RAIN_CODES.has(day.weatherCode) ||
                  day.precipitationSumMm >= 15;
                const isRainRisk =
                  isHeavyRain ||
                  day.precipitationProbMax >= 50 ||
                  day.precipitationSumMm >= 3;
                return (
                  <div
                    key={day.date}
                    className={`px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm border-l-2 ${
                      isHeavyRain
                        ? 'border-l-[#8A2C2C] bg-[#FDF2F2]/40'
                        : isRainRisk
                        ? 'border-l-[#D5A85C] bg-[#FDF9F0]/45'
                        : 'border-l-transparent'
                    }`}
                  >
                    <div className="min-w-[140px]">
                      <p className="font-medium text-[#202820]">{dateLabel}</p>
                      <p className="text-xs text-[#565E55]">
                        {getWeatherDescription(day.weatherCode, language)}
                      </p>
                    </div>
                    <p className="text-xs text-[#565E55] flex-1 sm:px-3">
                      {getDailyImpact(
                        day.precipitationProbMax,
                        day.precipitationSumMm,
                        day.tempMaxC,
                        day.windSpeedMaxKmh
                      )}
                    </p>
                    <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
                      <span
                        className={
                          isHeavyRain
                            ? 'text-[#8A2C2C] font-semibold'
                            : isRainRisk
                            ? 'text-[#7D5A1C] font-medium'
                            : 'text-[#565E55]'
                        }
                      >
                        {strings.weatherPreview.rain}:{' '}
                        {day.precipitationSumMm > 0
                          ? `${day.precipitationSumMm.toFixed(1)} mm · `
                          : ''}
                        {day.precipitationProbMax}%
                      </span>
                      <span className="font-semibold text-[#202820]">
                        {Math.round(day.tempMaxC)}° / {Math.round(day.tempMinC)}°
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Activity (Real Authenticated Farmer Records Only) */}
        <section className="xl:col-span-5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E8EAE3] flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#202820]">
              {strings.recentActivity.title}
            </h2>
            {diagnoses.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-[#234B36] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                {strings.recentActivity.viewHistory}
              </button>
            )}
          </div>

          {workspaceLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-[#E8EAE3]/60 rounded animate-pulse" />
              ))}
            </div>
          ) : activityItems.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#202820]">
                {strings.recentActivity.emptyTitle}
              </p>
              <p className="text-xs text-[#565E55] leading-relaxed max-w-xs mx-auto">
                {strings.recentActivity.emptyBody}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E8EAE3]">
              {activityItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.target)}
                    className="w-full px-6 py-4 text-left hover:bg-[#F8F8F4]/70 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#565E55]">
                      <span className="font-medium text-[#234B36]">{item.kind}</span>
                      <span className="tabular-nums">
                        {formatShortDate(item.date)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#202820] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#565E55] truncate">{item.detail}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
