import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Session } from '@supabase/supabase-js';
import {
  Camera,
  Check,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { Language, WeatherResponse } from '../../types';
import { DiagnosisResultPayload } from '../../types/diagnosis';
import {
  FarmRecord,
  FieldCropRecord,
  FieldRecord,
} from '../../types/onboarding';
import { DIAGNOSIS_STRINGS } from '../../i18n/diagnosisTranslations';
import {
  CROP_GROWTH_STAGES,
  CROP_SUGGESTIONS,
  findLabel,
  SOIL_OPTIONS,
} from '../../data/indianFarming';
import { formatWeatherSummaryForAI } from '../../lib/weatherCodes';
import { DiagnosisReportCard } from './DiagnosisReportCard';

interface CropDiseaseScannerProps {
  session: Session;
  language: Language;
  farms: FarmRecord[];
  fields: FieldRecord[];
  crops: FieldCropRecord[];
  weather: WeatherResponse | null;
  locationLabel: string;
  onDiagnosisSaved: () => Promise<void> | void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const;
const MAX_BYTES = 5 * 1024 * 1024;
type NormalizedMime = 'image/jpeg' | 'image/png' | 'image/webp';

function normalizeFileMime(type: string, filename: string): NormalizedMime | null {
  const t = type.toLowerCase();
  if (t === 'image/jpeg' || t === 'image/jpg') return 'image/jpeg';
  if (t === 'image/png') return 'image/png';
  if (t === 'image/webp') return 'image/webp';
  const ext = filename.toLowerCase().split('.').pop();
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CropDiseaseScanner({
  session,
  language,
  farms,
  fields,
  crops,
  weather,
  locationLabel,
  onDiagnosisSaved,
}: CropDiseaseScannerProps) {
  const s = DIAGNOSIS_STRINGS[language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Step 1: Registered field / crop selection
  const [selectedFieldId, setSelectedFieldId] = useState<string>(
    fields[0]?.id ?? 'manual'
  );
  const userChangedFieldRef = useRef(false);
  const [selectedCropName, setSelectedCropName] = useState<string>('');
  const [cropConfirmed, setCropConfirmed] = useState(false);

  // Sync initial registered field if workspace finishes loading after mount
  useEffect(() => {
    if (!userChangedFieldRef.current && selectedFieldId === 'manual' && fields.length > 0) {
      setSelectedFieldId(fields[0].id);
    }
  }, [fields, selectedFieldId]);

  // Step 2: Leaf photo state
  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<NormalizedMime | null>(null);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  // Step 4: Optional symptom context
  const [symptomWhen, setSymptomWhen] = useState('unsure');
  const [selectedSigns, setSelectedSigns] = useState<string[]>([]);
  const [symptomNotes, setSymptomNotes] = useState('');
  const [includeWeather, setIncludeWeather] = useState(true);

  // Analysis & save state
  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResultPayload | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedField =
    selectedFieldId !== 'manual'
      ? fields.find((f) => f.id === selectedFieldId) ?? null
      : null;
  const selectedFarm = selectedField
    ? farms.find((fm) => fm.id === selectedField.farm_id) ?? null
    : null;
  const fieldCrops = selectedField
    ? crops.filter((c) => c.field_id === selectedField.id)
    : [];

  // Auto-fill crop name when switching to a registered field with recorded crops
  useEffect(() => {
    if (selectedField) {
      const firstCrop = crops.find((c) => c.field_id === selectedField.id);
      if (firstCrop) {
        setSelectedCropName(firstCrop.crop_name);
        setCropConfirmed(false);
      }
    }
  }, [selectedFieldId, selectedField, crops]);

  // Animated progress step ticker during live Gemini request
  useEffect(() => {
    if (!analyzing) {
      setStageIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setStageIndex((prev) =>
        prev < s.analyzingStages.length - 1 ? prev + 1 : prev
      );
    }, 1800);
    return () => clearInterval(timer);
  }, [analyzing, s.analyzingStages.length]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    setError(null);
    setSaveError(null);

    const isAllowedMime =
      ALLOWED_TYPES.includes(file.type.toLowerCase() as (typeof ALLOWED_TYPES)[number]) ||
      normalizeFileMime(file.type, file.name) !== null;
    const normalized = normalizeFileMime(file.type, file.name);

    if (!isAllowedMime || !normalized) {
      setFileError(s.invalidFormat);
      return;
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      setFileError(s.fileTooLarge);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl || !dataUrl.startsWith('data:image/')) {
        setFileError(s.fileUnreadable);
        return;
      }
      setPreviewUrl(dataUrl);
      setImageBase64(dataUrl);
      setMimeType(normalized);
      setFileMeta({ name: file.name, size: file.size });
      setResult(null);
      setSaved(false);
      setSaveError(null);
    };
    reader.onerror = () => setFileError(s.fileUnreadable);
    reader.readAsDataURL(file);
  };

  const onFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const resetPhoto = () => {
    setPreviewUrl(null);
    setImageBase64(null);
    setMimeType(null);
    setFileMeta(null);
    setFileError(null);
    setError(null);
    setResult(null);
    setSaved(false);
    setSaveError(null);
  };

  const toggleSign = (id: string) => {
    setSelectedSigns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFileError(null);
    setSaveError(null);

    if (!imageBase64 || !mimeType) {
      setFileError(s.dropTitle);
      return;
    }
    if (!selectedCropName.trim()) {
      setError(s.cropNameRequired);
      return;
    }

    setAnalyzing(true);
    setResult(null);
    setSaved(false);

    const matchedCropRecord = fieldCrops.find(
      (c) => c.crop_name.toLowerCase() === selectedCropName.trim().toLowerCase()
    );
    const soilRaw = selectedField?.soil_type || selectedFarm?.soil_type || undefined;
    const soilLabel = soilRaw ? findLabel(SOIL_OPTIONS, soilRaw, 'en') : undefined;
    const stageLabel = matchedCropRecord
      ? findLabel(CROP_GROWTH_STAGES, matchedCropRecord.growth_stage, 'en')
      : undefined;

    const whenLabel = s.symptomWhenOptions.find((o) => o.id === symptomWhen)?.label;
    const signLabels = s.symptomChecks
      .filter((c) => selectedSigns.includes(c.id))
      .map((c) => c.label);

    const weatherSummary =
      includeWeather && weather
        ? formatWeatherSummaryForAI(weather, locationLabel)
        : undefined;

    try {
      const res = await fetch('/api/v1/diagnosis/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          language,
          cropName: selectedCropName.trim(),
          fieldId: selectedField?.id ?? null,
          soilType: soilLabel,
          growthStage: stageLabel,
          locationLabel: locationLabel || undefined,
          symptomWhen: symptomWhen !== 'unsure' ? whenLabel : undefined,
          symptomSigns: signLabels.length > 0 ? signLabels : undefined,
          symptomNotes: symptomNotes.trim() || undefined,
          weatherSummary,
          saveToHistory: false,
        }),
      });

      const data = await res.json();
      if (res.status === 401) {
        setError(s.authRequired);
        return;
      }
      if (!res.ok) {
        setError(data?.error || s.errorGeneric);
        return;
      }

      setResult(data.result as DiagnosisResultPayload);
    } catch {
      setError(s.errorGeneric);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!result || !imageBase64 || !mimeType || saved) return;
    setSaving(true);
    setSaveError(null);

    try {
      const res = await fetch('/api/v1/diagnosis/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          fieldId: selectedField?.id ?? null,
          cropName: selectedCropName.trim() || result.crop,
          language,
          result,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data?.code === 'SCHEMA_MISSING') {
          setSaveError(s.schemaMissingSave);
        } else {
          setSaveError(data?.error || s.saveError);
        }
        return;
      }

      setSaved(true);
      await onDiagnosisSaved();
    } catch {
      setSaveError(s.saveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="space-y-2 border-b border-[#E8EAE3] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#202820] tracking-tight">
          {s.title}
        </h1>
        <p className="text-sm sm:text-base text-[#565E55] max-w-2xl">
          {s.subtitle}
        </p>
      </div>

      {/* Agricultural Safety Banner */}
      <div className="bg-[#FFFFFF] border border-[#D5A85C] rounded-xl p-4 sm:p-5 flex items-start gap-3.5">
        <ShieldAlert className="w-5 h-5 text-[#9A6F26] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#202820]">{s.safetyTitle}</p>
          <p className="text-xs sm:text-sm text-[#565E55] leading-relaxed">
            {s.safetyBody}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left Form Column */}
        <form
          onSubmit={handleAnalyze}
          className="xl:col-span-5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 space-y-6"
        >
          {/* Hidden inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={onFileInputChange}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            capture="environment"
            className="hidden"
            onChange={onFileInputChange}
          />

          {/* Step 1: Select registered field */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold text-[#234B36] uppercase tracking-wider">
              {s.stepField}
            </h2>
            <select
              aria-label={s.fieldSelectLabel}
              value={selectedFieldId}
              onChange={(e) => {
                userChangedFieldRef.current = true;
                setSelectedFieldId(e.target.value);
              }}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
            >
              {fields.map((fld) => {
                const fm = farms.find((f) => f.id === fld.farm_id);
                return (
                  <option key={fld.id} value={fld.id}>
                    {fm ? `${fm.name} — ` : ''}
                    {fld.name}
                  </option>
                );
              })}
              <option value="manual">{s.manualFieldOption}</option>
            </select>
            {selectedField && (
              <p className="text-xs text-[#565E55]">
                {s.registeredCropHint}
                {selectedField.soil_type || selectedFarm?.soil_type
                  ? ` · ${s.soilLabel}: ${findLabel(
                      SOIL_OPTIONS,
                      selectedField.soil_type || selectedFarm?.soil_type || '',
                      language
                    )}`
                  : ''}
              </p>
            )}
          </div>

          {/* Step 2: Drag-and-drop & mobile camera upload */}
          <div className="space-y-3 border-t border-[#E8EAE3] pt-5">
            <h2 className="text-xs font-semibold text-[#234B36] uppercase tracking-wider">
              {s.stepPhoto}
            </h2>

            {!previewUrl ? (
              <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`border border-dashed rounded-xl p-6 text-center space-y-4 transition-colors ${
                  dragActive
                    ? 'border-[#234B36] bg-[#EFF4F0]'
                    : 'border-[#C8CEBE] bg-[#F8F8F4]'
                }`}
              >
                <div className="w-11 h-11 rounded-full bg-[#E8EAE3] text-[#234B36] flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#202820]">
                    {dragActive ? s.dropActive : s.dropTitle}
                  </p>
                  <p className="text-xs text-[#565E55]">{s.dropHint}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    {s.choosePhoto}
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    {s.takePhoto}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#E8EAE3] border border-[#E8EAE3]">
                  <img
                    src={previewUrl}
                    alt={selectedCropName || 'Uploaded crop leaf'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#565E55]">
                  <span className="truncate max-w-[200px]">{fileMeta?.name}</span>
                  <span className="tabular-nums">
                    {fileMeta ? formatBytes(fileMeta.size) : ''}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#234B36] border border-[#D4D9CD] rounded-lg hover:bg-[#EFF1EA] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {s.replacePhoto}
                  </button>
                  <button
                    type="button"
                    onClick={resetPhoto}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#565E55] hover:text-[#8A2C2C] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {s.removePhoto}
                  </button>
                </div>
              </div>
            )}

            {fileError && (
              <p role="alert" className="text-xs font-medium text-[#8A2C2C]">
                {fileError}
              </p>
            )}
          </div>

          {/* Step 3: Confirm crop name */}
          <div className="space-y-3 border-t border-[#E8EAE3] pt-5">
            <h2 className="text-xs font-semibold text-[#234B36] uppercase tracking-wider">
              {s.stepConfirm}
            </h2>
            <datalist id="scanner-crop-suggestions">
              {CROP_SUGGESTIONS.map((c) => (
                <option key={c.id} value={c[language]} />
              ))}
            </datalist>
            <input
              type="text"
              required
              list="scanner-crop-suggestions"
              value={selectedCropName}
              onChange={(e) => {
                setSelectedCropName(e.target.value);
                setCropConfirmed(false);
              }}
              placeholder={s.cropNamePlaceholder}
              maxLength={120}
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820] placeholder:text-[#777F76]"
            />
            {fieldCrops.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {fieldCrops.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCropName(c.crop_name);
                      setCropConfirmed(true);
                    }}
                    className={`min-h-[32px] px-2.5 py-1 text-xs rounded-md border cursor-pointer transition-colors ${
                      selectedCropName === c.crop_name
                        ? 'bg-[#EFF4F0] border-[#234B36] text-[#234B36] font-medium'
                        : 'bg-[#FFFFFF] border-[#E8EAE3] text-[#565E55] hover:border-[#C8CEBE]'
                    }`}
                  >
                    {c.crop_name}
                  </button>
                ))}
              </div>
            )}
            <label className="flex items-start gap-2.5 text-xs text-[#565E55] cursor-pointer">
              <input
                type="checkbox"
                checked={cropConfirmed}
                onChange={(e) => setCropConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#234B36] w-4 h-4 shrink-0"
              />
              <span>{s.confirmCropCheck}</span>
            </label>
          </div>

          {/* Step 4: Optional symptom questions */}
          <div className="space-y-4 border-t border-[#E8EAE3] pt-5">
            <h2 className="text-xs font-semibold text-[#234B36] uppercase tracking-wider">
              {s.stepSymptoms}
            </h2>

            <div className="space-y-1.5">
              <label
                htmlFor="symptom-when"
                className="block text-xs font-medium text-[#565E55]"
              >
                {s.symptomWhenLabel}
              </label>
              <select
                id="symptom-when"
                value={symptomWhen}
                onChange={(e) => setSymptomWhen(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 bg-[#F8F8F4] border border-[#D4D9CD] rounded-lg text-sm text-[#202820]"
              >
                {s.symptomWhenOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#565E55]">
                {s.symptomChecksLabel}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {s.symptomChecks.map((chk) => {
                  const checked = selectedSigns.includes(chk.id);
                  return (
                    <button
                      key={chk.id}
                      type="button"
                      onClick={() => toggleSign(chk.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-left text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#EFF4F0] border-[#234B36] text-[#234B36] font-medium'
                          : 'bg-[#F8F8F4] border-[#E8EAE3] text-[#565E55] hover:border-[#C8CEBE]'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#234B36] border-[#234B36] text-white'
                            : 'border-[#B8C0B0] bg-white'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                      </span>
                      <span className="truncate">{chk.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="symptom-notes"
                className="block text-xs font-medium text-[#565E55]"
              >
                {s.symptomNotesLabel}
              </label>
              <textarea
                id="symptom-notes"
                rows={3}
                value={symptomNotes}
                onChange={(e) => setSymptomNotes(e.target.value)}
                maxLength={1000}
                placeholder={s.symptomNotesPlaceholder}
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
                  {s.includeWeatherLabel} ({locationLabel || 'Open-Meteo'},{' '}
                  {Math.round(weather.current.temperatureC)}°C)
                </span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={analyzing || !previewUrl || !selectedCropName.trim()}
            className="w-full min-h-[48px] px-5 py-3 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {analyzing ? s.analyzingStages[stageIndex] : s.analyzeButton}
          </button>
        </form>

        {/* Right Results Column */}
        <div className="xl:col-span-7 space-y-6">
          {/* Multi-stage analysis progress animation */}
          {analyzing && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <p className="font-display text-xl font-semibold text-[#234B36]">
                  {s.analyzingStages[stageIndex]}
                </p>
                <div className="h-1.5 w-full rounded-full bg-[#EFF1EA] overflow-hidden mt-3">
                  <motion.div
                    initial={{ width: '12%' }}
                    animate={{
                      width: `${Math.round(
                        ((stageIndex + 1) / s.analyzingStages.length) * 100
                      )}%`,
                    }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full bg-[#234B36] rounded-full"
                  />
                </div>
              </div>
              <ul className="divide-y divide-[#E8EAE3] text-sm">
                {s.analyzingStages.map((label, idx) => {
                  const done = idx < stageIndex;
                  const active = idx === stageIndex;
                  return (
                    <li
                      key={idx}
                      className={`py-3 flex items-center gap-3 ${
                        done || active ? 'text-[#202820]' : 'text-[#777F76]'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 text-[10px] font-mono ${
                          done
                            ? 'bg-[#234B36] border-[#234B36] text-white'
                            : active
                            ? 'border-[#234B36] text-[#234B36]'
                            : 'border-[#DCE0D5] text-[#777F76]'
                        }`}
                      >
                        {done ? <Check className="w-3 h-3" /> : idx + 1}
                      </span>
                      <span className={active ? 'font-medium' : ''}>{label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {!analyzing && error && (
            <div
              role="alert"
              className="bg-[#FFFFFF] border border-[#D4A5A5] rounded-xl p-6 space-y-2"
            >
              <h2 className="text-base font-semibold text-[#8A2C2C]">
                {s.errorTitle}
              </h2>
              <p className="text-sm text-[#565E55] leading-relaxed">{error}</p>
            </div>
          )}

          {!analyzing && !error && !result && (
            <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-8 sm:p-10 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#202820]">
                {s.photoTipsTitle}
              </h2>
              <ul className="divide-y divide-[#E8EAE3] text-sm text-[#565E55]">
                {s.photoTips.map((tip, i) => (
                  <li key={i} className="py-3.5 flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[#234B36] shrink-0">
                      0{i + 1}
                    </span>
                    <span className="leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!analyzing && result && (
            <DiagnosisReportCard
              result={result}
              strings={s}
              previewImageUrl={previewUrl}
              saved={saved}
              saving={saving}
              saveError={saveError}
              onSave={handleSave}
              onRetake={resetPhoto}
            />
          )}
        </div>
      </div>
    </motion.div>
  );
}
