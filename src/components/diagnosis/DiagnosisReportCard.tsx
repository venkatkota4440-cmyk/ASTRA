import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Download,
  Loader2,
  RefreshCw,
  Share2,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { DiagnosisResultPayload } from '../../types/diagnosis';
import { DiagnosisStrings } from '../../i18n/diagnosisTranslations';

interface DiagnosisReportCardProps {
  result: DiagnosisResultPayload;
  strings: DiagnosisStrings;
  previewImageUrl?: string | null;
  saved?: boolean;
  saving?: boolean;
  saveError?: string | null;
  onSave?: () => void;
  onRetake?: () => void;
}

function buildPlainTextReport(
  result: DiagnosisResultPayload,
  strings: DiagnosisStrings
): string {
  const pct = Math.round(result.confidence * 100);
  const dateStr = new Date(result.analyzed_at).toLocaleString(
    result.language === 'te' ? 'te-IN' : 'en-IN'
  );

  const lines: string[] = [
    'PantaMitra AI — Crop Leaf Observation Report',
    '===========================================',
    `${strings.historyDateLabel}: ${dateStr}`,
    `${strings.cropNameLabel}: ${result.crop}`,
    `Language: ${result.language === 'te' ? 'Telugu' : 'English'}`,
    `${strings.confidenceLabel}: ${pct}% (${strings.confidenceDisclaimer})`,
    '',
  ];

  if (result.low_confidence) {
    lines.push(`[!] ${strings.lowConfidenceTitle}`);
    lines.push(strings.lowConfidenceBody);
    lines.push('');
  } else {
    lines.push(`Possible observation: ${result.likely_problem}`);
    if (result.severity) {
      lines.push(`${strings.severityLabel}: ${strings.severityValues[result.severity]}`);
    }
    lines.push('');
  }

  if (result.visible_symptoms.length > 0) {
    lines.push(`${strings.symptomsHeading}:`);
    result.visible_symptoms.forEach((s) => lines.push(`- ${s}`));
    lines.push('');
  }

  if (result.alternative_causes.length > 0) {
    lines.push(`${strings.alternativesHeading}:`);
    result.alternative_causes.forEach((c) => lines.push(`- ${c}`));
    lines.push('');
  }

  if (result.next_steps.length > 0) {
    lines.push(`${strings.nextStepsHeading}:`);
    result.next_steps.forEach((n) => lines.push(`- ${n}`));
    lines.push('');
  }

  if (result.additional_questions.length > 0) {
    lines.push(`${strings.questionsHeading}:`);
    result.additional_questions.forEach((q) => lines.push(`- ${q}`));
    lines.push('');
  }

  if (result.weather_note) {
    lines.push(`${strings.weatherNoteHeading}: ${result.weather_note}`);
    lines.push('');
  }

  lines.push(
    result.expert_review_required ? strings.expertReviewYes : strings.expertReviewNo
  );
  lines.push('');
  lines.push(`${strings.safetyFooterTitle}: ${strings.safetyFooterBody}`);

  return lines.join('\n');
}

export function DiagnosisReportCard({
  result,
  strings,
  previewImageUrl,
  saved = false,
  saving = false,
  saveError = null,
  onSave,
  onRetake,
}: DiagnosisReportCardProps) {
  const [copiedNotice, setCopiedNotice] = useState(false);

  const confidencePercent = Math.round(
    Math.max(0, Math.min(1, result.confidence)) * 100
  );
  const isLow = result.low_confidence;

  const formattedDate = new Date(result.analyzed_at).toLocaleString(
    result.language === 'te' ? 'te-IN' : 'en-IN',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  );

  const handleDownload = () => {
    const content = buildPlainTextReport(result, strings);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeCrop = result.crop.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32) || 'crop';
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pantamitra_${safeCrop}_${Date.now()}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleShare = async () => {
    const text = buildPlainTextReport(result, strings);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `PantaMitra AI — ${result.crop}`,
          text,
        });
        return;
      } catch {
        // User cancelled share or share unsupported for payload — fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-7"
    >
      {/* Low-Confidence / Unclear Image Warning */}
      {isLow && (
        <div
          role="alert"
          className="bg-[#FDF9F0] border border-[#D5A85C] rounded-xl p-4 sm:p-5 flex items-start gap-3.5"
        >
          <AlertTriangle className="w-5 h-5 text-[#9A6F26] shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#5E4212]">
              {strings.lowConfidenceTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#6E5019] leading-relaxed">
              {strings.lowConfidenceBody}
            </p>
          </div>
        </div>
      )}

      {/* Result Header + Metadata */}
      <div className="flex flex-col sm:flex-row gap-5 justify-between border-b border-[#E8EAE3] pb-6">
        <div className="space-y-2.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#565E55]">
            <span className="font-medium text-[#234B36]">
              {strings.resultEyebrow}
            </span>
            <span aria-hidden="true">·</span>
            <span>{result.crop}</span>
            {!isLow && result.severity && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {strings.severityLabel}:{' '}
                  <strong className="text-[#202820] font-medium">
                    {strings.severityValues[result.severity]}
                  </strong>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formattedDate}</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820] leading-snug">
            {isLow ? strings.uncertainProblemHeading : result.likely_problem}
          </h2>
        </div>

        {previewImageUrl && (
          <div className="w-28 h-24 sm:w-32 sm:h-24 rounded-lg overflow-hidden border border-[#E8EAE3] bg-[#F8F8F4] shrink-0">
            <img
              src={previewImageUrl}
              alt={result.crop}
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* AI-Estimated Confidence Indicator */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-[#202820]">
            {strings.confidenceLabel}
          </span>
          <span className="font-mono text-sm font-semibold text-[#234B36] tabular-nums">
            {confidencePercent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={confidencePercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={strings.confidenceLabel}
          className="h-2.5 w-full rounded-full bg-[#EFF1EA] overflow-hidden"
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${confidencePercent}%` }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={`h-full rounded-full ${
              isLow ? 'bg-[#D5A85C]' : 'bg-[#234B36]'
            }`}
          />
        </div>
        <p className="text-xs text-[#565E55] leading-relaxed">
          {strings.confidenceDisclaimer}
        </p>
      </section>

      {/* Visible Symptoms & Alternative Possible Causes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#E8EAE3] pt-6">
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#202820]">
            {strings.symptomsHeading}
          </h3>
          {result.visible_symptoms.length === 0 ? (
            <p className="text-xs text-[#565E55]">—</p>
          ) : (
            <ul className="space-y-2 text-sm text-[#202820]">
              {result.visible_symptoms.map((sym, i) => (
                <li key={i} className="leading-relaxed">
                  — {sym}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#202820]">
            {strings.alternativesHeading}
          </h3>
          {result.alternative_causes.length === 0 ? (
            <p className="text-xs text-[#565E55]">—</p>
          ) : (
            <ul className="space-y-2 text-sm text-[#565E55]">
              {result.alternative_causes.map((alt, i) => (
                <li key={i} className="leading-relaxed">
                  — {alt}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Safe Non-Chemical Next Steps */}
      {result.next_steps.length > 0 && (
        <section className="space-y-3 border-t border-[#E8EAE3] pt-6">
          <h3 className="text-sm font-semibold text-[#202820]">
            {strings.nextStepsHeading}
          </h3>
          <ol className="space-y-2.5 text-sm text-[#202820]">
            {result.next_steps.map((step, i) => (
              <li key={i} className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#234B36] shrink-0">
                  0{i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Additional Questions */}
      {result.additional_questions.length > 0 && (
        <section className="space-y-2.5 border-t border-[#E8EAE3] pt-6">
          <h3 className="text-sm font-semibold text-[#202820]">
            {strings.questionsHeading}
          </h3>
          <ul className="space-y-2 text-sm text-[#565E55]">
            {result.additional_questions.map((q, i) => (
              <li key={i} className="leading-relaxed">
                — {q}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Verified Weather Note (only if real Open-Meteo data was provided) */}
      {result.weather_note && (
        <section className="border-t border-[#E8EAE3] pt-5 space-y-1">
          <h3 className="text-xs font-medium text-[#565E55]">
            {strings.weatherNoteHeading}
          </h3>
          <p className="text-sm text-[#202820] leading-relaxed">
            {result.weather_note}
          </p>
        </section>
      )}

      {/* Expert Inspection & Agricultural Safety Footer */}
      <section className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-xl p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <UserCheck className="w-4 h-4 text-[#234B36] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-medium text-[#202820] leading-relaxed">
            {result.expert_review_required
              ? strings.expertReviewYes
              : strings.expertReviewNo}
          </p>
        </div>
        <div className="flex items-start gap-2.5 border-t border-[#E8EAE3] pt-3">
          <ShieldAlert className="w-4 h-4 text-[#9A6F26] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#202820]">
              {strings.safetyFooterTitle}
            </p>
            <p className="text-xs text-[#565E55] leading-relaxed">
              {strings.safetyFooterBody}
            </p>
          </div>
        </div>
      </section>

      {saveError && (
        <p
          role="alert"
          className="text-xs text-[#8A2C2C] bg-[#FDF4F4] border border-[#DFB6B6] rounded-lg px-4 py-3"
        >
          {saveError}
        </p>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        {onSave && (
          <button
            type="button"
            disabled={saved || saving}
            onClick={onSave}
            className={`min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-default ${
              saved
                ? 'bg-[#EFF4F0] border border-[#BBD0C0] text-[#234B36]'
                : 'bg-[#234B36] text-white hover:bg-[#1B3B2A] disabled:opacity-60'
            }`}
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : saved ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <BookmarkPlus className="w-4 h-4" />
            )}
            {saving
              ? strings.savingButton
              : saved
              ? strings.savedButton
              : strings.saveButton}
          </button>
        )}

        <button
          type="button"
          onClick={handleDownload}
          className="min-h-[44px] px-4 py-2.5 bg-[#FFFFFF] border border-[#D4D9CD] text-[#202820] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Download className="w-4 h-4" />
          {strings.downloadReport}
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="min-h-[44px] px-4 py-2.5 bg-[#FFFFFF] border border-[#D4D9CD] text-[#202820] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          {copiedNotice ? (
            <Check className="w-4 h-4 text-[#234B36]" />
          ) : (
            <Share2 className="w-4 h-4" />
          )}
          {copiedNotice ? strings.copiedReport : strings.shareReport}
        </button>

        {onRetake && (
          <button
            type="button"
            onClick={onRetake}
            className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-[#234B36] hover:underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {isLow ? strings.retakePhotoButton : strings.newScan}
          </button>
        )}
      </div>
    </motion.article>
  );
}
