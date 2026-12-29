import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Session } from '@supabase/supabase-js';
import { AlertTriangle, ArrowLeft, History, Loader2, ScanLine, X } from 'lucide-react';
import { Language } from '../../types';
import { DashboardSection } from '../../types/dashboard';
import { DiagnosisRecord } from '../../types/diagnosis';
import { DIAGNOSIS_STRINGS } from '../../i18n/diagnosisTranslations';
import { DiagnosisReportCard } from '../diagnosis/DiagnosisReportCard';

type SeverityFilterKey = 'all' | 'low' | 'moderate' | 'high' | 'uncertain';
type EffectiveSeverity = 'low' | 'moderate' | 'high' | 'uncertain';

function getEffectiveSeverity(item: DiagnosisRecord): EffectiveSeverity {
  const raw = item.result_json?.severity;
  if (raw === 'low' || raw === 'moderate' || raw === 'high' || raw === 'uncertain') {
    return raw;
  }
  return 'uncertain';
}

const SEVERITY_DOT_CLASS: Record<EffectiveSeverity, string> = {
  low: 'bg-[#234B36]',
  moderate: 'bg-[#9A6F26]',
  high: 'bg-[#8A2C2C]',
  uncertain: 'bg-[#777F76]',
};

interface DiagnosisHistoryViewProps {
  session: Session;
  records: DiagnosisRecord[];
  loading: boolean;
  schemaMissing: boolean;
  language: Language;
  onNavigate: (section: DashboardSection) => void;
}

export function DiagnosisHistoryView({
  session,
  records,
  loading,
  schemaMissing,
  language,
  onNavigate,
}: DiagnosisHistoryViewProps) {
  const s = DIAGNOSIS_STRINGS[language];

  const [selectedRecord, setSelectedRecord] = useState<DiagnosisRecord | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [cropFilter, setCropFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilterKey>('all');

  const cropOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of records) {
      const label = (r.crop_name || '').trim();
      if (!label) continue;
      const key = label.toLowerCase();
      if (!map.has(key)) map.set(key, label);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (cropFilter !== 'all' && item.crop_name.trim().toLowerCase() !== cropFilter) {
        return false;
      }
      if (severityFilter !== 'all' && getEffectiveSeverity(item) !== severityFilter) {
        return false;
      }
      return true;
    });
  }, [records, cropFilter, severityFilter]);

  const hasActiveFilter = cropFilter !== 'all' || severityFilter !== 'all';

  const resetFilters = () => {
    setCropFilter('all');
    setSeverityFilter('all');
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

  const handleOpenDetail = async (item: DiagnosisRecord) => {
    setDetailError(null);
    setSelectedRecord(item);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/v1/diagnosis/${encodeURIComponent(item.id)}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDetailError(data?.error || s.errorGeneric);
      } else if (data?.record) {
        setSelectedRecord(data.record as DiagnosisRecord);
      }
    } catch {
      setDetailError(s.errorGeneric);
    } finally {
      setLoadingDetail(false);
    }
  };

  if (selectedRecord) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="space-y-6"
      >
        <button
          type="button"
          onClick={() => setSelectedRecord(null)}
          className="min-h-[40px] inline-flex items-center gap-2 text-sm font-medium text-[#234B36] hover:underline underline-offset-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {s.historyBack}
        </button>

        {loadingDetail && (
          <div className="flex items-center gap-2 text-xs text-[#565E55]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{s.historyViewDetails}...</span>
          </div>
        )}

        {detailError && (
          <p role="alert" className="text-xs text-[#8A2C2C]">
            {detailError}
          </p>
        )}

        <DiagnosisReportCard
          result={selectedRecord.result_json}
          strings={s}
          previewImageUrl={selectedRecord.signed_image_url}
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-8"
    >
      <div className="border-b border-[#E8EAE3] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820]">
            {s.historyTitle}
          </h1>
          <p className="text-sm text-[#565E55]">{s.historySubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          className="min-h-[44px] px-4 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <ScanLine className="w-4 h-4" />
          {s.historyStartScan}
        </button>
      </div>

      {schemaMissing && (
        <div
          role="status"
          className="bg-[#FDF9F0] border border-[#E5CFA0] rounded-xl px-5 py-4 text-xs text-[#7D5A1C] leading-relaxed"
        >
          {s.historySchemaMissing}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-[#E8EAE3]/60 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-10 text-center space-y-3">
          <History className="w-7 h-7 text-[#719477] mx-auto" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-semibold text-[#202820]">
            {s.historyEmptyTitle}
          </h2>
          <p className="text-sm text-[#565E55] max-w-md mx-auto leading-relaxed">
            {s.historyEmptyBody}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filter Controls */}
          <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#565E55]">
                  {s.historyFilterCropLabel}
                </span>
                <select
                  value={cropFilter}
                  onChange={(e) => setCropFilter(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
                >
                  <option value="all">{s.historyFilterAllCrops}</option>
                  {cropOptions.map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#565E55]">
                  {s.historyFilterSeverityLabel}
                </span>
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value as SeverityFilterKey)}
                  className="w-full min-h-[42px] px-3 py-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
                >
                  <option value="all">{s.historyFilterAllSeverities}</option>
                  <option value="low">{s.severityValues.low}</option>
                  <option value="moderate">{s.severityValues.moderate}</option>
                  <option value="high">{s.severityValues.high}</option>
                  <option value="uncertain">{s.severityValues.uncertain}</option>
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-4 pt-1 lg:pt-0">
              <p className="text-xs text-[#565E55] tabular-nums whitespace-nowrap">
                {s.historyFilterCount}{' '}
                <strong className="font-semibold text-[#202820]">
                  {filteredRecords.length}
                </strong>{' '}
                / {records.length}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#234B36] hover:bg-[#F3F5F0] border border-[#DCE2D7] rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  {s.historyFilterClear}
                </button>
              )}
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-10 text-center space-y-3">
              <History className="w-6 h-6 text-[#719477] mx-auto" strokeWidth={1.6} />
              <h2 className="font-display text-xl font-semibold text-[#202820]">
                {s.historyFilterEmptyTitle}
              </h2>
              <p className="text-sm text-[#565E55] max-w-md mx-auto leading-relaxed">
                {s.historyFilterEmptyBody}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] px-4 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer"
              >
                {s.historyFilterClear}
              </button>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl divide-y divide-[#E8EAE3]">
              {filteredRecords.map((item) => {
                const pct = Math.round(
                  Math.max(0, Math.min(1, item.confidence)) * 100
                );
                const isLow = item.result_json?.low_confidence || item.confidence < 0.6;
                const severity = getEffectiveSeverity(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenDetail(item)}
                    className="w-full p-5 sm:p-6 text-left hover:bg-[#F8F8F4]/70 transition-colors cursor-pointer flex items-center gap-4"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-[#E8EAE3] bg-[#F8F8F4] shrink-0 flex items-center justify-center">
                      {item.signed_image_url ? (
                        <img
                          src={item.signed_image_url}
                          alt={item.crop_name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <History className="w-5 h-5 text-[#777F76]" strokeWidth={1.5} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#565E55]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#234B36]">
                          {isLow && <AlertTriangle className="w-3.5 h-3.5 text-[#9A6F26]" />}
                          {isLow ? s.historyLowConfidenceTag : item.crop_name}
                        </span>
                        <span className="tabular-nums">{formatDate(item.created_at)}</span>
                      </div>
                      <h2 className="font-display text-lg font-semibold text-[#202820] truncate">
                        {isLow
                          ? s.uncertainProblemHeading
                          : item.result_json?.likely_problem || item.crop_name}
                      </h2>
                      <p className="text-xs text-[#565E55] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{item.crop_name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full ${SEVERITY_DOT_CLASS[severity]}`}
                          />
                          {s.severityLabel}: {s.severityValues[severity]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {s.confidenceLabel}: {pct}%
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#234B36] font-medium">
                          {s.historyViewDetails} →
                        </span>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
