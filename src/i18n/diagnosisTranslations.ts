import { Language } from '../types';

export interface DiagnosisStrings {
  title: string;
  subtitle: string;
  safetyTitle: string;
  safetyBody: string;
  stepField: string;
  stepPhoto: string;
  stepConfirm: string;
  stepSymptoms: string;
  fieldSelectLabel: string;
  manualFieldOption: string;
  registeredCropHint: string;
  soilLabel: string;
  stageLabel: string;
  dropTitle: string;
  dropActive: string;
  dropHint: string;
  choosePhoto: string;
  takePhoto: string;
  replacePhoto: string;
  removePhoto: string;
  photoTipsTitle: string;
  photoTips: string[];
  invalidFormat: string;
  fileTooLarge: string;
  fileUnreadable: string;
  cropNameLabel: string;
  cropNameRequired: string;
  cropNamePlaceholder: string;
  confirmCropCheck: string;
  symptomQuestionsTitle: string;
  symptomWhenLabel: string;
  symptomWhenOptions: { id: string; label: string }[];
  symptomChecksLabel: string;
  symptomChecks: { id: string; label: string }[];
  symptomNotesLabel: string;
  symptomNotesPlaceholder: string;
  includeWeatherLabel: string;
  analyzeButton: string;
  analyzingStages: string[];
  errorTitle: string;
  errorGeneric: string;
  authRequired: string;
  // Results
  resultEyebrow: string;
  confidenceLabel: string;
  confidenceDisclaimer: string;
  lowConfidenceTitle: string;
  lowConfidenceBody: string;
  uncertainProblemHeading: string;
  retakePhotoButton: string;
  severityLabel: string;
  severityValues: {
    low: string;
    moderate: string;
    high: string;
    uncertain: string;
  };
  symptomsHeading: string;
  alternativesHeading: string;
  nextStepsHeading: string;
  questionsHeading: string;
  weatherNoteHeading: string;
  expertReviewYes: string;
  expertReviewNo: string;
  safetyFooterTitle: string;
  safetyFooterBody: string;
  saveButton: string;
  savingButton: string;
  savedButton: string;
  saveError: string;
  schemaMissingSave: string;
  downloadReport: string;
  shareReport: string;
  copiedReport: string;
  newScan: string;
  // History & Detail
  historyTitle: string;
  historySubtitle: string;
  historyEmptyTitle: string;
  historyEmptyBody: string;
  historyStartScan: string;
  historySchemaMissing: string;
  historyViewDetails: string;
  historyBack: string;
  historyLowConfidenceTag: string;
  historyFieldLabel: string;
  historyDateLabel: string;
  historyImageUnavailable: string;
  historyFilterCropLabel: string;
  historyFilterAllCrops: string;
  historyFilterSeverityLabel: string;
  historyFilterAllSeverities: string;
  historyFilterClear: string;
  historyFilterCount: string;
  historyFilterEmptyTitle: string;
  historyFilterEmptyBody: string;
}

export const DIAGNOSIS_STRINGS: Record<Language, DiagnosisStrings> = {
  en: {
    title: 'Crop Disease Scanner',
    subtitle:
      'Upload or photograph a crop leaf for a structured, safety-first Gemini observation saved privately to your farm history.',
    safetyTitle: 'Preliminary guidance only — not a confirmed diagnosis',
    safetyBody:
      'Photos cannot replace laboratory tests or field inspection. PantaMitra AI never prescribes pesticide quantities or chemical mixing ratios. Always verify products using the registered label and consult a qualified local Agriculture Officer or KVK.',
    stepField: '1. Select field or crop',
    stepPhoto: '2. Upload leaf photo',
    stepConfirm: '3. Confirm crop name',
    stepSymptoms: '4. Optional symptom details',
    fieldSelectLabel: 'Registered field',
    manualFieldOption: 'Other / Unregistered field',
    registeredCropHint: 'Linked to your farm profile',
    soilLabel: 'Soil type',
    stageLabel: 'Growth stage',
    dropTitle: 'Drag & drop a leaf photo here',
    dropActive: 'Drop your image to preview',
    dropHint: 'Supports JPG, JPEG, PNG, or WEBP up to 5 MB',
    choosePhoto: 'Choose photo',
    takePhoto: 'Use camera',
    replacePhoto: 'Replace photo',
    removePhoto: 'Remove',
    photoTipsTitle: 'Guidance for clear photographs',
    photoTips: [
      'Photograph the leaf in natural daylight — avoid harsh shadows or flash glare.',
      'Hold the phone steady and close enough that spots, edges, or curling are sharp.',
      'Place a single affected leaf against a plain background when possible.',
      'Capture both upper surface symptoms and check the underside separately.',
    ],
    invalidFormat:
      'Unsupported file format. Please upload a valid JPG, JPEG, PNG, or WEBP image.',
    fileTooLarge: 'Image exceeds the 5 MB limit. Please choose a smaller photo.',
    fileUnreadable: 'Could not read this image file. Please try another photo.',
    cropNameLabel: 'Crop name',
    cropNameRequired: 'Please confirm or enter the crop name before analyzing.',
    cropNamePlaceholder: 'e.g., Chilli, Paddy, Tomato, Cotton',
    confirmCropCheck: 'I confirm this photo shows the crop named above',
    symptomQuestionsTitle: 'Optional questions about visible symptoms',
    symptomWhenLabel: 'When did you first notice these changes?',
    symptomWhenOptions: [
      { id: 'today', label: 'Today / 1–2 days ago' },
      { id: 'week', label: 'Within the past week' },
      { id: 'two_weeks', label: '1–2 weeks ago' },
      { id: 'unsure', label: 'Not sure' },
    ],
    symptomChecksLabel: 'Select any visible signs in your field',
    symptomChecks: [
      { id: 'spots', label: 'Spots or lesions on leaves' },
      { id: 'yellowing', label: 'Yellowing or pale leaves' },
      { id: 'curling', label: 'Curling or twisted leaves' },
      { id: 'pests', label: 'Insects or webbing underneath' },
      { id: 'wilting', label: 'Wilting or drooping' },
      { id: 'spread', label: 'Spreading to nearby plants' },
    ],
    symptomNotesLabel: 'Additional observations (optional)',
    symptomNotesPlaceholder:
      'Describe recent rain, irrigation changes, or whether only one patch of the field is affected...',
    includeWeatherLabel: 'Include live Open-Meteo weather context',
    analyzeButton: 'Analyze leaf photo',
    analyzingStages: [
      'Validating image format and clarity',
      'Preparing field, crop, and weather context',
      'Inspecting leaf patterns with Gemini',
      'Checking safety rules and confidence threshold',
    ],
    errorTitle: 'Could not complete analysis',
    errorGeneric:
      'Analysis failed. Please verify your connection and try again with a clear photo.',
    authRequired: 'Please sign in again to analyze and save crop diagnoses.',
    resultEyebrow: 'Structured observation',
    confidenceLabel: 'AI-estimated confidence',
    confidenceDisclaimer:
      'Model-estimated confidence only — not a scientifically calibrated probability.',
    lowConfidenceTitle: 'Uncertainty warning — clearer image needed',
    lowConfidenceBody:
      'Estimated confidence is below the safety threshold or the photo is unclear. PantaMitra AI will not display a definitive disease name. Please upload a clearer daylight photo, review the questions below, and contact a local Agriculture Officer if symptoms spread.',
    uncertainProblemHeading: 'Uncertain observation — no definitive issue identified',
    retakePhotoButton: 'Upload a clearer photo',
    severityLabel: 'Estimated severity',
    severityValues: {
      low: 'Low',
      moderate: 'Moderate',
      high: 'High',
      uncertain: 'Uncertain',
    },
    symptomsHeading: 'Visible symptoms',
    alternativesHeading: 'Alternative possible causes',
    nextStepsHeading: 'Safe non-chemical next steps',
    questionsHeading: 'Additional information to check',
    weatherNoteHeading: 'Verified weather note',
    expertReviewYes:
      'Expert field inspection by a local Agriculture Officer or KVK is recommended.',
    expertReviewNo:
      'Continue monitoring the field and consult an Agriculture Officer if symptoms spread.',
    safetyFooterTitle: 'Agricultural safety reminder',
    safetyFooterBody:
      'Never rely on unverified chemical mixing ratios or informal pesticide quantities. Always follow the registered product label and seek advice from a qualified Agriculture Officer or Krishi Vigyan Kendra (KVK).',
    saveButton: 'Save diagnosis',
    savingButton: 'Saving...',
    savedButton: 'Saved to history',
    saveError: 'Could not save diagnosis to Supabase. Please retry.',
    schemaMissingSave:
      'The diagnoses table is not created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql) in your SQL Editor.',
    downloadReport: 'Download report',
    shareReport: 'Share report',
    copiedReport: 'Report copied to clipboard',
    newScan: 'Scan another leaf',
    historyTitle: 'Diagnosis History',
    historySubtitle:
      'Saved crop leaf analyses stored securely with private photo access.',
    historyEmptyTitle: 'No saved diagnoses yet',
    historyEmptyBody:
      'After analyzing a leaf photo in the Crop Disease Scanner, click Save diagnosis to keep it in your private history.',
    historyStartScan: 'Open scanner',
    historySchemaMissing:
      'The diagnoses table has not been created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql) in your SQL Editor.',
    historyViewDetails: 'View report',
    historyBack: 'Back to history',
    historyLowConfidenceTag: 'Uncertain — review advised',
    historyFieldLabel: 'Crop',
    historyDateLabel: 'Analyzed on',
    historyImageUnavailable: 'Photo preview unavailable',
    historyFilterCropLabel: 'Filter by crop',
    historyFilterAllCrops: 'All crops',
    historyFilterSeverityLabel: 'Filter by severity',
    historyFilterAllSeverities: 'All severities',
    historyFilterClear: 'Clear filters',
    historyFilterCount: 'Showing',
    historyFilterEmptyTitle: 'No matching leaf reports',
    historyFilterEmptyBody:
      'Try selecting a different crop or severity level to view your saved reports.',
  },
  te: {
    title: 'పంట వ్యాధి స్కానర్',
    subtitle:
      'సురక్షితమైన Gemini పరిశీలన కోసం పంట ఆకు ఫోటోను అప్‌లోడ్ చేయండి లేదా తీయండి. ఫలితాలను మీ వ్యక్తిగత చరిత్రలో సేవ్ చేయవచ్చు.',
    safetyTitle: 'ప్రాథమిక సూచన మాత్రమే — ఖచ్చితమైన నిర్ధారణ కాదు',
    safetyBody:
      'ఫోటో పరిశీలన పరీక్షాలయం లేదా ప్రత్యక్ష పొలం తనిఖీకి ప్రత్యామ్నాయం కాదు. పంటమిత్ర AI పురుగుమందుల పరిమాణాలు లేదా రసాయన కలపడం నిష్పత్తులను సూచించదు. ఎల్లప్పుడూ ఉత్పత్తి లేబుల్‌ను చదివి స్థానిక వ్యవసాయ అధికారి లేదా KVK ను సంప్రదించండి.',
    stepField: '1. పొలం లేదా పంటను ఎంచుకోండి',
    stepPhoto: '2. ఆకు ఫోటో అప్‌లోడ్ చేయండి',
    stepConfirm: '3. పంట పేరును నిర్ధారించండి',
    stepSymptoms: '4. ఐచ్ఛిక లక్షణ వివరాలు',
    fieldSelectLabel: 'నమోదైన పొలం భాగం',
    manualFieldOption: 'ఇతర / నమోదు కాని పొలం',
    registeredCropHint: 'మీ పొలం ప్రొఫైల్‌కు అనుసంధానం',
    soilLabel: 'నేల రకం',
    stageLabel: 'పంట దశ',
    dropTitle: 'ఆకు ఫోటోను ఇక్కడ డ్రాగ్ చేసి వదలండి',
    dropActive: 'ప్రివ్యూ కోసం ఫోటోను ఇక్కడ వదలండి',
    dropHint: 'JPG, JPEG, PNG, లేదా WEBP (గరిష్టం 5 MB)',
    choosePhoto: 'ఫోటో ఎంచుకోండి',
    takePhoto: 'కెమెరా వాడండి',
    replacePhoto: 'ఫోటో మార్చండి',
    removePhoto: 'తొలగించండి',
    photoTipsTitle: 'స్పష్టమైన ఫోటోల కోసం సూచనలు',
    photoTips: [
      'సహజ పగటి వెలుతురులో ఫోటో తీయండి — బలమైన నీడలు లేదా ఫ్లాష్ మెరుపు లేకుండా చూసుకోండి.',
      'మచ్చలు, అంచులు లేదా ఆకు ముడతలు స్పష్టంగా కనిపించేలా దగ్గరగా, స్థిరంగా తీయండి.',
      'సాధ్యమైతే ఒక ప్రభావిత ఆకును సాదా నేపథ్యంపై ఉంచి ఫోటో తీయండి.',
      'ఆకు పైభాగాన్ని ఫోటో తీసి, అడుగు భాగాన్ని కూడా విడిగా పరిశీలించండి.',
    ],
    invalidFormat:
      'ఈ ఫైల్ ఫార్మాట్ అనుమతించబడదు. దయచేసి JPG, JPEG, PNG, లేదా WEBP ఫోటోను అప్‌లోడ్ చేయండి.',
    fileTooLarge: 'ఫోటో పరిమాణం 5 MB కంటే ఎక్కువగా ఉంది. చిన్న ఫోటోను ఎంచుకోండి.',
    fileUnreadable: 'ఈ ఫోటోను చదవలేకపోయాము. దయచేసి వేరే ఫోటో ప్రయత్నించండి.',
    cropNameLabel: 'పంట పేరు',
    cropNameRequired: 'విశ్లేషణకు ముందు దయచేసి పంట పేరును నమోదు చేసి నిర్ధారించండి.',
    cropNamePlaceholder: 'ఉదా., మిర్చి, వరి, టమాట, పత్తి',
    confirmCropCheck: 'ఈ ఫోటో పై పంటకు సంబంధించినదే అని నిర్ధారిస్తున్నాను',
    symptomQuestionsTitle: 'కనిపిస్తున్న లక్షణాలపై ఐచ్ఛిక ప్రశ్నలు',
    symptomWhenLabel: 'ఈ మార్పులను మీరు ఎప్పుడు మొదట గమనించారు?',
    symptomWhenOptions: [
      { id: 'today', label: 'ఈరోజు / 1–2 రోజుల క్రితం' },
      { id: 'week', label: 'గత వారం రోజుల్లో' },
      { id: 'two_weeks', label: '1–2 వారాల క్రితం' },
      { id: 'unsure', label: 'ఖచ్చితంగా తెలియదు' },
    ],
    symptomChecksLabel: 'పొలంలో కనిపించే సంకేతాలను ఎంచుకోండి',
    symptomChecks: [
      { id: 'spots', label: 'ఆకులపై మచ్చలు' },
      { id: 'yellowing', label: 'ఆకులు పసుపుగా మారడం' },
      { id: 'curling', label: 'ఆకులు ముడతలు / వంపు' },
      { id: 'pests', label: 'అడుగు భాగాన పురుగులు / వలలు' },
      { id: 'wilting', label: 'మొక్కలు వడలిపోవడం' },
      { id: 'spread', label: 'పక్క మొక్కలకు వ్యాపించడం' },
    ],
    symptomNotesLabel: 'మరిన్ని పరిశీలనలు (ఐచ్ఛికం)',
    symptomNotesPlaceholder:
      'ఇటీవల కురిసిన వర్షం, నీటిపారుదల మార్పులు లేదా పొలంలో ఎంత భాగం ప్రభావితమైందో రాయండి...',
    includeWeatherLabel: 'ప్రత్యక్ష Open-Meteo వాతావరణ సమాచారాన్ని జోడించండి',
    analyzeButton: 'ఆకు ఫోటోను విశ్లేషించండి',
    analyzingStages: [
      'ఫోటో ఫార్మాట్ మరియు స్పష్టతను తనిఖీ చేస్తోంది',
      'పొలం, పంట మరియు వాతావరణ వివరాలను సిద్ధం చేస్తోంది',
      'Gemini ద్వారా ఆకు లక్షణాలను పరిశీలిస్తోంది',
      'భద్రతా నియమాలు మరియు విశ్వసనీయతను తనిఖీ చేస్తోంది',
    ],
    errorTitle: 'విశ్లేషణ పూర్తికాలేదు',
    errorGeneric:
      'విశ్లేషణ విఫలమైంది. దయచేసి ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేసి స్పష్టమైన ఫోటోతో మళ్లీ ప్రయత్నించండి.',
    authRequired: 'పరిశీలన చేయడానికి మరియు సేవ్ చేయడానికి దయచేసి మళ్లీ సైన్ ఇన్ చేయండి.',
    resultEyebrow: 'నిర్మాణాత్మక పరిశీలన',
    confidenceLabel: 'AI అంచనా విశ్వసనీయత',
    confidenceDisclaimer:
      'ఇది మోడల్ అంచనా విశ్వసనీయత మాత్రమే — శాస్త్రీయంగా ధృవీకరించిన సంభావ్యత కాదు.',
    lowConfidenceTitle: 'అనిశ్చితి హెచ్చరిక — స్పష్టమైన ఫోటో అవసరం',
    lowConfidenceBody:
      'అంచనా విశ్వసనీయత భద్రతా పరిమితి కంటే తక్కువగా ఉంది లేదా ఫోటో స్పష్టంగా లేదు. పంటమిత్ర AI ఖచ్చితమైన వ్యాధి పేరును చూపదు. దయచేసి పగటి వెలుతురులో స్పష్టమైన ఫోటోను అప్‌లోడ్ చేయండి మరియు అవసరమైతే స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.',
    uncertainProblemHeading: 'అస్పష్టమైన పరిశీలన — ఖచ్చితమైన సమస్య నిర్ధారణ కాలేదు',
    retakePhotoButton: 'స్పష్టమైన ఫోటో అప్‌లోడ్ చేయండి',
    severityLabel: 'అంచనా తీవ్రత',
    severityValues: {
      low: 'తక్కువ',
      moderate: 'మధ్యస్థం',
      high: 'ఎక్కువ',
      uncertain: 'అనిశ్చితం',
    },
    symptomsHeading: 'కనిపిస్తున్న లక్షణాలు',
    alternativesHeading: 'ఇతర సాధ్యమయ్యే కారణాలు',
    nextStepsHeading: 'సురక్షిత రసాయనేతర తదుపరి చర్యలు',
    questionsHeading: 'తెలుసుకోవాల్సిన అదనపు ప్రశ్నలు',
    weatherNoteHeading: 'ధృవీకరించిన వాతావరణ గమనిక',
    expertReviewYes:
      'స్థానిక వ్యవసాయ అధికారి లేదా KVK నిపుణుడి ప్రత్యక్ష తనిఖీ సిఫార్సు చేయబడింది.',
    expertReviewNo:
      'పొలాన్ని గమనిస్తూ ఉండండి; లక్షణాలు వ్యాపిస్తే వ్యవసాయ అధికారిని సంప్రదించండి.',
    safetyFooterTitle: 'వ్యవసాయ భద్రతా సూచన',
    safetyFooterBody:
      'అధీకృత కాని రసాయన కలపడం నిష్పత్తులు లేదా పురుగుమందుల పరిమాణాలపై ఆధారపడవద్దు. ఎల్లప్పుడూ ఉత్పత్తి లేబుల్‌ను అనుసరించి స్థానిక వ్యవసాయ అధికారి లేదా KVK సలహా తీసుకోండి.',
    saveButton: 'పరిశీలన సేవ్ చేయండి',
    savingButton: 'సేవ్ చేస్తోంది...',
    savedButton: 'చరిత్రలో సేవ్ అయింది',
    saveError: 'Supabase లో సేవ్ చేయడం సాధ్యపడలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.',
    schemaMissingSave:
      'Supabase లో diagnoses పట్టిక ఇంకా సృష్టించబడలేదు. దయచేసి supabase/migrations/ (లేదా supabase/schema.sql) ను రన్ చేయండి.',
    downloadReport: 'నివేదిక డౌన్‌లోడ్',
    shareReport: 'నివేదిక పంచుకోండి',
    copiedReport: 'నివేదిక క్లిప్‌బోర్డ్‌కు కాపీ అయింది',
    newScan: 'మరో ఆకును స్కాన్ చేయండి',
    historyTitle: 'పరిశీలన చరిత్ర',
    historySubtitle:
      'ప్రైవేట్ ఫోటో భద్రతతో మీ ఖాతాలో సేవ్ చేసిన పంట ఆకు విశ్లేషణలు.',
    historyEmptyTitle: 'ఇంకా సేవ్ చేసిన పరిశీలనలు లేవు',
    historyEmptyBody:
      'పంట వ్యాధి స్కానర్‌లో ఆకును విశ్లేషించిన తర్వాత, మీ ప్రైవేట్ చరిత్ర కోసం పరిశీలన సేవ్ చేయండి బటన్‌ను క్లిక్ చేయండి.',
    historyStartScan: 'స్కానర్ తెరవండి',
    historySchemaMissing:
      'Supabase లో diagnoses పట్టిక ఇంకా సృష్టించబడలేదు. దయచేసి supabase/migrations/ (లేదా supabase/schema.sql) ను రన్ చేయండి.',
    historyViewDetails: 'నివేదిక చూడండి',
    historyBack: 'చరిత్రకు తిరిగి వెళ్లండి',
    historyLowConfidenceTag: 'అనిశ్చితి — తనిఖీ సూచించబడింది',
    historyFieldLabel: 'పంట',
    historyDateLabel: 'విశ్లేషణ తేదీ',
    historyImageUnavailable: 'ఫోటో ప్రివ్యూ అందుబాటులో లేదు',
    historyFilterCropLabel: 'పంట వారీగా ఫిల్టర్',
    historyFilterAllCrops: 'అన్ని పంటలు',
    historyFilterSeverityLabel: 'తీవ్రత వారీగా ఫిల్టర్',
    historyFilterAllSeverities: 'అన్ని తీవ్రతలు',
    historyFilterClear: 'ఫిల్టర్లు క్లియర్ చేయండి',
    historyFilterCount: 'కనిపిస్తున్నవి',
    historyFilterEmptyTitle: 'సరిపోలే ఆకు నివేదికలు లేవు',
    historyFilterEmptyBody:
      'మీ సేవ్ చేసిన నివేదికలను చూడటానికి వేరే పంట లేదా తీవ్రత స్థాయిని ఎంచుకోండి.',
  },
};
