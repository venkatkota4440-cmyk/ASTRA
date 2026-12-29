import { Language } from '../types';

export interface DashboardStrings {
  brand: string;
  nav: {
    overview: string;
    farms: string;
    scanner: string;
    weather: string;
    market: string;
    recommendations: string;
    assistant: string;
    history: string;
    settings: string;
    logout: string;
  };
  topBar: {
    notifications: string;
    noAlerts: string;
    languageLabel: string;
    switchLang: string;
    profileMenu: string;
    viewSettings: string;
    signOut: string;
    openMenu: string;
    closeMenu: string;
    more: string;
  };
  header: {
    greeting: string;
    subtitle: string;
    villageMissing: string;
  };
  cards: {
    weatherTitle: string;
    weatherUnavailable: string;
    weatherSource: string;
    updatedLabel: string;
    rainProbLabel: string;
    fieldsTitle: string;
    fieldsRegistered: string;
    fieldsEmpty: string;
    totalCultivated: string;
    healthTitle: string;
    diagnosesRecorded: string;
    healthEmpty: string;
    latestLabel: string;
    activityTitle: string;
    alertsCount: string;
    tasksCount: string;
    noPendingAlerts: string;
    cropsTracked: string;
  };
  quickActions: {
    title: string;
    scanLeaf: string;
    scanLeafDesc: string;
    checkWeather: string;
    checkWeatherDesc: string;
    getRecommendations: string;
    getRecommendationsDesc: string;
    askAssistant: string;
    askAssistantDesc: string;
  };
  weatherPreview: {
    title: string;
    subtitle: string;
    viewFull: string;
    humidity: string;
    wind: string;
    rain: string;
    rainNow: string;
    impactLabel: string;
    unavailable: string;
    staleBadge: string;
    alertWarningTitle: string;
    alertWatchTitle: string;
    alertCalmTitle: string;
    alertCalmBody: string;
    cropImpactsHeading: string;
    cropImpactsGeneralLabel: string;
    cropImpactsDisclaimer: string;
    peak3DayLabel: string;
  };
  recentActivity: {
    title: string;
    emptyTitle: string;
    emptyBody: string;
    inspectionLabel: string;
    advisoryLabel: string;
    cropAddedLabel: string;
    farmUpdatedLabel: string;
    preliminaryNote: string;
    viewHistory: string;
  };
  history: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    startScan: string;
    schemaMissing: string;
    cropUnspecified: string;
    possibleOnly: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    comingNextTitle: string;
    comingNextBody: string;
    contextTitle: string;
    soilLabel: string;
    locationLabel: string;
    cropsLabel: string;
    weatherLabel: string;
    noCropsYet: string;
    noWeatherYet: string;
    openScanner: string;
    openRecommendations: string;
    openWeather: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileSection: string;
    nameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    locationLabel: string;
    experienceLabel: string;
    yearsUnit: string;
    notProvided: string;
    editProfile: string;
    languageSection: string;
    languageDesc: string;
    savedNote: string;
    sessionSection: string;
    sessionBody: string;
    verifyButton: string;
    verifying: string;
    verifiedOk: string;
    verifiedFail: string;
    logoutButton: string;
  };
}

export const DASHBOARD_STRINGS: Record<Language, DashboardStrings> = {
  en: {
    brand: 'PantaMitra AI',
    nav: {
      overview: 'Overview',
      farms: 'My Farms',
      scanner: 'Crop Disease Scanner',
      weather: 'Weather Advisory',
      market: 'Market Prices',
      recommendations: 'Crop Recommendations',
      assistant: 'PantaMitra AI Assistant',
      history: 'Diagnosis History',
      settings: 'Settings',
      logout: 'Logout',
    },
    topBar: {
      notifications: 'Alerts',
      noAlerts: 'No active weather alerts for your field right now.',
      languageLabel: 'Language',
      switchLang: 'తెలుగు',
      profileMenu: 'Farmer profile',
      viewSettings: 'Settings & profile',
      signOut: 'Logout',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      more: 'More',
    },
    header: {
      greeting: 'Namaste',
      subtitle: "Let's understand what your farm needs today.",
      villageMissing: 'Add village in Settings',
    },
    cards: {
      weatherTitle: 'Local Weather',
      weatherUnavailable: 'Live weather unavailable right now.',
      weatherSource: 'Open-Meteo',
      updatedLabel: 'Updated',
      rainProbLabel: 'Rain chance',
      fieldsTitle: 'My Fields',
      fieldsRegistered: 'registered fields',
      fieldsEmpty: 'No fields registered yet.',
      totalCultivated: 'cultivated area',
      healthTitle: 'Crop Health',
      diagnosesRecorded: 'recorded inspections',
      healthEmpty: 'No crop inspections recorded yet.',
      latestLabel: 'Latest',
      activityTitle: 'Farm Activity',
      alertsCount: 'weather alerts',
      tasksCount: 'active crops',
      noPendingAlerts: 'Conditions look steady right now.',
      cropsTracked: 'crops tracked across your fields',
    },
    quickActions: {
      title: 'Quick actions',
      scanLeaf: 'Scan Crop Leaf',
      scanLeafDesc: 'Upload a clear photo for preliminary observations.',
      checkWeather: 'Check Weather',
      checkWeatherDesc: 'View live readings and 7-day Open-Meteo outlook.',
      getRecommendations: 'Get Crop Recommendations',
      getRecommendationsDesc: 'Explore crops suited to your soil and season.',
      askAssistant: 'Ask PantaMitra AI',
      askAssistantDesc: 'Open the advisory assistant workspace.',
    },
    weatherPreview: {
      title: 'Upcoming weather',
      subtitle: 'Verified forecast from Open-Meteo for your farm coordinates.',
      viewFull: 'Full 7-day forecast',
      humidity: 'Humidity',
      wind: 'Wind',
      rain: 'Rain',
      rainNow: 'Rain now',
      impactLabel: 'Farming impact',
      unavailable: 'Forecast data is currently unavailable. Please retry from Weather Advisory.',
      staleBadge: 'Cached reading — live refresh unavailable',
      alertWarningTitle: 'Heavy precipitation alert',
      alertWatchTitle: 'Upcoming rain alert',
      alertCalmTitle: 'No active precipitation alert',
      alertCalmBody: 'Next 3 days show low rainfall risk based on live Open-Meteo data.',
      cropImpactsHeading: 'Localized crop impact notes',
      cropImpactsGeneralLabel: 'General field watch',
      cropImpactsDisclaimer: 'Weather notes guide field readiness only and do not diagnose crop disease.',
      peak3DayLabel: '3-day peak',
    },
    recentActivity: {
      title: 'Recent activity',
      emptyTitle: 'No recent activity yet',
      emptyBody:
        'Your recorded crop leaf inspections, seasonal advisories, and field updates will appear here.',
      inspectionLabel: 'Leaf inspection',
      advisoryLabel: 'Crop advisory',
      cropAddedLabel: 'Crop recorded',
      farmUpdatedLabel: 'Farm registered',
      preliminaryNote: 'Preliminary observation',
      viewHistory: 'View all history',
    },
    history: {
      title: 'Diagnosis History',
      subtitle:
        'Saved crop leaf inspections linked securely to your farmer account.',
      emptyTitle: 'No inspections recorded yet',
      emptyBody:
        'Once you scan a crop leaf and save an inspection, it will appear in your private history here.',
      startScan: 'Open Crop Disease Scanner',
      schemaMissing:
        'The crop_inspections table has not been created in Supabase yet. Run supabase/schema.sql in your SQL Editor.',
      cropUnspecified: 'Crop not specified',
      possibleOnly: 'Possible observation only',
    },
    assistant: {
      title: 'PantaMitra AI Assistant',
      subtitle:
        'Dedicated conversational crop assistant tailored to your farm context and preferred language.',
      comingNextTitle: 'Full assistant module coming next',
      comingNextBody:
        'Your farm profile, crop context, and live weather are already prepared below. While the dedicated multi-turn assistant is queued as the next module, you can use the live scanner, weather advisory, and crop recommendations right now.',
      contextTitle: 'Your ready farm context',
      soilLabel: 'Primary soil',
      locationLabel: 'Location',
      cropsLabel: 'Tracked crops',
      weatherLabel: 'Live weather',
      noCropsYet: 'No crops added yet',
      noWeatherYet: 'Weather not loaded yet',
      openScanner: 'Open Crop Disease Scanner',
      openRecommendations: 'Open Crop Recommendations',
      openWeather: 'Open Weather Advisory',
    },
    settings: {
      title: 'Settings',
      subtitle:
        'Manage your farmer profile, language preference, and active session.',
      profileSection: 'Farmer profile',
      nameLabel: 'Full name',
      emailLabel: 'Email address',
      phoneLabel: 'Mobile number',
      locationLabel: 'Location',
      experienceLabel: 'Farming experience',
      yearsUnit: 'years',
      notProvided: 'Not provided',
      editProfile: 'Update farm profile',
      languageSection: 'Preferred language',
      languageDesc:
        'Changes apply across the dashboard and are saved to your farmer profile.',
      savedNote: 'Language preference saved.',
      sessionSection: 'Account session',
      sessionBody:
        'Your session is verified and protected using Supabase Authentication and Row Level Security.',
      verifyButton: 'Verify session on server',
      verifying: 'Verifying...',
      verifiedOk: 'Server confirmed your authenticated farmer session.',
      verifiedFail: 'Unable to verify session with server.',
      logoutButton: 'Sign out',
    },
  },
  te: {
    brand: 'పంటమిత్ర AI',
    nav: {
      overview: 'అవలోకనం',
      farms: 'నా పొలాలు',
      scanner: 'పంట వ్యాధి స్కానర్',
      weather: 'వాతావరణ సలహా',
      market: 'మార్కెట్ ధరలు',
      recommendations: 'పంట సిఫార్సులు',
      assistant: 'పంటమిత్ర AI సహాయకుడు',
      history: 'పరిశీలన చరిత్ర',
      settings: 'సెట్టింగ్స్',
      logout: 'సైన్ అవుట్',
    },
    topBar: {
      notifications: 'సూచనలు',
      noAlerts: 'ప్రస్తుతం మీ పొలానికి ప్రత్యేక వాతావరణ హెచ్చరికలు లేవు.',
      languageLabel: 'భాష',
      switchLang: 'English',
      profileMenu: 'రైతు ప్రొఫైల్',
      viewSettings: 'సెట్టింగ్స్ & ప్రొఫైల్',
      signOut: 'సైన్ అవుట్',
      openMenu: 'మెనూ తెరవండి',
      closeMenu: 'మెనూ మూసివేయండి',
      more: 'మరిన్ని',
    },
    header: {
      greeting: 'నమస్కారం',
      subtitle: 'ఈరోజు మీ పొలానికి ఏమి అవసరమో తెలుసుకుందాం.',
      villageMissing: 'సెట్టింగ్స్‌లో గ్రామం జోడించండి',
    },
    cards: {
      weatherTitle: 'స్థానిక వాతావరణం',
      weatherUnavailable: 'ప్రస్తుతం ప్రత్యక్ష వాతావరణం అందుబాటులో లేదు.',
      weatherSource: 'Open-Meteo',
      updatedLabel: 'తాజా సమయం',
      rainProbLabel: 'వర్ష అవకాశం',
      fieldsTitle: 'నా పొలం భాగాలు',
      fieldsRegistered: 'నమోదైన భాగాలు',
      fieldsEmpty: 'ఇంకా పొలం భాగాలు నమోదు కాలేదు.',
      totalCultivated: 'సాగు విస్తీర్ణం',
      healthTitle: 'పంట ఆరోగ్యం',
      diagnosesRecorded: 'నమోదైన పరిశీలనలు',
      healthEmpty: 'ఇంకా పంట పరిశీలనలు నమోదు కాలేదు.',
      latestLabel: 'తాజాది',
      activityTitle: 'పొలం కార్యకలాపాలు',
      alertsCount: 'వాతావరణ హెచ్చరికలు',
      tasksCount: 'ప్రస్తుత పంటలు',
      noPendingAlerts: 'ప్రస్తుతం పరిస్థితులు సాధారణంగా ఉన్నాయి.',
      cropsTracked: 'పంటలు నమోదై ఉన్నాయి',
    },
    quickActions: {
      title: 'త్వరిత చర్యలు',
      scanLeaf: 'ఆకును స్కాన్ చేయండి',
      scanLeafDesc: 'ప్రాథమిక పరిశీలన కోసం స్పష్టమైన ఫోటోను అప్‌లోడ్ చేయండి.',
      checkWeather: 'వాతావరణం చూడండి',
      checkWeatherDesc: 'ప్రత్యక్ష కొలతలు మరియు 7 రోజుల Open-Meteo అంచనా.',
      getRecommendations: 'పంట సిఫార్సులు పొందండి',
      getRecommendationsDesc: 'మీ నేల మరియు సీజన్‌కు అనుకూలమైన పంటలను తెలుసుకోండి.',
      askAssistant: 'పంటమిత్ర AI ని అడగండి',
      askAssistantDesc: 'రైతు సలహా సహాయకుడి విభాగాన్ని తెరవండి.',
    },
    weatherPreview: {
      title: 'రాబోయే వాతావరణం',
      subtitle: 'మీ పొలం కోసం Open-Meteo నుండి ధృవీకరించిన అంచనా.',
      viewFull: 'పూర్తి 7 రోజుల అంచనా',
      humidity: 'తేమ',
      wind: 'గాలి',
      rain: 'వర్షం',
      rainNow: 'ప్రస్తుత వర్షం',
      impactLabel: 'పొలం ప్రభావం',
      unavailable: 'ప్రస్తుతం అంచనా వివరాలు అందుబాటులో లేవు. దయచేసి మళ్లీ ప్రయత్నించండి.',
      staleBadge: 'పాత నిల్వ డేటా — ప్రత్యక్ష అప్‌డేట్ అందుబాటులో లేదు',
      alertWarningTitle: 'భారీ వర్ష హెచ్చరిక',
      alertWatchTitle: 'రాబోయే వర్ష సూచన',
      alertCalmTitle: 'ప్రత్యేక వర్ష హెచ్చరిక లేదు',
      alertCalmBody: 'Open-Meteo అంచనా ప్రకారం రాబోయే 3 రోజుల్లో వర్ష ప్రమాదం తక్కువగా ఉంది.',
      cropImpactsHeading: 'స్థానిక పంట ప్రభావ సూచనలు',
      cropImpactsGeneralLabel: 'సాధారణ పొలం గమనిక',
      cropImpactsDisclaimer: 'వాతావరణ సూచనలు పొలం సిద్ధత కోసం మాత్రమే; ఇవి వ్యాధి నిర్ధారణ కావు.',
      peak3DayLabel: '3 రోజుల గరిష్టం',
    },
    recentActivity: {
      title: 'తాజా కార్యకలాపాలు',
      emptyTitle: 'ఇంకా తాజా కార్యకలాపాలు లేవు',
      emptyBody:
        'మీరు నమోదు చేసిన పంట ఆకు పరిశీలనలు, సీజనల్ సూచనలు మరియు పొలం మార్పులు ఇక్కడ కనిపిస్తాయి.',
      inspectionLabel: 'ఆకు పరిశీలన',
      advisoryLabel: 'పంట సూచన',
      cropAddedLabel: 'పంట నమోదు',
      farmUpdatedLabel: 'పొలం నమోదు',
      preliminaryNote: 'ప్రాథమిక పరిశీలన',
      viewHistory: 'పూర్తి చరిత్ర చూడండి',
    },
    history: {
      title: 'పరిశీలన చరిత్ర',
      subtitle: 'మీ రైతు ఖాతాలో సురక్షితంగా ఉన్న పంట ఆకు పరిశీలనలు.',
      emptyTitle: 'ఇంకా పరిశీలనలు నమోదు కాలేదు',
      emptyBody:
        'మీరు ఆకు ఫోటోను స్కాన్ చేసి సేవ్ చేసిన తర్వాత, అవి మీ వ్యక్తిగత చరిత్రలో ఇక్కడ కనిపిస్తాయి.',
      startScan: 'పంట వ్యాధి స్కానర్ తెరవండి',
      schemaMissing:
        'Supabase లో crop_inspections పట్టిక ఇంకా సృష్టించబడలేదు. దయచేసి supabase/schema.sql ను రన్ చేయండి.',
      cropUnspecified: 'పంట పేరు నమోదు కాలేదు',
      possibleOnly: 'సాధ్యమయ్యే పరిశీలన మాత్రమే',
    },
    assistant: {
      title: 'పంటమిత్ర AI సహాయకుడు',
      subtitle:
        'మీ పొలం వివరాలు మరియు భాషకు అనుగుణంగా రూపొందించే సంభాషణ సహాయకుడు.',
      comingNextTitle: 'పూర్తి AI సహాయక మాడ్యూల్ తదుపరి దశలో వస్తుంది',
      comingNextBody:
        'మీ పొలం ప్రొఫైల్, పంటలు మరియు ప్రత్యక్ష వాతావరణం క్రింద సిద్ధంగా ఉన్నాయి. ప్రస్తుతానికి మీరు స్కానర్, వాతావరణ సలహా మరియు పంట సిఫార్సులను ఉపయోగించవచ్చు.',
      contextTitle: 'సిద్ధంగా ఉన్న మీ పొలం వివరాలు',
      soilLabel: 'ప్రధాన నేల',
      locationLabel: 'ప్రాంతం',
      cropsLabel: 'నమోదైన పంటలు',
      weatherLabel: 'ప్రత్యక్ష వాతావరణం',
      noCropsYet: 'ఇంకా పంటలు జోడించలేదు',
      noWeatherYet: 'వాతావరణం ఇంకా లోడ్ కాలేదు',
      openScanner: 'పంట వ్యాధి స్కానర్ తెరవండి',
      openRecommendations: 'పంట సిఫార్సులు తెరవండి',
      openWeather: 'వాతావరణ సలహా తెరవండి',
    },
    settings: {
      title: 'సెట్టింగ్స్',
      subtitle:
        'మీ రైతు ప్రొఫైల్, భాషా ప్రాధాన్యత మరియు ఖాతా సెషన్‌ను నిర్వహించండి.',
      profileSection: 'రైతు ప్రొఫైల్',
      nameLabel: 'పూర్తి పేరు',
      emailLabel: 'ఇమెయిల్ చిరునామా',
      phoneLabel: 'మొబైల్ నంబర్',
      locationLabel: 'ప్రాంతం',
      experienceLabel: 'వ్యవసాయ అనుభవం',
      yearsUnit: 'సంవత్సరాలు',
      notProvided: 'నమోదు చేయలేదు',
      editProfile: 'పొలం ప్రొఫైల్ మార్చు',
      languageSection: 'ప్రాధాన్య భాష',
      languageDesc: 'ఈ మార్పు డ్యాష్‌బోర్డ్ అంతటా వర్తిస్తుంది మరియు సేవ్ అవుతుంది.',
      savedNote: 'భాషా ప్రాధాన్యత సేవ్ చేయబడింది.',
      sessionSection: 'ఖాతా సెషన్',
      sessionBody:
        'మీ సెషన్ Supabase Authentication మరియు Row Level Security తో రక్షించబడింది.',
      verifyButton: 'సర్వర్‌లో సెషన్‌ను ధృవీకరించండి',
      verifying: 'ధృవీకరిస్తోంది...',
      verifiedOk: 'సర్వర్ మీ రైతు సెషన్‌ను ధృవీకరించింది.',
      verifiedFail: 'సర్వర్‌లో సెషన్ ధృవీకరణ విఫలమైంది.',
      logoutButton: 'సైన్ అవుట్',
    },
  },
};
