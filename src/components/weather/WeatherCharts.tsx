import { useState } from 'react';
import { Droplets, ThermometerSun } from 'lucide-react';
import { Language, WeatherDailyItem, WeatherHourlyItem } from '../../types';
import { WeatherIntelligenceStrings } from '../../i18n/weatherTranslations';

interface WeatherChartsProps {
  daily: WeatherDailyItem[];
  hourlyNext24h: WeatherHourlyItem[];
  language: Language;
  strings: WeatherIntelligenceStrings;
}

export function WeatherCharts({
  daily,
  hourlyNext24h,
  language,
  strings,
}: WeatherChartsProps) {
  const [rainTab, setRainTab] = useState<'7d' | '24h'>('7d');

  const formatShortDay = (dateStr: string) => {
    const d = new Date(`${dateStr}T00:00:00`);
    return d.toLocaleDateString(language === 'te' ? 'te-IN' : 'en-IN', {
      weekday: 'short',
    });
  };

  const formatHour = (isoStr: string) => {
    const hourPart = isoStr.slice(11, 13);
    const hour = Number.parseInt(hourPart, 10);
    if (!Number.isFinite(hour)) return isoStr.slice(11, 16);
    if (hour === 0) return '12a';
    if (hour < 12) return `${hour}a`;
    if (hour === 12) return '12p';
    return `${hour - 12}p`;
  };

  // Temperature scaling across 7-day range
  const allTemps = daily.flatMap((d) => [d.tempMinC, d.tempMaxC]);
  const rawMin = allTemps.length > 0 ? Math.min(...allTemps) : 15;
  const rawMax = allTemps.length > 0 ? Math.max(...allTemps) : 35;
  const tMin = Math.floor(rawMin - 2);
  const tMax = Math.ceil(rawMax + 2);
  const tSpan = Math.max(4, tMax - tMin);

  // Rain scaling
  const hasAnyRain7d = daily.some(
    (d) => d.precipitationProbMax > 0 || d.precipitationSumMm > 0
  );
  const hasAnyRain24h = hourlyNext24h.some(
    (h) => (h.precipitationProbability ?? 0) > 0 || h.precipitationMm > 0
  );
  const maxMm7d = Math.max(5, ...daily.map((d) => d.precipitationSumMm));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 7-Day Temperature Range Chart */}
      <figure
        className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 sm:p-6 space-y-5"
        aria-label={strings.tempChartTitle}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#202820]">
            <ThermometerSun className="w-4 h-4 text-[#D5A85C]" strokeWidth={1.8} />
            <h3 className="font-display text-lg font-semibold">
              {strings.tempChartTitle}
            </h3>
          </div>
          <span className="text-[11px] text-[#565E55] tabular-nums">
            {tMin}° – {tMax}°C
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-48 pt-2">
          {daily.map((day) => {
            const topPct = Math.max(0, Math.min(100, ((tMax - day.tempMaxC) / tSpan) * 100));
            const heightPct = Math.max(
              10,
              Math.min(100 - topPct, ((day.tempMaxC - day.tempMinC) / tSpan) * 100)
            );
            return (
              <div
                key={day.date}
                title={`${day.date}: ${Math.round(day.tempMinC)}°C – ${Math.round(day.tempMaxC)}°C`}
                className="flex flex-col items-center h-full justify-between gap-2 group"
              >
                <div className="relative flex-1 w-full flex justify-center">
                  {/* Subtle guide track */}
                  <div className="w-2.5 sm:w-3 h-full rounded-full bg-[#F3F4EE]" />
                  {/* Actual min-max capsule */}
                  <div
                    style={{ top: `${topPct}%`, height: `${heightPct}%` }}
                    className="absolute w-2.5 sm:w-3 rounded-full bg-gradient-to-b from-[#D5A85C] to-[#719477] transition-transform group-hover:scale-x-125"
                  />
                  {/* Max label positioned just above bar */}
                  <span
                    style={{ top: `${Math.max(0, topPct - 14)}%` }}
                    className="absolute text-[10px] sm:text-[11px] font-semibold text-[#202820] tabular-nums whitespace-nowrap"
                  >
                    {Math.round(day.tempMaxC)}°
                  </span>
                </div>
                <div className="text-center leading-tight">
                  <p className="text-[10px] text-[#565E55] tabular-nums">
                    {Math.round(day.tempMinC)}°
                  </p>
                  <p className="text-[11px] font-medium text-[#202820] mt-0.5">
                    {formatShortDay(day.date)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </figure>

      {/* Rainfall Outlook Chart (7-day / Next 24h) */}
      <figure
        className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 sm:p-6 space-y-5"
        aria-label={strings.rainChartTitle}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#202820]">
            <Droplets className="w-4 h-4 text-[#4E7E8C]" strokeWidth={1.8} />
            <h3 className="font-display text-lg font-semibold">
              {strings.rainChartTitle}
            </h3>
          </div>
          <div
            role="tablist"
            aria-label={strings.rainChartTitle}
            className="inline-flex p-0.5 bg-[#EFF1EA] border border-[#E8EAE3] rounded-lg"
          >
            {(
              [
                { id: '7d' as const, label: strings.tab7Day },
                { id: '24h' as const, label: strings.tab24Hour },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={rainTab === tab.id}
                onClick={() => setRainTab(tab.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                  rainTab === tab.id
                    ? 'bg-[#FFFFFF] text-[#234B36]'
                    : 'text-[#565E55] hover:text-[#202820]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {rainTab === '7d' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-7 gap-2 items-end h-40 pt-3">
              {daily.map((day) => {
                const prob = Math.max(0, Math.min(100, day.precipitationProbMax));
                const mmRatio = Math.min(100, (day.precipitationSumMm / maxMm7d) * 100);
                const barHeight = Math.max(prob > 0 ? 6 : 2, prob);
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${prob}% · ${day.precipitationSumMm.toFixed(1)} mm`}
                    className="flex flex-col items-center h-full justify-end gap-1.5"
                  >
                    <span className="text-[10px] font-medium text-[#202820] tabular-nums">
                      {prob}%
                    </span>
                    <div className="relative w-full max-w-[30px] h-28 bg-[#F3F4EE] rounded-t-md overflow-hidden flex items-end">
                      <div
                        style={{ height: `${barHeight}%` }}
                        className="w-full bg-[#719477]/65 rounded-t-sm transition-all"
                      />
                      {day.precipitationSumMm > 0 && (
                        <div
                          style={{ height: `${Math.max(8, mmRatio)}%` }}
                          className="absolute bottom-0 inset-x-1 bg-[#234B36] rounded-t-sm"
                        />
                      )}
                    </div>
                    <span className="text-[10px] text-[#565E55] tabular-nums truncate max-w-full">
                      {day.precipitationSumMm > 0
                        ? `${day.precipitationSumMm.toFixed(1)}`
                        : '—'}
                    </span>
                    <span className="text-[11px] font-medium text-[#202820]">
                      {formatShortDay(day.date)}
                    </span>
                  </div>
                );
              })}
            </div>
            {!hasAnyRain7d && (
              <p className="text-xs text-[#565E55]">{strings.noRainExpected}</p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-end gap-[3px] h-40 pt-3 overflow-x-auto">
              {hourlyNext24h.map((hr, idx) => {
                const prob = Math.max(
                  0,
                  Math.min(100, hr.precipitationProbability ?? 0)
                );
                const showTick = idx % 4 === 0;
                return (
                  <div
                    key={hr.time}
                    title={`${hr.time.slice(11, 16)}: ${prob}% · ${hr.precipitationMm.toFixed(1)} mm`}
                    className="flex-1 min-w-[10px] flex flex-col items-center h-full justify-end gap-1.5"
                  >
                    <div className="w-full h-28 bg-[#F3F4EE] rounded-t-sm overflow-hidden flex items-end">
                      <div
                        style={{ height: `${Math.max(prob > 0 ? 6 : 2, prob)}%` }}
                        className="w-full bg-[#4E7E8C]/80 rounded-t-sm transition-all"
                      />
                    </div>
                    <span className="text-[10px] text-[#565E55] tabular-nums h-4">
                      {showTick ? formatHour(hr.time) : ''}
                    </span>
                  </div>
                );
              })}
            </div>
            {!hasAnyRain24h && (
              <p className="text-xs text-[#565E55]">{strings.noRainExpected}</p>
            )}
          </div>
        )}
      </figure>
    </div>
  );
}
