import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Session, SupabaseClient } from '@supabase/supabase-js';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  LocateFixed,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { Language } from '../../types';
import {
  AreaUnit,
  FarmerProfile,
  OnboardingCropDraft,
  OnboardingDraft,
} from '../../types/onboarding';
import { ONBOARDING_STRINGS } from '../../i18n/onboardingTranslations';
import { FARMING_DISTRICTS } from '../../data/districts';
import {
  CROP_GROWTH_STAGES,
  CROP_SUGGESTIONS,
  findLabel,
  INDIAN_STATES,
  IRRIGATION_TYPES,
  SOIL_OPTIONS,
} from '../../data/indianFarming';
import { completeFarmerOnboarding } from '../../lib/supabaseClient';
import { BrandMark } from '../auth/BrandMark';

interface OnboardingWizardProps {
  supabase: SupabaseClient;
  session: Session;
  profile: FarmerProfile | null;
  language: Language;
  isEditing?: boolean;
  onLanguageChange: (lang: Language) => void;
  onCompleted: (profile: FarmerProfile) => void;
  onSignOut: () => Promise<void>;
}

const TOTAL_STEPS = 5;
const PHONE_REGEX = /^(?:\+?91)?[6-9]\d{9}$/;
const PIN_REGEX = /^[1-9]\d{5}$/;

function createEmptyCrop(): OnboardingCropDraft {
  return {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cropName: '',
    variety: '',
    sowingDate: '',
    cultivationArea: '',
    growthStage: 'vegetative',
  };
}

function buildInitialDraft(
  profile: FarmerProfile | null,
  session: Session,
  language: Language
): OnboardingDraft {
  const defaultName =
    profile?.full_name ||
    (session.user.user_metadata?.full_name as string | undefined) ||
    '';
  const defaultPhone =
    profile?.phone ||
    (session.user.user_metadata?.phone as string | undefined) ||
    '';

  return {
    step: 1,
    fullName: defaultName,
    phone: defaultPhone,
    preferredLanguage: language,
    village: profile?.village || '',
    district: profile?.district || '',
    state: profile?.state || 'Andhra Pradesh',
    pinCode: profile?.pin_code || '',
    farmName: language === 'te' ? 'ప్రధాన పొలం' : 'Main Farm',
    useGps: false,
    latitude: null,
    longitude: null,
    totalArea: '',
    areaUnit: 'acres',
    soilType: 'black_cotton',
    irrigationType: 'rainfed',
    farmingExperience:
      profile?.farming_experience_years !== null &&
      profile?.farming_experience_years !== undefined
        ? String(profile.farming_experience_years)
        : '',
    crops: [createEmptyCrop()],
  };
}

export function OnboardingWizard({
  supabase,
  session,
  profile,
  language,
  isEditing = false,
  onLanguageChange,
  onCompleted,
  onSignOut,
}: OnboardingWizardProps) {
  const draftKey = `pantamitra_onboarding_draft_${session.user.id}`;
  const strings = ONBOARDING_STRINGS[language];

  const [draft, setDraft] = useState<OnboardingDraft>(() => {
    try {
      const saved = window.localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<OnboardingDraft>;
        const base = buildInitialDraft(profile, session, language);
        return {
          ...base,
          ...parsed,
          crops:
            Array.isArray(parsed.crops) && parsed.crops.length > 0
              ? parsed.crops
              : base.crops,
          step:
            typeof parsed.step === 'number' && parsed.step >= 1 && parsed.step <= TOTAL_STEPS
              ? parsed.step
              : 1,
        };
      }
    } catch {
      // Ignore draft restore error
    }
    return buildInitialDraft(profile, session, language);
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Auto-save progress per authenticated farmer UID
  useEffect(() => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // Ignore storage error
    }
  }, [draft, draftKey]);

  const updateField = <K extends keyof OnboardingDraft>(
    key: K,
    value: OnboardingDraft[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const handleLanguagePick = (lang: Language) => {
    updateField('preferredLanguage', lang);
    onLanguageChange(lang);
  };

  const handleDistrictChange = (val: string) => {
    updateField('district', val);
    const matched = FARMING_DISTRICTS.find(
      (d) =>
        d.nameEn.toLowerCase() === val.toLowerCase() || d.nameTe === val
    );
    if (matched) {
      updateField('state', matched.stateEn);
    }
  };

  const handleRequestGps = () => {
    setGpsNotice(null);
    if (!navigator.geolocation) {
      setGpsNotice(strings.step2.gpsUnsupported);
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        setDraft((prev) => ({
          ...prev,
          useGps: true,
          latitude: Number(pos.coords.latitude.toFixed(5)),
          longitude: Number(pos.coords.longitude.toFixed(5)),
        }));
      },
      () => {
        setLocatingGps(false);
        setGpsNotice(strings.step2.gpsDenied);
      },
      { enableHighAccuracy: false, timeout: 9000 }
    );
  };

  const handleClearGps = () => {
    setDraft((prev) => ({
      ...prev,
      useGps: false,
      latitude: null,
      longitude: null,
    }));
  };

  const updateCrop = (
    localId: string,
    key: keyof OnboardingCropDraft,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      crops: prev.crops.map((c) =>
        c.localId === localId ? { ...c, [key]: value } : c
      ),
    }));
    setErrors((prev) => {
      const k = `crop_${localId}_${key}`;
      if (!prev[k]) return prev;
      const next = { ...prev };
      delete next[k];
      return next;
    });
  };

  const addCrop = () => {
    setDraft((prev) => ({ ...prev, crops: [...prev.crops, createEmptyCrop()] }));
  };

  const removeCrop = (localId: string) => {
    setDraft((prev) => ({
      ...prev,
      crops: prev.crops.length > 1 ? prev.crops.filter((c) => c.localId !== localId) : prev.crops,
    }));
  };

  const validateStep = (stepNumber: number): boolean => {
    const nextErrors: Record<string, string> = {};
    const v = strings.validation;

    if (stepNumber === 1) {
      if (draft.fullName.trim().length < 2) nextErrors.fullName = v.nameRequired;
      const cleanPhone = draft.phone.replace(/[\s-]/g, '');
      if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
        nextErrors.phone = v.phoneInvalid;
      }
      if (!draft.village.trim()) nextErrors.village = v.villageRequired;
      if (!draft.district.trim()) nextErrors.district = v.districtRequired;
      if (!draft.state.trim()) nextErrors.state = v.stateRequired;
      const cleanPin = draft.pinCode.trim();
      if (cleanPin && !PIN_REGEX.test(cleanPin)) {
        nextErrors.pinCode = v.pinInvalid;
      }
    }

    if (stepNumber === 2) {
      if (!draft.farmName.trim()) nextErrors.farmName = v.farmNameRequired;
      if (!draft.village.trim()) nextErrors.village = v.villageRequired;
      if (!draft.district.trim()) nextErrors.district = v.districtRequired;
      if (!draft.state.trim()) nextErrors.state = v.stateRequired;
    }

    if (stepNumber === 3) {
      const area = Number.parseFloat(draft.totalArea);
      if (!Number.isFinite(area) || area <= 0) {
        nextErrors.totalArea = v.areaInvalid;
      }
      if (!draft.soilType) nextErrors.soilType = v.soilRequired;
      if (!draft.irrigationType) nextErrors.irrigationType = v.irrigationRequired;
      if (draft.farmingExperience.trim()) {
        const exp = Number.parseInt(draft.farmingExperience.trim(), 10);
        if (!Number.isFinite(exp) || exp < 0 || exp > 90) {
          nextErrors.farmingExperience = v.experienceInvalid;
        }
      }
    }

    if (stepNumber === 4) {
      if (draft.crops.length === 0) {
        nextErrors.crops = v.cropRequired;
      }
      draft.crops.forEach((c) => {
        if (!c.cropName.trim()) {
          nextErrors[`crop_${c.localId}_cropName`] = v.cropNameRequired;
        }
        if (!c.sowingDate) {
          nextErrors[`crop_${c.localId}_sowingDate`] = v.sowingDateRequired;
        }
        const cArea = Number.parseFloat(c.cultivationArea);
        if (!Number.isFinite(cArea) || cArea <= 0) {
          nextErrors[`crop_${c.localId}_cultivationArea`] = v.cropAreaInvalid;
        }
        if (!c.growthStage) {
          nextErrors[`crop_${c.localId}_growthStage`] = v.stageRequired;
        }
      });
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    setSubmitError(null);
    if (!validateStep(draft.step)) return;
    if (draft.step < TOTAL_STEPS) {
      updateField('step', draft.step + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setSubmitError(null);
    if (draft.step > 1) {
      updateField('step', draft.step - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const jumpToStep = (target: number) => {
    setSubmitError(null);
    updateField('step', target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = async () => {
    setSubmitError(null);
    // Validate steps 1-4 before saving
    for (let s = 1; s <= 4; s += 1) {
      if (!validateStep(s)) {
        updateField('step', s);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await completeFarmerOnboarding(supabase, session.user, draft, {
        skipFarmCreate: isEditing,
      });
      if (res.errorCode || !res.profile) {
        if (res.errorCode === 'PGRST205') {
          setSubmitError(strings.step5.schemaMissing);
        } else {
          setSubmitError(res.errorMessage || strings.step5.saveError);
        }
        return;
      }

      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore storage error
      }
      onCompleted(res.profile);
    } catch {
      setSubmitError(strings.step5.saveError);
    } finally {
      setSubmitting(false);
    }
  };

  const totalAreaNum = Number.parseFloat(draft.totalArea) || 0;
  const totalCropArea = draft.crops.reduce(
    (sum, c) => sum + (Number.parseFloat(c.cultivationArea) || 0),
    0
  );
  const showAreaWarning =
    totalAreaNum > 0 && totalCropArea > totalAreaNum + 0.01;

  const stepLabels = [
    strings.steps.personal,
    strings.steps.location,
    strings.steps.farm,
    strings.steps.crops,
    strings.steps.confirm,
  ];

  const unitLabel =
    draft.areaUnit === 'acres' ? strings.step3.acres : strings.step3.hectares;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F4] text-[#202820]">
      {/* Minimal Header */}
      <header className="sticky top-0 z-20 bg-[#F8F8F4]/95 backdrop-blur-md border-b border-[#E8EAE3]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[#234B36] shrink-0">
            <BrandMark className="w-5 h-5" />
            <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap">
              {strings.brand}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleLanguagePick(language === 'en' ? 'te' : 'en')}
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-[#234B36] bg-[#FFFFFF] border border-[#DCE0D5] rounded-lg hover:bg-[#EFF1EA] cursor-pointer whitespace-nowrap"
            >
              {strings.switchLangLabel}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label={strings.logoutLabel}
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#565E55] hover:text-[#202820] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{strings.logoutLabel}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Progress Indicator */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-xs font-medium text-[#565E55] tabular-nums">
              {strings.stepOf
                .replace('{current}', String(draft.step))
                .replace('{total}', String(TOTAL_STEPS))}
            </p>
            <p className="text-xs text-[#565E55]">{strings.saveDraftNote}</p>
          </div>

          <div className="h-1.5 w-full bg-[#E8EAE3] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-[#234B36]"
              initial={false}
              animate={{ width: `${(draft.step / TOTAL_STEPS) * 100}%` }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          <ol className="grid grid-cols-5 gap-2">
            {stepLabels.map((label, idx) => {
              const num = idx + 1;
              const active = draft.step === num;
              const completed = draft.step > num;
              return (
                <li key={label} className="text-center">
                  <button
                    type="button"
                    disabled={num > draft.step}
                    onClick={() => num <= draft.step && jumpToStep(num)}
                    className={`w-full text-[11px] sm:text-xs font-medium truncate transition-colors ${
                      active
                        ? 'text-[#234B36]'
                        : completed
                          ? 'text-[#565E55] hover:text-[#234B36] cursor-pointer'
                          : 'text-[#777F76] cursor-default'
                    }`}
                  >
                    {completed ? `✓ ${label}` : `${num}. ${label}`}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Step Content Card */}
        <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-9">
          <AnimatePresence mode="wait">
            <motion.div
              key={draft.step}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* STEP 1 — Personal Information */}
              {draft.step === 1 && (
                <>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820]">
                      {strings.step1.title}
                    </h1>
                    <p className="text-sm text-[#565E55] leading-relaxed">
                      {strings.step1.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <label
                        htmlFor="ob-name"
                        className="block text-[13px] font-medium text-[#202820]"
                      >
                        {strings.step1.fullName}
                      </label>
                      <input
                        id="ob-name"
                        type="text"
                        value={draft.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder={strings.step1.fullNamePlaceholder}
                        className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      />
                      {errors.fullName && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="ob-phone"
                          className="text-[13px] font-medium text-[#202820]"
                        >
                          {strings.step1.phone}
                        </label>
                        <span className="text-xs text-[#565E55]">
                          {strings.step1.phoneHint}
                        </span>
                      </div>
                      <input
                        id="ob-phone"
                        type="tel"
                        value={draft.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        placeholder={strings.step1.phonePlaceholder}
                        className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      />
                      {errors.phone && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[13px] font-medium text-[#202820]">
                        {strings.step1.language}
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1EA] rounded-lg border border-[#E8EAE3]">
                        {(
                          [
                            { id: 'te' as Language, label: 'తెలుగు' },
                            { id: 'en' as Language, label: 'English' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleLanguagePick(opt.id)}
                            className={`min-h-[38px] text-xs font-medium rounded-md cursor-pointer transition-colors ${
                              draft.preferredLanguage === opt.id
                                ? 'bg-[#FFFFFF] text-[#234B36]'
                                : 'text-[#565E55]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="ob-village"
                        className="block text-[13px] font-medium text-[#202820]"
                      >
                        {strings.step1.village}
                      </label>
                      <input
                        id="ob-village"
                        type="text"
                        value={draft.village}
                        onChange={(e) => updateField('village', e.target.value)}
                        placeholder={strings.step1.villagePlaceholder}
                        className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      />
                      {errors.village && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.village}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="ob-district"
                        className="block text-[13px] font-medium text-[#202820]"
                      >
                        {strings.step1.district}
                      </label>
                      <input
                        id="ob-district"
                        type="text"
                        list="district-suggestions"
                        value={draft.district}
                        onChange={(e) => handleDistrictChange(e.target.value)}
                        placeholder={strings.step1.districtPlaceholder}
                        className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      />
                      <datalist id="district-suggestions">
                        {FARMING_DISTRICTS.map((d) => (
                          <option
                            key={d.id}
                            value={language === 'te' ? d.nameTe : d.nameEn}
                          />
                        ))}
                      </datalist>
                      {errors.district && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.district}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="ob-state"
                        className="block text-[13px] font-medium text-[#202820]"
                      >
                        {strings.step1.state}
                      </label>
                      <select
                        id="ob-state"
                        value={draft.state}
                        onChange={(e) => updateField('state', e.target.value)}
                        className="w-full min-h-[46px] px-3 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      >
                        <option value="">{strings.step1.statePlaceholder}</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s[language]}
                          </option>
                        ))}
                      </select>
                      {errors.state && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.state}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="ob-pin"
                          className="text-[13px] font-medium text-[#202820]"
                        >
                          {strings.step1.pinCode}
                        </label>
                        <span className="text-xs text-[#565E55]">
                          {strings.step1.optional}
                        </span>
                      </div>
                      <input
                        id="ob-pin"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={draft.pinCode}
                        onChange={(e) =>
                          updateField('pinCode', e.target.value.replace(/\D/g, ''))
                        }
                        placeholder={strings.step1.pinCodePlaceholder}
                        className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm tabular-nums outline-none focus:border-[#234B36]"
                      />
                      {errors.pinCode && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.pinCode}
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* STEP 2 — Farm Location */}
              {draft.step === 2 && (
                <>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820]">
                      {strings.step2.title}
                    </h1>
                    <p className="text-sm text-[#565E55] leading-relaxed">
                      {strings.step2.subtitle}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="ob-farm-name"
                      className="block text-[13px] font-medium text-[#202820]"
                    >
                      {strings.step2.farmName}
                    </label>
                    <input
                      id="ob-farm-name"
                      type="text"
                      value={draft.farmName}
                      onChange={(e) => updateField('farmName', e.target.value)}
                      placeholder={strings.step2.farmNamePlaceholder}
                      className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                    />
                    {errors.farmName && (
                      <p role="alert" className="text-xs text-[#9A2E2E]">
                        {errors.farmName}
                      </p>
                    )}
                  </div>

                  <div className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-xl p-5 space-y-3">
                    <div className="space-y-1">
                      <h2 className="text-sm font-semibold text-[#202820]">
                        {strings.step2.gpsCardTitle}
                      </h2>
                      <p className="text-xs text-[#565E55] leading-relaxed">
                        {strings.step2.gpsCardBody}
                      </p>
                    </div>

                    {draft.useGps &&
                    draft.latitude !== null &&
                    draft.longitude !== null ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <p className="text-xs text-[#234B36] font-medium tabular-nums">
                          {strings.step2.gpsSavedLabel}:{' '}
                          {draft.latitude.toFixed(4)}°N,{' '}
                          {draft.longitude.toFixed(4)}°E
                        </p>
                        <button
                          type="button"
                          onClick={handleClearGps}
                          className="text-xs text-[#565E55] hover:text-[#9A2E2E] underline underline-offset-4 cursor-pointer"
                        >
                          {strings.step2.clearGps}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestGps}
                        disabled={locatingGps}
                        className="min-h-[44px] px-4 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {locatingGps ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <LocateFixed className="w-4 h-4" />
                        )}
                        {locatingGps
                          ? strings.step2.locating
                          : strings.step2.useGpsButton}
                      </button>
                    )}

                    {gpsNotice && (
                      <p
                        role="status"
                        className="text-xs text-[#7D5A1C] leading-relaxed"
                      >
                        {gpsNotice}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4 pt-2 border-t border-[#E8EAE3]">
                    <div>
                      <h2 className="text-sm font-semibold text-[#202820]">
                        {strings.step2.manualTitle}
                      </h2>
                      <p className="text-xs text-[#565E55] mt-0.5">
                        {strings.step2.manualBody}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <input
                        type="text"
                        aria-label={strings.step2.village}
                        placeholder={strings.step2.village}
                        value={draft.village}
                        onChange={(e) => updateField('village', e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      />
                      <input
                        type="text"
                        aria-label={strings.step2.district}
                        placeholder={strings.step2.district}
                        value={draft.district}
                        onChange={(e) => handleDistrictChange(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      />
                      <select
                        aria-label={strings.step2.state}
                        value={draft.state}
                        onChange={(e) => updateField('state', e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      >
                        <option value="">{strings.step1.statePlaceholder}</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s[language]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-xs text-[#565E55]">
                      {strings.step2.privacyNote}
                    </p>
                  </div>
                </>
              )}

              {/* STEP 3 — Farm Information */}
              {draft.step === 3 && (
                <>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820]">
                      {strings.step3.title}
                    </h1>
                    <p className="text-sm text-[#565E55] leading-relaxed">
                      {strings.step3.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="ob-area"
                        className="block text-[13px] font-medium text-[#202820]"
                      >
                        {strings.step3.totalArea}
                      </label>
                      <input
                        id="ob-area"
                        type="number"
                        min="0.1"
                        step="0.1"
                        inputMode="decimal"
                        value={draft.totalArea}
                        onChange={(e) => updateField('totalArea', e.target.value)}
                        placeholder={strings.step3.totalAreaPlaceholder}
                        className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm tabular-nums outline-none focus:border-[#234B36]"
                      />
                      {errors.totalArea && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.totalArea}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[13px] font-medium text-[#202820]">
                        {strings.step3.areaUnit}
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1EA] rounded-lg border border-[#E8EAE3]">
                        {(
                          [
                            { id: 'acres' as AreaUnit, label: strings.step3.acres },
                            {
                              id: 'hectares' as AreaUnit,
                              label: strings.step3.hectares,
                            },
                          ] as const
                        ).map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => updateField('areaUnit', u.id)}
                            className={`min-h-[38px] text-xs font-medium rounded-md cursor-pointer transition-colors ${
                              draft.areaUnit === u.id
                                ? 'bg-[#FFFFFF] text-[#234B36]'
                                : 'text-[#565E55]'
                            }`}
                          >
                            {u.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="ob-soil"
                        className="block text-[13px] font-medium text-[#202820]"
                      >
                        {strings.step3.soilType}
                      </label>
                      <select
                        id="ob-soil"
                        value={draft.soilType}
                        onChange={(e) => updateField('soilType', e.target.value)}
                        className="w-full min-h-[46px] px-3 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      >
                        {SOIL_OPTIONS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s[language]}
                          </option>
                        ))}
                      </select>
                      {errors.soilType && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.soilType}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="ob-irrigation"
                        className="block text-[13px] font-medium text-[#202820]"
                      >
                        {strings.step3.irrigationType}
                      </label>
                      <select
                        id="ob-irrigation"
                        value={draft.irrigationType}
                        onChange={(e) =>
                          updateField('irrigationType', e.target.value)
                        }
                        className="w-full min-h-[46px] px-3 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                      >
                        {IRRIGATION_TYPES.map((ir) => (
                          <option key={ir.id} value={ir.id}>
                            {ir[language]}
                          </option>
                        ))}
                      </select>
                      {errors.irrigationType && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.irrigationType}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="ob-exp"
                          className="text-[13px] font-medium text-[#202820]"
                        >
                          {strings.step3.experience}
                        </label>
                        <span className="text-xs text-[#565E55]">
                          {strings.step3.experienceHint}
                        </span>
                      </div>
                      <input
                        id="ob-exp"
                        type="number"
                        min="0"
                        max="90"
                        inputMode="numeric"
                        value={draft.farmingExperience}
                        onChange={(e) =>
                          updateField('farmingExperience', e.target.value)
                        }
                        placeholder={strings.step3.experiencePlaceholder}
                        className="w-full min-h-[46px] px-3.5 py-2.5 bg-[#F8F8F4] border border-[#D8DDD1] rounded-lg text-sm tabular-nums outline-none focus:border-[#234B36]"
                      />
                      {errors.farmingExperience && (
                        <p role="alert" className="text-xs text-[#9A2E2E]">
                          {errors.farmingExperience}
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* STEP 4 — Primary Crops */}
              {draft.step === 4 && (
                <>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820]">
                      {strings.step4.title}
                    </h1>
                    <p className="text-sm text-[#565E55] leading-relaxed">
                      {strings.step4.subtitle}
                    </p>
                  </div>

                  <datalist id="crop-suggestions-list">
                    {CROP_SUGGESTIONS.map((c) => (
                      <option key={c.id} value={c[language]} />
                    ))}
                  </datalist>

                  <div className="space-y-5">
                    {draft.crops.map((crop, index) => (
                      <div
                        key={crop.localId}
                        className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-xl p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-xs font-semibold text-[#234B36] tabular-nums">
                            {strings.step4.cropNumber} 0{index + 1}
                          </h2>
                          {draft.crops.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeCrop(crop.localId)}
                              className="inline-flex items-center gap-1 text-xs text-[#565E55] hover:text-[#9A2E2E] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {strings.step4.remove}
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div className="space-y-1">
                            <label className="block text-xs font-medium text-[#202820]">
                              {strings.step4.cropName}
                            </label>
                            <input
                              type="text"
                              list="crop-suggestions-list"
                              value={crop.cropName}
                              onChange={(e) =>
                                updateCrop(crop.localId, 'cropName', e.target.value)
                              }
                              placeholder={strings.step4.cropNamePlaceholder}
                              className="w-full min-h-[44px] px-3 py-2 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                            />
                            {errors[`crop_${crop.localId}_cropName`] && (
                              <p role="alert" className="text-xs text-[#9A2E2E]">
                                {errors[`crop_${crop.localId}_cropName`]}
                              </p>
                            )}
                          </div>

                          <div className="space-y-1">
                            <label className="block text-xs font-medium text-[#202820]">
                              {strings.step4.variety}{' '}
                              <span className="text-[#565E55] font-normal">
                                ({strings.step1.optional})
                              </span>
                            </label>
                            <input
                              type="text"
                              value={crop.variety}
                              onChange={(e) =>
                                updateCrop(crop.localId, 'variety', e.target.value)
                              }
                              placeholder={strings.step4.varietyPlaceholder}
                              className="w-full min-h-[44px] px-3 py-2 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-xs font-medium text-[#202820]">
                              {strings.step4.sowingDate}
                            </label>
                            <input
                              type="date"
                              value={crop.sowingDate}
                              onChange={(e) =>
                                updateCrop(crop.localId, 'sowingDate', e.target.value)
                              }
                              className="w-full min-h-[44px] px-3 py-2 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                            />
                            {errors[`crop_${crop.localId}_sowingDate`] && (
                              <p role="alert" className="text-xs text-[#9A2E2E]">
                                {errors[`crop_${crop.localId}_sowingDate`]}
                              </p>
                            )}
                          </div>

                          <div className="space-y-1">
                            <label className="block text-xs font-medium text-[#202820]">
                              {strings.step4.cultivationArea} ({unitLabel})
                            </label>
                            <input
                              type="number"
                              min="0.1"
                              step="0.1"
                              inputMode="decimal"
                              value={crop.cultivationArea}
                              onChange={(e) =>
                                updateCrop(
                                  crop.localId,
                                  'cultivationArea',
                                  e.target.value
                                )
                              }
                              placeholder={strings.step4.cultivationAreaPlaceholder}
                              className="w-full min-h-[44px] px-3 py-2 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm tabular-nums outline-none focus:border-[#234B36]"
                            />
                            {errors[`crop_${crop.localId}_cultivationArea`] && (
                              <p role="alert" className="text-xs text-[#9A2E2E]">
                                {errors[`crop_${crop.localId}_cultivationArea`]}
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-2 space-y-1">
                            <label className="block text-xs font-medium text-[#202820]">
                              {strings.step4.growthStage}
                            </label>
                            <select
                              value={crop.growthStage}
                              onChange={(e) =>
                                updateCrop(
                                  crop.localId,
                                  'growthStage',
                                  e.target.value
                                )
                              }
                              className="w-full min-h-[44px] px-3 py-2 bg-[#FFFFFF] border border-[#D8DDD1] rounded-lg text-sm outline-none focus:border-[#234B36]"
                            >
                              {CROP_GROWTH_STAGES.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st[language]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {showAreaWarning && (
                    <p
                      role="status"
                      className="text-xs text-[#7D5A1C] bg-[#FDF9F0] border border-[#E5CFA0] rounded-lg px-4 py-3 leading-relaxed"
                    >
                      {strings.step4.areaWarning}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={addCrop}
                    className="min-h-[44px] px-4 py-2 bg-[#FFFFFF] border border-[#D4D9CD] text-[#234B36] text-xs font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    {strings.step4.addAnother}
                  </button>
                </>
              )}

              {/* STEP 5 — Confirmation */}
              {draft.step === 5 && (
                <>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820]">
                      {strings.step5.title}
                    </h1>
                    <p className="text-sm text-[#565E55] leading-relaxed">
                      {strings.step5.subtitle}
                    </p>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="bg-[#FDF4F4] border border-[#DFB6B6] rounded-lg px-4 py-3 text-xs font-medium text-[#8A2C2C] leading-relaxed"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="divide-y divide-[#E8EAE3] border-y border-[#E8EAE3]">
                    {/* Personal Summary */}
                    <section className="py-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#234B36]">
                          {strings.step5.personalSection}
                        </h2>
                        <button
                          type="button"
                          onClick={() => jumpToStep(1)}
                          className="text-xs font-medium text-[#565E55] hover:text-[#234B36] underline underline-offset-4 cursor-pointer"
                        >
                          {strings.step5.edit}
                        </button>
                      </div>
                      <p className="text-sm text-[#202820]">
                        {draft.fullName}
                        {draft.phone ? ` · ${draft.phone}` : ''}
                      </p>
                      <p className="text-xs text-[#565E55]">
                        {draft.village}, {draft.district}, {draft.state}
                        {draft.pinCode ? ` — ${draft.pinCode}` : ''}
                        {' · '}
                        {draft.preferredLanguage === 'te' ? 'తెలుగు' : 'English'}
                      </p>
                    </section>

                    {/* Location Summary */}
                    <section className="py-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#234B36]">
                          {strings.step5.locationSection}
                        </h2>
                        <button
                          type="button"
                          onClick={() => jumpToStep(2)}
                          className="text-xs font-medium text-[#565E55] hover:text-[#234B36] underline underline-offset-4 cursor-pointer"
                        >
                          {strings.step5.edit}
                        </button>
                      </div>
                      <p className="text-sm text-[#202820]">{draft.farmName}</p>
                      <p className="text-xs text-[#565E55] tabular-nums">
                        {draft.useGps &&
                        draft.latitude !== null &&
                        draft.longitude !== null
                          ? `${strings.step5.gpsAttached} (${draft.latitude.toFixed(4)}°N, ${draft.longitude.toFixed(4)}°E)`
                          : strings.step5.manualOnly}
                      </p>
                    </section>

                    {/* Farm Summary */}
                    <section className="py-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#234B36]">
                          {strings.step5.farmSection}
                        </h2>
                        <button
                          type="button"
                          onClick={() => jumpToStep(3)}
                          className="text-xs font-medium text-[#565E55] hover:text-[#234B36] underline underline-offset-4 cursor-pointer"
                        >
                          {strings.step5.edit}
                        </button>
                      </div>
                      <p className="text-sm text-[#202820] tabular-nums">
                        {draft.totalArea} {unitLabel} ·{' '}
                        {findLabel(SOIL_OPTIONS, draft.soilType, language)} ·{' '}
                        {findLabel(
                          IRRIGATION_TYPES,
                          draft.irrigationType,
                          language
                        )}
                      </p>
                      {draft.farmingExperience && (
                        <p className="text-xs text-[#565E55] tabular-nums">
                          {strings.step3.experience}: {draft.farmingExperience}
                        </p>
                      )}
                    </section>

                    {/* Crops Summary */}
                    <section className="py-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#234B36]">
                          {strings.step5.cropsSection}
                        </h2>
                        <button
                          type="button"
                          onClick={() => jumpToStep(4)}
                          className="text-xs font-medium text-[#565E55] hover:text-[#234B36] underline underline-offset-4 cursor-pointer"
                        >
                          {strings.step5.edit}
                        </button>
                      </div>
                      <ul className="space-y-1.5 text-sm text-[#202820]">
                        {draft.crops.map((c) => (
                          <li key={c.localId} className="tabular-nums">
                            {c.cropName}
                            {c.variety ? ` (${c.variety})` : ''}
                            <span className="text-xs text-[#565E55]">
                              {' · '}
                              {c.cultivationArea} {unitLabel}
                              {' · '}
                              {findLabel(
                                CROP_GROWTH_STAGES,
                                c.growthStage,
                                language
                              )}
                              {' · '}
                              {c.sowingDate}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between gap-4 pt-8 mt-6 border-t border-[#E8EAE3]">
            {draft.step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="min-h-[46px] px-5 py-2.5 bg-[#FFFFFF] border border-[#D4D9CD] text-[#202820] text-sm font-medium rounded-lg hover:bg-[#EFF1EA] inline-flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
              >
                <ArrowLeft className="w-4 h-4" />
                {strings.back}
              </button>
            ) : (
              <div />
            )}

            {draft.step < TOTAL_STEPS ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[46px] px-6 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                {strings.next}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting}
                className="min-h-[48px] px-6 py-2.5 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                {submitting ? strings.step5.submitting : strings.step5.submit}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
