import { Language } from '../types';

export interface TranslationDict {
  brand: string;
  tagline: string;
  nav: {
    home: string;
    inspect: string;
    weather: string;
    guide: string;
    records: string;
  };
  langToggleLabel: string;
  home: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    liveWeatherLabel: string;
    viewForecast: string;
    detectLocation: string;
    weatherUnavailable: string;
    modulesTitle: string;
    modulesSubtitle: string;
    inspectCardTitle: string;
    inspectCardDesc: string;
    inspectCardAction: string;
    weatherCardTitle: string;
    weatherCardDesc: string;
    weatherCardAction: string;
    guideCardTitle: string;
    guideCardDesc: string;
    guideCardAction: string;
    safetyEyebrow: string;
    safetyTitle: string;
    safetyBody: string;
    safetyPoints: string[];
    footerNote: string;
  };
  weather: {
    title: string;
    subtitle: string;
    useGps: string;
    locating: string;
    selectDistrict: string;
    refresh: string;
    loading: string;
    errorTitle: string;
    errorRetry: string;
    sourceNote: string;
    feelsLike: string;
    humidity: string;
    rainfall: string;
    wind: string;
    sevenDayTitle: string;
    rainChance: string;
    maxMin: string;
    uvIndex: string;
    fieldNotesTitle: string;
    fieldNotesSubtitle: string;
    gpsDenied: string;
    gpsUnsupported: string;
  };
  inspect: {
    title: string;
    subtitle: string;
    safetyBannerTitle: string;
    safetyBannerBody: string;
    uploadTitle: string;
    uploadHint: string;
    choosePhoto: string;
    takePhoto: string;
    changePhoto: string;
    removePhoto: string;
    invalidFileType: string;
    fileTooLarge: string;
    cropNameLabel: string;
    cropNamePlaceholder: string;
    districtLabel: string;
    soilLabel: string;
    stageLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    includeWeather: string;
    submitButton: string;
    analyzing: string;
    analyzingHint: string;
    resultEyebrow: string;
    possibleOnlyLabel: string;
    imageQualityLabel: string;
    severityLabel: string;
    uncertaintyTitle: string;
    possibleConditionsTitle: string;
    visibleSignsLabel: string;
    whyPossibleLabel: string;
    followUpTitle: string;
    safeActionsTitle: string;
    preventiveTitle: string;
    chemicalSafetyTitle: string;
    officerTitle: string;
    weatherContextTitle: string;
    startNew: string;
    errorTitle: string;
    errorFallback: string;
    qualityLabels: Record<'clear' | 'fair' | 'unclear', string>;
    severityLabels: Record<'low' | 'moderate' | 'high' | 'uncertain', string>;
    likelihoodLabels: Record<'low' | 'moderate' | 'possible_higher', string>;
  };
  guide: {
    title: string;
    subtitle: string;
    districtLabel: string;
    soilLabel: string;
    seasonLabel: string;
    waterLabel: string;
    farmSizeLabel: string;
    farmSizePlaceholder: string;
    seasons: Record<'kharif' | 'rabi' | 'zaid', string>;
    waterSources: Record<'rainfed' | 'canal_borewell' | 'drip_limited', string>;
    submitButton: string;
    loading: string;
    emptyTitle: string;
    emptyBody: string;
    overviewTitle: string;
    weatherNoteTitle: string;
    cropsTitle: string;
    durationLabel: string;
    waterNeedLabel: string;
    watchoutsLabel: string;
    soilPrepLabel: string;
    soilHealthTitle: string;
    nextStepsTitle: string;
    safetyReminderTitle: string;
    waterLevels: Record<'low' | 'moderate' | 'high', string>;
    errorTitle: string;
  };
  records: {
    title: string;
    subtitle: string;
    setupTitle: string;
    setupBody: string;
    servicesTitle: string;
    geminiLabel: string;
    weatherLabel: string;
    supabaseLabel: string;
    availableText: string;
    notConfiguredText: string;
    architectureTitle: string;
    architectureItems: { title: string; desc: string }[];
    privacyNote: string;
    openInspectCta: string;
    openWeatherCta: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    brand: 'PantaMitra AI',
    tagline: 'Smart Farming. Clear Guidance. Better Decisions.',
    nav: {
      home: 'Home',
      inspect: 'Inspect Crop',
      weather: 'Weather',
      guide: 'Crop Guide',
      records: 'Farm Records',
    },
    langToggleLabel: 'తెలుగు',
    home: {
      eyebrow: 'Bilingual Crop Advisory · Telugu & English',
      headline: 'Clear guidance for every crop decision.',
      subheadline:
        'Check live weather for your field, inspect leaf symptoms responsibly, and explore crops suited to your soil and season — built around the needs of Indian farmers.',
      primaryCta: 'Inspect a Crop Photo',
      secondaryCta: 'View Field Weather',
      liveWeatherLabel: 'Live Field Weather',
      viewForecast: '7-Day Forecast',
      detectLocation: 'Use My Location',
      weatherUnavailable: 'Live weather could not be loaded right now.',
      modulesTitle: 'Practical tools for daily farm care',
      modulesSubtitle:
        'Every recommendation clearly separates possible visual observations from confirmed field diagnoses.',
      inspectCardTitle: 'Crop Leaf Inspection',
      inspectCardDesc:
        'Upload a clear photo of an affected leaf or plant. Receive possible causes, uncertainty notes, follow-up questions, and safe next steps without guesswork.',
      inspectCardAction: 'Open Inspection',
      weatherCardTitle: 'Open-Meteo Local Weather',
      weatherCardDesc:
        'Real-time temperature, humidity, wind speed, and 7-day rain probability for your GPS location or chosen Indian farming district.',
      weatherCardAction: 'Check Weather',
      guideCardTitle: 'Seasonal Crop Guidance',
      guideCardDesc:
        'Compare crop options tailored to your district, soil type, water availability, and Kharif, Rabi, or Zaid season.',
      guideCardAction: 'Explore Crops',
      safetyEyebrow: 'Agricultural Safety Standard',
      safetyTitle: 'Supportive guidance, never a rushed prescription.',
      safetyBody:
        'A single phone photograph cannot confirm plant disease or soil deficiency with certainty. PantaMitra AI explains what may be happening, highlights what still needs checking in the field, and directs chemical decisions to product labels and trained agriculture officers.',
      safetyPoints: [
        'Distinguishes possible visual signs from confirmed field diagnosis.',
        'Never prescribes pesticide quantities, concentrations, or mixing ratios.',
        'Reads live weather from Open-Meteo and never invents forecast values.',
        'Recommends local Agriculture Officers or Krishi Vigyan Kendra visits when symptoms look severe.',
      ],
      footerNote:
        'PantaMitra AI · For educational and preliminary field guidance only. Consult your local Agriculture Officer before chemical treatments.',
    },
    weather: {
      title: 'Local Field Weather',
      subtitle:
        'Live conditions and 7-day forecast fetched directly from Open-Meteo for your chosen district or current GPS location.',
      useGps: 'Use My Location',
      locating: 'Locating...',
      selectDistrict: 'Select District',
      refresh: 'Refresh',
      loading: 'Loading live weather...',
      errorTitle: 'Weather data unavailable',
      errorRetry: 'Try Again',
      sourceNote: 'Source: Open-Meteo Weather API · Real measured & forecast values only',
      feelsLike: 'Feels like',
      humidity: 'Humidity',
      rainfall: 'Rain now',
      wind: 'Wind speed',
      sevenDayTitle: '7-Day Outlook',
      rainChance: 'Rain chance',
      maxMin: 'High / Low',
      uvIndex: 'Max UV',
      fieldNotesTitle: 'Practical Field Notes',
      fieldNotesSubtitle:
        'General field-care reminders derived strictly from the live readings above.',
      gpsDenied:
        'Location permission was denied. Please choose your district from the list below.',
      gpsUnsupported:
        'Your browser does not support location access. Please pick a district below.',
    },
    inspect: {
      title: 'Crop Leaf Inspection',
      subtitle:
        'Share a daylight photo of the leaf or plant part showing stress. PantaMitra AI lists possible causes and safe field checks — never a final diagnosis.',
      safetyBannerTitle: 'Preliminary Visual Review Only',
      safetyBannerBody:
        'This tool cannot confirm a disease from a photo alone and will never suggest pesticide doses or mixing ratios. Always confirm before spraying.',
      uploadTitle: 'Add a clear crop photo',
      uploadHint: 'JPEG, PNG, or WebP · Up to 5 MB · Bright natural light works best',
      choosePhoto: 'Upload Photo',
      takePhoto: 'Use Camera',
      changePhoto: 'Change Photo',
      removePhoto: 'Remove',
      invalidFileType: 'Please upload a JPEG, PNG, or WebP image file.',
      fileTooLarge: 'Image is larger than 5 MB. Please choose a smaller photo.',
      cropNameLabel: 'Crop name (optional)',
      cropNamePlaceholder: 'e.g., Chilli, Paddy, Cotton, Tomato',
      districtLabel: 'District / Location',
      soilLabel: 'Soil type',
      stageLabel: 'Growth stage',
      notesLabel: 'What did you notice in the field? (optional)',
      notesPlaceholder:
        'e.g., Yellow spots started on lower leaves 4 days ago after rain',
      includeWeather: 'Include live weather context for selected location',
      submitButton: 'Review Crop Photo',
      analyzing: 'Reviewing your photo...',
      analyzingHint: 'Checking visible leaf signs, crop context, and weather conditions.',
      resultEyebrow: 'Preliminary Visual Review',
      possibleOnlyLabel: 'Possible observation only — not a confirmed diagnosis',
      imageQualityLabel: 'Photo clarity',
      severityLabel: 'Estimated concern',
      uncertaintyTitle: 'Why this needs confirmation',
      possibleConditionsTitle: 'Possible conditions to inspect',
      visibleSignsLabel: 'Visible signs observed',
      whyPossibleLabel: 'Why this is possible',
      followUpTitle: 'Questions to help narrow this down',
      safeActionsTitle: 'Safe immediate field steps',
      preventiveTitle: 'Preventive & crop-care practices',
      chemicalSafetyTitle: 'Safe product & label guidance',
      officerTitle: 'When to consult an Agriculture Officer',
      weatherContextTitle: 'Weather context considered',
      startNew: 'Inspect Another Photo',
      errorTitle: 'Could not complete inspection',
      errorFallback:
        'The analysis service encountered an issue. Please check your connection and try again.',
      qualityLabels: {
        clear: 'Clear',
        fair: 'Fair',
        unclear: 'Unclear — retake suggested',
      },
      severityLabels: {
        low: 'Low concern',
        moderate: 'Moderate — monitor closely',
        high: 'High — prompt expert inspection',
        uncertain: 'Uncertain from photo',
      },
      likelihoodLabels: {
        low: 'Lower possibility',
        moderate: 'Moderate possibility',
        possible_higher: 'More noticeable match',
      },
    },
    guide: {
      title: 'Seasonal Crop Guidance',
      subtitle:
        'Explore crops and soil-care practices suited to your district, soil type, water source, and growing season.',
      districtLabel: 'District / Region',
      soilLabel: 'Soil type',
      seasonLabel: 'Growing season',
      waterLabel: 'Water availability',
      farmSizeLabel: 'Plot size in acres (optional)',
      farmSizePlaceholder: 'e.g., 2.5',
      seasons: {
        kharif: 'Kharif (Monsoon)',
        rabi: 'Rabi (Winter)',
        zaid: 'Zaid (Summer)',
      },
      waterSources: {
        rainfed: 'Rainfed only',
        canal_borewell: 'Canal / Borewell',
        drip_limited: 'Drip / Limited irrigation',
      },
      submitButton: 'Generate Crop Guidance',
      loading: 'Preparing seasonal crop guidance...',
      emptyTitle: 'Choose your field conditions to begin',
      emptyBody:
        'Select your district, soil type, season, and water source on the left to compare suitable crop options with clear watchouts.',
      overviewTitle: 'Seasonal Overview',
      weatherNoteTitle: 'Weather Context',
      cropsTitle: 'Crops to Consider',
      durationLabel: 'Typical duration',
      waterNeedLabel: 'Water need',
      watchoutsLabel: 'Key watchouts',
      soilPrepLabel: 'Soil preparation',
      soilHealthTitle: 'Soil Health Notes',
      nextStepsTitle: 'Recommended Next Steps',
      safetyReminderTitle: 'Field Verification Reminder',
      waterLevels: {
        low: 'Low water need',
        moderate: 'Moderate water need',
        high: 'Higher water need',
      },
      errorTitle: 'Could not load crop guidance',
    },
    records: {
      title: 'Farm Records & Cloud Sync',
      subtitle:
        'Check connection availability for PantaMitra AI services and understand how farmer records are protected.',
      setupTitle: 'Supabase account sync is not yet connected',
      setupBody:
        'Sign-in, saved leaf inspection history, and private photo storage require a connected Supabase project with PostgreSQL, Authentication, and Row Level Security enabled. No fake accounts or mock history records are shown here.',
      servicesTitle: 'Service Availability',
      geminiLabel: 'Crop Advisory & Photo Analysis (Gemini API)',
      weatherLabel: 'Live Field Weather (Open-Meteo API)',
      supabaseLabel: 'Farmer Accounts & Saved History (Supabase)',
      availableText: 'Available',
      notConfiguredText: 'Setup required',
      architectureTitle: 'Privacy & Record Protection',
      architectureItems: [
        {
          title: 'Private farmer records',
          desc: 'Database schema uses Supabase Row Level Security so each farmer can only access their own profile, inspections, and photos.',
        },
        {
          title: 'Server-side AI & weather calls',
          desc: 'External AI requests and image validation run strictly on the server so credentials never reach the browser.',
        },
        {
          title: 'Strict upload validation',
          desc: 'Leaf photos are verified for allowed image formats and size limits before any analysis begins.',
        },
      ],
      privacyNote:
        'You can continue using Live Weather, Crop Leaf Inspection, and Seasonal Crop Guidance right now without creating an account.',
      openInspectCta: 'Inspect a Crop',
      openWeatherCta: 'Check Weather',
    },
  },
  te: {
    brand: 'పంటమిత్ర AI',
    tagline: 'తెలివైన వ్యవసాయం. స్పష్టమైన మార్గదర్శకం. మెరుగైన నిర్ణయాలు.',
    nav: {
      home: 'హోమ్',
      inspect: 'పంట పరిశీలన',
      weather: 'వాతావరణం',
      guide: 'పంట సూచనలు',
      records: 'రైతు రికార్డులు',
    },
    langToggleLabel: 'English',
    home: {
      eyebrow: 'ద్విభాషా పంట సలహా వేదిక · తెలుగు మరియు English',
      headline: 'ప్రతి పంట నిర్ణయానికి స్పష్టమైన మార్గదర్శకం.',
      subheadline:
        'మీ పొలానికి సంబంధించిన ప్రత్యక్ష వాతావరణాన్ని చూడండి, ఆకుల లక్షణాలను జాగ్రత్తగా పరిశీలించండి మరియు మీ నేల, సీజన్‌కు అనుకూలమైన పంటలను తెలుసుకోండి.',
      primaryCta: 'పంట ఫోటోను పరిశీలించండి',
      secondaryCta: 'వాతావరణం చూడండి',
      liveWeatherLabel: 'ప్రత్యక్ష పొలం వాతావరణం',
      viewForecast: '7 రోజుల సూచన',
      detectLocation: 'నా లొకేషన్ ఉపయోగించండి',
      weatherUnavailable: 'ప్రస్తుతం ప్రత్యక్ష వాతావరణ వివరాలు లోడ్ కాలేదు.',
      modulesTitle: 'రోజువారీ పంట సంరక్షణకు ఉపయోగకరమైన సేవలు',
      modulesSubtitle:
        'ప్రతి సూచనలో ఫోటో ఆధారిత సాధ్యమయ్యే పరిశీలనను, నిర్ధారిత వ్యాధిని వేర్వేరుగా స్పష్టంగా చూపిస్తాము.',
      inspectCardTitle: 'పంట ఆకు పరిశీలన',
      inspectCardDesc:
        'ప్రభావితమైన ఆకు లేదా మొక్క స్పష్టమైన ఫోటోను అప్‌లోడ్ చేయండి. సాధ్యమైన కారణాలు, అనిశ్చితి వివరాలు మరియు సురక్షిత తదుపరి చర్యలను పొందండి.',
      inspectCardAction: 'పరిశీలన ప్రారంభించండి',
      weatherCardTitle: 'Open-Meteo ప్రత్యక్ష వాతావరణం',
      weatherCardDesc:
        'మీ GPS లొకేషన్ లేదా ఎంచుకున్న జిల్లాకు సంబంధించి ఉష్ణోగ్రత, తేమ, గాలి వేగం మరియు 7 రోజుల వర్ష సూచన.',
      weatherCardAction: 'వాతావరణం చూడండి',
      guideCardTitle: 'సీజనల్ పంట మార్గదర్శకం',
      guideCardDesc:
        'మీ జిల్లా, నేల రకం, నీటి లభ్యత మరియు ఖరీఫ్, రబీ లేదా వేసవి సీజన్‌కు అనుకూలమైన పంటలను పోల్చండి.',
      guideCardAction: 'పంటలను చూడండి',
      safetyEyebrow: 'వ్యవసాయ భద్రతా ప్రమాణం',
      safetyTitle: 'సహాయక సూచనలు మాత్రమే, తొందరపాటు మందుల సిఫార్సులు కాదు.',
      safetyBody:
        'ఒక్క ఫోటో ద్వారా పంట వ్యాధి లేదా పోషకాల లోపాన్ని పూర్తిగా నిర్ధారించడం సాధ్యం కాదు. పంటమిత్ర AI ఏమి జరిగి ఉండవచ్చో వివరించి, పొలంలో ఇంకా ఏమి తనిఖీ చేయాలో తెలియజేస్తుంది.',
      safetyPoints: [
        'ఫోటో ఆధారిత సాధ్యమయ్యే లక్షణాలను నిర్ధారిత వ్యాధిగా ఎప్పుడూ చెప్పదు.',
        'పురుగుమందుల మోతాదు లేదా కలిపే నిష్పత్తులను ఎప్పుడూ సూచించదు.',
        'Open-Meteo నుండి వచ్చిన అసలు వాతావరణ వివరాలనే చూపుతుంది.',
        'లక్షణాలు తీవ్రంగా ఉంటే స్థానిక వ్యవసాయ అధికారి లేదా KVK ని సంప్రదించమని సూచిస్తుంది.',
      ],
      footerNote:
        'పంటమిత్ర AI · ప్రాథమిక సమాచారం మరియు మార్గదర్శకం కోసం మాత్రమే. రసాయన మందులు వాడే ముందు స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.',
    },
    weather: {
      title: 'స్థానిక పొలం వాతావరణం',
      subtitle:
        'మీరు ఎంచుకున్న జిల్లా లేదా ప్రస్తుత GPS లొకేషన్ కోసం Open-Meteo నుండి నేరుగా తీసుకున్న ప్రత్యక్ష వాతావరణం మరియు 7 రోజుల సూచన.',
      useGps: 'నా లొకేషన్ ఉపయోగించండి',
      locating: 'లొకేషన్ గుర్తిస్తోంది...',
      selectDistrict: 'జిల్లాను ఎంచుకోండి',
      refresh: 'తాజాపరచండి',
      loading: 'ప్రత్యక్ష వాతావరణం లోడ్ అవుతోంది...',
      errorTitle: 'వాతావరణ వివరాలు అందుబాటులో లేవు',
      errorRetry: 'మళ్లీ ప్రయత్నించండి',
      sourceNote: 'మూలం: Open-Meteo Weather API · అసలు కొలతలు మరియు అంచనాలు మాత్రమే',
      feelsLike: 'అనిపించే ఉష్ణోగ్రత',
      humidity: 'తేమ శాతం',
      rainfall: 'ప్రస్తుత వర్షపాతం',
      wind: 'గాలి వేగం',
      sevenDayTitle: '7 రోజుల వాతావరణ అంచనా',
      rainChance: 'వర్ష అవకాశం',
      maxMin: 'గరిష్టం / కనిష్టం',
      uvIndex: 'గరిష్ట UV',
      fieldNotesTitle: 'ఉపయోగకరమైన పొలం సూచనలు',
      fieldNotesSubtitle:
        'పై ప్రత్యక్ష వాతావరణ వివరాల ఆధారంగా సాధారణ పొలం సంరక్షణ సూచనలు.',
      gpsDenied:
        'లొకేషన్ అనుమతి ఇవ్వబడలేదు. దయచేసి క్రింది జాబితా నుండి మీ జిల్లాను ఎంచుకోండి.',
      gpsUnsupported:
        'మీ బ్రౌజర్ లొకేషన్ సేవకు మద్దతు ఇవ్వడం లేదు. దయచేసి జిల్లాను ఎంచుకోండి.',
    },
    inspect: {
      title: 'పంట ఆకు పరిశీలన',
      subtitle:
        'సమస్య కనిపిస్తున్న ఆకు లేదా మొక్క భాగాన్ని పగటి వెలుతురులో తీసి అప్‌లోడ్ చేయండి. ఇది సాధ్యమయ్యే కారణాలను మాత్రమే చూపుతుంది.',
      safetyBannerTitle: 'ప్రాథమిక దృశ్య పరిశీలన మాత్రమే',
      safetyBannerBody:
        'ఒక్క ఫోటో ద్వారా వ్యాధిని నిర్ధారించడం సాధ్యం కాదు. పురుగుమందుల మోతాదు లేదా కలిపే నిష్పత్తులు ఇందులో ఇవ్వబడవు.',
      uploadTitle: 'స్పష్టమైన పంట ఫోటోను జోడించండి',
      uploadHint: 'JPEG, PNG లేదా WebP · గరిష్టంగా 5 MB · సహజ పగటి వెలుతురు ఉత్తమం',
      choosePhoto: 'ఫోటో అప్‌లోడ్ చేయండి',
      takePhoto: 'కెమెరా ఉపయోగించండి',
      changePhoto: 'ఫోటో మార్చండి',
      removePhoto: 'తొలగించండి',
      invalidFileType: 'దయచేసి JPEG, PNG లేదా WebP చిత్రాన్ని మాత్రమే అప్‌లోడ్ చేయండి.',
      fileTooLarge: 'ఫోటో 5 MB కంటే పెద్దదిగా ఉంది. దయచేసి చిన్న ఫోటోను ఎంచుకోండి.',
      cropNameLabel: 'పంట పేరు (ఐచ్ఛికం)',
      cropNamePlaceholder: 'ఉదా: మిర్చి, వరి, పత్తి, టమాటో',
      districtLabel: 'జిల్లా / ప్రాంతం',
      soilLabel: 'నేల రకం',
      stageLabel: 'పంట దశ',
      notesLabel: 'పొలంలో మీరు గమనించిన లక్షణాలు (ఐచ్ఛికం)',
      notesPlaceholder: 'ఉదా: వర్షం తర్వాత క్రింది ఆకులపై పసుపు మచ్చలు కనిపించాయి',
      includeWeather: 'ఎంచుకున్న ప్రాంతపు ప్రత్యక్ష వాతావరణ వివరాలను జతచేయండి',
      submitButton: 'పంట ఫోటోను పరిశీలించండి',
      analyzing: 'మీ ఫోటోను పరిశీలిస్తోంది...',
      analyzingHint: 'ఆకు లక్షణాలు, పంట వివరాలు మరియు వాతావరణ పరిస్థితులను తనిఖీ చేస్తోంది.',
      resultEyebrow: 'ప్రాథమిక దృశ్య పరిశీలన',
      possibleOnlyLabel: 'సాధ్యమయ్యే పరిశీలన మాత్రమే — నిర్ధారిత వ్యాధి కాదు',
      imageQualityLabel: 'ఫోటో స్పష్టత',
      severityLabel: 'అంచనా తీవ్రత',
      uncertaintyTitle: 'దీనికి ప్రత్యక్ష నిర్ధారణ ఎందుకు అవసరం',
      possibleConditionsTitle: 'తనిఖీ చేయాల్సిన సాధ్యమైన కారణాలు',
      visibleSignsLabel: 'ఫోటోలో కనిపించే లక్షణాలు',
      whyPossibleLabel: 'ఇది ఎందుకు సాధ్యమవుతుంది',
      followUpTitle: 'మరింత స్పష్టత కోసం అడగవలసిన ప్రశ్నలు',
      safeActionsTitle: 'తక్షణ సురక్షిత పొలం చర్యలు',
      preventiveTitle: 'నివారణ మరియు పంట సంరక్షణ పద్ధతులు',
      chemicalSafetyTitle: 'రసాయన ఉత్పత్తుల భద్రతా సూచన',
      officerTitle: 'వ్యవసాయ అధికారిని ఎప్పుడు సంప్రదించాలి',
      weatherContextTitle: 'పరిగణించిన వాతావరణ వివరాలు',
      startNew: 'మరో ఫోటోను పరిశీలించండి',
      errorTitle: 'పరిశీలన పూర్తి కాలేదు',
      errorFallback:
        'సేవలో తాత్కాలిక సమస్య వచ్చింది. దయచేసి మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
      qualityLabels: {
        clear: 'స్పష్టంగా ఉంది',
        fair: 'పర్వాలేదు',
        unclear: 'అస్పష్టంగా ఉంది — మళ్లీ ఫోటో తీయండి',
      },
      severityLabels: {
        low: 'తక్కువ తీవ్రత',
        moderate: 'మధ్యస్థం — జాగ్రత్తగా గమనించండి',
        high: 'అధికం — త్వరగా నిపుణులను సంప్రదించండి',
        uncertain: 'ఫోటో నుండి స్పష్టంగా తెలియదు',
      },
      likelihoodLabels: {
        low: 'తక్కువ అవకాశం',
        moderate: 'మధ్యస్థ అవకాశం',
        possible_higher: 'ఎక్కువగా కనిపిస్తున్న పోలిక',
      },
    },
    guide: {
      title: 'సీజనల్ పంట మార్గదర్శకం',
      subtitle:
        'మీ జిల్లా, నేల రకం, నీటి వనరు మరియు సీజన్‌కు సరిపడే పంటలు మరియు నేల సంరక్షణ సూచనలను తెలుసుకోండి.',
      districtLabel: 'జిల్లా / ప్రాంతం',
      soilLabel: 'నేల రకం',
      seasonLabel: 'పంట సీజన్',
      waterLabel: 'నీటి లభ్యత',
      farmSizeLabel: 'పొలం విస్తీర్ణం (ఎకరాలలో, ఐచ్ఛికం)',
      farmSizePlaceholder: 'ఉదా: 2.5',
      seasons: {
        kharif: 'ఖరీఫ్ (వర్షాకాలం)',
        rabi: 'రబీ (చలికాలం)',
        zaid: 'జైద్ (వేసవి)',
      },
      waterSources: {
        rainfed: 'వర్షాధారం మాత్రమే',
        canal_borewell: 'కాలువ / బోరుబావి',
        drip_limited: 'డ్రిప్ / పరిమిత నీటిపారుదల',
      },
      submitButton: 'పంట సూచనలు పొందండి',
      loading: 'సీజనల్ పంట సూచనలు సిద్ధం అవుతున్నాయి...',
      emptyTitle: 'ప్రారంభించడానికి మీ పొలం వివరాలను ఎంచుకోండి',
      emptyBody:
        'మీ జిల్లా, నేల రకం, సీజన్ మరియు నీటి వనరును ఎంచుకుని అనుకూలమైన పంటలను పోల్చండి.',
      overviewTitle: 'సీజన్ అవలోకనం',
      weatherNoteTitle: 'వాతావరణ సందర్భం',
      cropsTitle: 'పరిశీలించదగిన పంటలు',
      durationLabel: 'సాధారణ కాలపరిమితి',
      waterNeedLabel: 'నీటి అవసరం',
      watchoutsLabel: 'ముఖ్య జాగ్రత్తలు',
      soilPrepLabel: 'నేల సిద్ధత',
      soilHealthTitle: 'నేల ఆరోగ్య సూచనలు',
      nextStepsTitle: 'తదుపరి చర్యలు',
      safetyReminderTitle: 'పొలం నిర్ధారణ సూచన',
      waterLevels: {
        low: 'తక్కువ నీటి అవసరం',
        moderate: 'మధ్యస్థ నీటి అవసరం',
        high: 'అధిక నీటి అవసరం',
      },
      errorTitle: 'పంట సూచనలు పొందలేకపోయాము',
    },
    records: {
      title: 'రైతు రికార్డులు & క్లౌడ్ సింక్',
      subtitle:
        'పంటమిత్ర AI సేవల లభ్యతను మరియు రైతు డేటా భద్రతా విధానాలను ఇక్కడ చూడండి.',
      setupTitle: 'Supabase ఖాతా సింక్ ఇంకా అనుసంధానించబడలేదు',
      setupBody:
        'సైన్-ఇన్, సేవ్ చేసిన పంట పరిశీలన చరిత్ర మరియు ప్రైవేట్ ఫోటో స్టోరేజ్ కోసం Supabase PostgreSQL, Authentication మరియు Row Level Security ఏర్పాటు అవసరం. ఇక్కడ ఎలాంటి నకిలీ ఖాతాలు లేదా నకిలీ రికార్డులు చూపబడవు.',
      servicesTitle: 'సేవల లభ్యత',
      geminiLabel: 'పంట సలహా & ఫోటో పరిశీలన (Gemini API)',
      weatherLabel: 'ప్రత్యక్ష వాతావరణం (Open-Meteo API)',
      supabaseLabel: 'రైతు ఖాతాలు & రికార్డులు (Supabase)',
      availableText: 'అందుబాటులో ఉంది',
      notConfiguredText: 'సెటప్ అవసరం',
      architectureTitle: 'గోప్యత & రికార్డు భద్రత',
      architectureItems: [
        {
          title: 'వ్యక్తిగత రైతు రికార్డులు',
          desc: 'Supabase Row Level Security ద్వారా ప్రతి రైతు తన స్వంత ప్రొఫైల్, పరిశీలనలు మరియు ఫోటోలను మాత్రమే చూడగలరు.',
        },
        {
          title: 'సర్వర్ ఆధారిత AI & వాతావరణ సేవలు',
          desc: 'API కీలు బ్రౌజర్‌కు చేరకుండా అన్ని AI అభ్యర్థనలు మరియు ఫోటో తనిఖీలు సర్వర్‌లోనే జరుగుతాయి.',
        },
        {
          title: 'సురక్షిత ఫోటో తనిఖీ',
          desc: 'పరిశీలనకు ముందే ప్రతి ఫోటో యొక్క ఫార్మాట్ మరియు సైజ్ సురక్షితంగా తనిఖీ చేయబడుతుంది.',
        },
      ],
      privacyNote:
        'ఖాతా సృష్టించకుండానే మీరు ప్రస్తుతం ప్రత్యక్ష వాతావరణం, పంట ఆకు పరిశీలన మరియు సీజనల్ పంట మార్గదర్శకం సేవలను ఉపయోగించవచ్చు.',
      openInspectCta: 'పంటను పరిశీలించండి',
      openWeatherCta: 'వాతావరణం చూడండి',
    },
  },
};
