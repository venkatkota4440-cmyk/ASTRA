import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Database } from 'lucide-react';
import { AppView, ServiceStatusResponse } from '../types';
import { TranslationDict } from '../i18n/translations';

interface RecordsViewProps {
  t: TranslationDict;
  onNavigate: (view: AppView) => void;
}

export function RecordsView({ t, onNavigate }: RecordsViewProps) {
  const [status, setStatus] = useState<ServiceStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setStatus(data as ServiceStatusResponse);
      })
      .catch(() => {
        if (active) setStatus(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const rows = [
    {
      label: t.records.geminiLabel,
      ok: status?.geminiConfigured ?? false,
    },
    {
      label: t.records.weatherLabel,
      ok: status?.openMeteoAvailable ?? true,
    },
    {
      label: t.records.supabaseLabel,
      ok: status?.supabaseConfigured ?? false,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="py-8 sm:py-12 space-y-8 pb-16"
    >
      <div className="space-y-2 border-b border-[#E8EAE3] pb-6 max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820] tracking-tight">
          {t.records.title}
        </h1>
        <p className="text-sm sm:text-base text-[#565E55]">
          {t.records.subtitle}
        </p>
      </div>

      {/* Honest Unconfigured Supabase State */}
      <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-5">
        <div className="w-11 h-11 rounded-lg bg-[#EFF1EA] text-[#234B36] flex items-center justify-center shrink-0">
          <Database className="w-5 h-5" />
        </div>
        <div className="space-y-3 flex-1">
          <h2 className="font-display text-xl font-semibold text-[#202820]">
            {t.records.setupTitle}
          </h2>
          <p className="text-sm text-[#565E55] leading-relaxed max-w-2xl">
            {t.records.setupBody}
          </p>
          <p className="text-sm text-[#202820]">{t.records.privacyNote}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('inspect')}
              className="min-h-[44px] px-5 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer transition-colors"
            >
              {t.records.openInspectCta}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('weather')}
              className="min-h-[44px] px-5 py-2.5 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] cursor-pointer transition-colors"
            >
              {t.records.openWeatherCta}
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#202820]">
            {t.records.servicesTitle}
          </h2>
          {loading ? (
            <div className="space-y-3">
              <div className="h-10 bg-[#E8EAE3]/70 rounded animate-pulse" />
              <div className="h-10 bg-[#E8EAE3]/70 rounded animate-pulse" />
              <div className="h-10 bg-[#E8EAE3]/70 rounded animate-pulse" />
            </div>
          ) : (
            <ul className="divide-y divide-[#E8EAE3]">
              {rows.map((row) => (
                <li
                  key={row.label}
                  className="py-4 flex items-center justify-between gap-4 text-sm"
                >
                  <span className="text-[#202820]">{row.label}</span>
                  <span
                    className={`font-medium whitespace-nowrap shrink-0 ${
                      row.ok ? 'text-[#234B36]' : 'text-[#9A6F26]'
                    }`}
                  >
                    {row.ok ? t.records.availableText : t.records.notConfiguredText}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#202820]">
            {t.records.architectureTitle}
          </h2>
          <ul className="divide-y divide-[#E8EAE3]">
            {t.records.architectureItems.map((item, idx) => (
              <li key={idx} className="py-4 first:pt-1 space-y-1">
                <h3 className="text-sm font-semibold text-[#234B36]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#565E55] leading-relaxed">
                  {item.desc}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </motion.div>
  );
}
