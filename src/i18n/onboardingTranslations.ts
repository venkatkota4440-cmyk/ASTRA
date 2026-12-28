import { Language } from '../types';

export interface OnboardingStrings {
  brand: string;
  switchLangLabel: string;
  logoutLabel: string;
  stepOf: string;
  steps: {
    personal: string;
    location: string;
    farm: string;
    crops: string;
    confirm: string;
  };
  back: string;
  next: string;
  saveDraftNote: string;
  step1: {
    title: string;
    subtitle: string;
    fullName: string;
    fullNamePlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    phoneHint: string;
    language: string;
    village: string;
    villagePlaceholder: string;
    district: string;
    districtPlaceholder: string;
    state: string;
    statePlaceholder: string;
    pinCode: string;
    pinCodePlaceholder: string;
    optional: string;
  };
  step2: {
    title: string;
    subtitle: string;
    farmName: string;
    farmNamePlaceholder: string;
    gpsCardTitle: string;
    gpsCardBody: string;
    useGpsButton: string;
    locating: string;
    clearGps: string;
    gpsSavedLabel: string;
    gpsDenied: string;
    gpsUnsupported: string;
    manualTitle: string;
    manualBody: string;
    village: string;
    district: string;
    state: string;
    privacyNote: string;
  };
  step3: {
    title: string;
    subtitle: string;
    totalArea: string;
    totalAreaPlaceholder: string;
    areaUnit: string;
    acres: string;
    hectares: string;
    soilType: string;
    irrigationType: string;
    experience: string;
    experiencePlaceholder: string;
    experienceHint: string;
  };
  step4: {
    title: string;
    subtitle: string;
    cropNumber: string;
    cropName: string;
    cropNamePlaceholder: string;
    variety: string;
    varietyPlaceholder: string;
    sowingDate: string;
    cultivationArea: string;
    cultivationAreaPlaceholder: string;
    growthStage: string;
    addAnother: string;
    remove: string;
    areaWarning: string;
  };
  step5: {
    title: string;
    subtitle: string;
    edit: string;
    personalSection: string;
    locationSection: string;
    farmSection: string;
    cropsSection: string;
    gpsAttached: string;
    manualOnly: string;
    submit: string;
    submitting: string;
    notSet: string;
    schemaMissing: string;
    saveError: string;
  };
  validation: {
    nameRequired: string;
    phoneInvalid: string;
    villageRequired: string;
    districtRequired: string;
    stateRequired: string;
    pinInvalid: string;
    farmNameRequired: string;
    areaInvalid: string;
    soilRequired: string;
    irrigationRequired: string;
    experienceInvalid: string;
    cropRequired: string;
    cropNameRequired: string;
    sowingDateRequired: string;
    cropAreaInvalid: string;
    stageRequired: string;
  };
  dashboard: {
    welcome: string;
    navDashboard: string;
    navProfile: string;
    navInspect: string;
    navWeather: string;
    navGuide: string;
    totalFarms: string;
    totalFields: string;
    activeCrops: string;
    totalArea: string;
    myFarmsTitle: string;
    addFarmButton: string;
    addFieldButton: string;
    addCropButton: string;
    cropsInFarm: string;
    noFarmsYet: string;
    noCropsYet: string;
    deleteCrop: string;
    editOnboarding: string;
    farmNameLabel: string;
    fieldNameLabel: string;
    save: string;
    cancel: string;
    savedSuccess: string;
    locationLabel: string;
    soilLabel: string;
    irrigationLabel: string;
    sownLabel: string;
    quickActionsTitle: string;
    signOut: string;
  };
}

export const ONBOARDING_STRINGS: Record<Language, OnboardingStrings> = {
  en: {
    brand: 'PantaMitra AI',
    switchLangLabel: 'తెలుగు',
    logoutLabel: 'Sign out',
    stepOf: 'Step {current} of {total}',
    steps: {
      personal: 'Personal',
      location: 'Location',
      farm: 'Farm',
      crops: 'Crops',
      confirm: 'Confirm',
    },
    back: 'Back',
    next: 'Continue',
    saveDraftNote: 'Progress is saved automatically on this device.',
    step1: {
      title: 'Tell us about yourself',
      subtitle:
        'We use your basic details and language preference to make PantaMitra AI clear and relevant for your farm.',
      fullName: 'Farmer name',
      fullNamePlaceholder: 'Enter your full name',
      phone: 'Mobile number',
      phonePlaceholder: '+91 98765 43210',
      phoneHint: 'Optional',
      language: 'Preferred language',
      village: 'Village / Town',
      villagePlaceholder: 'e.g., Tenali',
      district: 'District',
      districtPlaceholder: 'Select or enter district',
      state: 'State',
      statePlaceholder: 'Select state',
      pinCode: 'PIN code',
      pinCodePlaceholder: 'e.g., 522201',
      optional: 'Optional',
    },
    step2: {
      title: 'Locate your farm',
      subtitle:
        'Share GPS coordinates only if you choose, so local weather and guidance match your field accurately.',
      farmName: 'Farm name',
      farmNamePlaceholder: 'e.g., East Canal Farm',
      gpsCardTitle: 'Use device location',
      gpsCardBody:
        'Browser geolocation is optional. Coordinates are saved only when you grant permission.',
      useGpsButton: 'Allow location access',
      locating: 'Detecting location...',
      clearGps: 'Remove GPS coordinates',
      gpsSavedLabel: 'Saved GPS coordinates',
      gpsDenied:
        'Location permission was denied. You can continue comfortably by confirming your village and district below.',
      gpsUnsupported:
        'Your browser does not support geolocation. Please enter your village and district below.',
      manualTitle: 'Manual farm address',
      manualBody:
        'Confirm or update the village, district, and state for this farm.',
      village: 'Village',
      district: 'District',
      state: 'State',
      privacyNote: 'We never collect Aadhaar numbers or precise boundary plots.',
    },
    step3: {
      title: 'Farm details',
      subtitle:
        'Basic soil, area, and irrigation details help personalize every seasonal recommendation.',
      totalArea: 'Total farming area',
      totalAreaPlaceholder: 'e.g., 4.5',
      areaUnit: 'Area unit',
      acres: 'Acres',
      hectares: 'Hectares',
      soilType: 'Primary soil type',
      irrigationType: 'Main irrigation type',
      experience: 'Farming experience (years)',
      experiencePlaceholder: 'e.g., 12',
      experienceHint: 'Optional',
    },
    step4: {
      title: 'Add your primary crops',
      subtitle:
        'List the crops currently growing on your farm. You can add multiple crops and update them anytime.',
      cropNumber: 'Crop',
      cropName: 'Crop name',
      cropNamePlaceholder: 'e.g., Chilli, Paddy, Tomato',
      variety: 'Variety',
      varietyPlaceholder: 'e.g., Teja, BPT 5204',
      sowingDate: 'Sowing date',
      cultivationArea: 'Cultivation area',
      cultivationAreaPlaceholder: 'e.g., 2.0',
      growthStage: 'Current growth stage',
      addAnother: 'Add another crop',
      remove: 'Remove',
      areaWarning:
        'Note: Total crop area exceeds your total farm area. This is fine for intercropping — please double-check if unintended.',
    },
    step5: {
      title: 'Review and confirm',
      subtitle:
        'Check your details before saving. You can edit any section right away.',
      edit: 'Edit',
      personalSection: 'Personal information',
      locationSection: 'Farm location',
      farmSection: 'Farm details',
      cropsSection: 'Primary crops',
      gpsAttached: 'GPS permission granted',
      manualOnly: 'Manual village & district entry',
      submit: 'Complete setup & open dashboard',
      submitting: 'Saving your farm profile...',
      notSet: 'Not specified',
      schemaMissing:
        'The database tables (farms, fields, field_crops) have not been created in Supabase yet. Run supabase/schema.sql in your Supabase SQL Editor and try saving again.',
      saveError:
        'We could not save your farm details right now. Please check your connection and try again.',
    },
    validation: {
      nameRequired: 'Please enter your full name.',
      phoneInvalid: 'Enter a valid 10-digit mobile number (with optional +91).',
      villageRequired: 'Please enter your village or town.',
      districtRequired: 'Please enter your district.',
      stateRequired: 'Please select your state.',
      pinInvalid: 'PIN code must be 6 digits.',
      farmNameRequired: 'Please give your farm a short name.',
      areaInvalid: 'Enter a valid farm area greater than 0.',
      soilRequired: 'Please select your primary soil type.',
      irrigationRequired: 'Please select your main irrigation type.',
      experienceInvalid: 'Enter a valid number of years (0–90).',
      cropRequired: 'Please add at least one crop.',
      cropNameRequired: 'Enter a crop name.',
      sowingDateRequired: 'Select a sowing date.',
      cropAreaInvalid: 'Enter an area greater than 0.',
      stageRequired: 'Select the current growth stage.',
    },
    dashboard: {
      welcome: 'Namaste',
      navDashboard: 'Dashboard',
      navProfile: 'My Farms',
      navInspect: 'Inspect Crop',
      navWeather: 'Weather',
      navGuide: 'Crop Guide',
      totalFarms: 'Farms',
      totalFields: 'Fields',
      activeCrops: 'Active crops',
      totalArea: 'Total area',
      myFarmsTitle: 'My Farms & Fields',
      addFarmButton: 'Add farm',
      addFieldButton: 'Add field',
      addCropButton: 'Add crop',
      cropsInFarm: 'Crops planted',
      noFarmsYet: 'No farms added yet. Add your first farm to organize your fields and crops.',
      noCropsYet: 'No crops recorded in this field yet.',
      deleteCrop: 'Remove',
      editOnboarding: 'Update profile',
      farmNameLabel: 'Farm name',
      fieldNameLabel: 'Field name',
      save: 'Save',
      cancel: 'Cancel',
      savedSuccess: 'Saved to your farmer account.',
      locationLabel: 'Location',
      soilLabel: 'Soil',
      irrigationLabel: 'Irrigation',
      sownLabel: 'Sown',
      quickActionsTitle: 'Daily farm tools',
      signOut: 'Sign out',
    },
  },
  te: {
    brand: 'పంటమిత్ర AI',
    switchLangLabel: 'English',
    logoutLabel: 'సైన్ అవుట్',
    stepOf: 'దశ {current} / {total}',
    steps: {
      personal: 'వ్యక్తిగత',
      location: 'ప్రాంతం',
      farm: 'పొలం',
      crops: 'పంటలు',
      confirm: 'నిర్ధారణ',
    },
    back: 'వెనుకకు',
    next: 'కొనసాగండి',
    saveDraftNote: 'మీ వివరాలు ఈ పరికరంలో స్వయంగా సేవ్ అవుతాయి.',
    step1: {
      title: 'మీ గురించి తెలియజేయండి',
      subtitle:
        'పంటమిత్ర AI సూచనలు మీ భాషలో మరియు మీ ప్రాంతానికి సరిపోయేలా అందించడానికి ఈ ప్రాథమిక వివరాలు ఉపయోగపడతాయి.',
      fullName: 'రైతు పేరు',
      fullNamePlaceholder: 'మీ పూర్తి పేరు నమోదు చేయండి',
      phone: 'మొబైల్ నంబర్',
      phonePlaceholder: '+91 98765 43210',
      phoneHint: 'ఐచ్ఛికం',
      language: 'ప్రాధాన్య భాష',
      village: 'గ్రామం / పట్టణం',
      villagePlaceholder: 'ఉదా: తెనాలి',
      district: 'జిల్లా',
      districtPlaceholder: 'జిల్లాను ఎంచుకోండి లేదా రాయండి',
      state: 'రాష్ట్రం',
      statePlaceholder: 'రాష్ట్రాన్ని ఎంచుకోండి',
      pinCode: 'పిన్ కోడ్',
      pinCodePlaceholder: 'ఉదా: 522201',
      optional: 'ఐచ్ఛికం',
    },
    step2: {
      title: 'మీ పొలం ప్రాంతాన్ని గుర్తించండి',
      subtitle:
        'మీరు అనుమతి ఇస్తేనే GPS కోఆర్డినేట్‌లు సేవ్ చేయబడతాయి. లేకపోతే మీ గ్రామం మరియు జిల్లాను నేరుగా నమోదు చేయవచ్చు.',
      farmName: 'పొలం పేరు',
      farmNamePlaceholder: 'ఉదా: తూర్పు కాలువ పొలం',
      gpsCardTitle: 'ప్రస్తుత లొకేషన్ ఉపయోగించండి',
      gpsCardBody:
        'బ్రౌజర్ లొకేషన్ పూర్తిగా ఐచ్ఛికం. మీ అనుమతి ఉన్నప్పుడే GPS వివరాలు సేవ్ అవుతాయి.',
      useGpsButton: 'లొకేషన్ అనుమతి ఇవ్వండి',
      locating: 'లొకేషన్ గుర్తిస్తోంది...',
      clearGps: 'GPS వివరాలు తొలగించండి',
      gpsSavedLabel: 'సేవ్ అయిన GPS వివరాలు',
      gpsDenied:
        'లొకేషన్ అనుమతి ఇవ్వబడలేదు. దయచేసి క్రింద మీ గ్రామం మరియు జిల్లాను నిర్ధారించి కొనసాగండి.',
      gpsUnsupported:
        'మీ బ్రౌజర్ లొకేషన్ సేవకు మద్దతు ఇవ్వదు. దయచేసి మీ గ్రామం మరియు జిల్లాను నమోదు చేయండి.',
      manualTitle: 'పొలం చిరునామా (మాన్యువల్)',
      manualBody: 'ఈ పొలం ఉన్న గ్రామం, జిల్లా మరియు రాష్ట్రాన్ని నిర్ధారించండి.',
      village: 'గ్రామం',
      district: 'జిల్లా',
      state: 'రాష్ట్రం',
      privacyNote: 'మేము ఆధార్ నంబర్లు లేదా అనవసర వ్యక్తిగత వివరాలు సేకరించము.',
    },
    step3: {
      title: 'పొలం వివరాలు',
      subtitle:
        'నేల రకం, విస్తీర్ణం మరియు నీటిపారుదల వివరాలు సరైన పంట సూచనలు ఇవ్వడానికి సహాయపడతాయి.',
      totalArea: 'మొత్తం పొలం విస్తీర్ణం',
      totalAreaPlaceholder: 'ఉదా: 4.5',
      areaUnit: 'విస్తీర్ణం యూనిట్',
      acres: 'ఎకరాలు',
      hectares: 'హెక్టార్లు',
      soilType: 'ప్రధాన నేల రకం',
      irrigationType: 'ప్రధాన నీటిపారుదల విధానం',
      experience: 'వ్యవసాయ అనుభవం (సంవత్సరాలు)',
      experiencePlaceholder: 'ఉదా: 12',
      experienceHint: 'ఐచ్ఛికం',
    },
    step4: {
      title: 'మీ ప్రధాన పంటలను జోడించండి',
      subtitle:
        'ప్రస్తుతం మీ పొలంలో ఉన్న పంటలను నమోదు చేయండి. మీరు ఒకటి కంటే ఎక్కువ పంటలను జోడించవచ్చు.',
      cropNumber: 'పంట',
      cropName: 'పంట పేరు',
      cropNamePlaceholder: 'ఉదా: మిర్చి, వరి, టమాటో',
      variety: 'రకం / వెరైటీ',
      varietyPlaceholder: 'ఉదా: తేజ, BPT 5204',
      sowingDate: 'విత్తిన తేదీ',
      cultivationArea: 'సాగు విస్తీర్ణం',
      cultivationAreaPlaceholder: 'ఉదా: 2.0',
      growthStage: 'ప్రస్తుత పంట దశ',
      addAnother: 'మరో పంట జోడించండి',
      remove: 'తొలగించండి',
      areaWarning:
        'గమనిక: పంటల మొత్తం విస్తీర్ణం మీ పొలం విస్తీర్ణం కంటే ఎక్కువగా ఉంది. అంతర పంటలు అయితే పర్వాలేదు — లేకపోతే ఒకసారి తనిఖీ చేయండి.',
    },
    step5: {
      title: 'వివరాలను సమీక్షించి నిర్ధారించండి',
      subtitle:
        'సేవ్ చేసే ముందు మీ వివరాలను ఒకసారి చూసుకోండి. ఏ భాగమైనా వెంటనే మార్చవచ్చు.',
      edit: 'మార్చు',
      personalSection: 'వ్యక్తిగత వివరాలు',
      locationSection: 'పొలం ప్రాంతం',
      farmSection: 'పొలం వివరాలు',
      cropsSection: 'ప్రధాన పంటలు',
      gpsAttached: 'GPS అనుమతి ఇవ్వబడింది',
      manualOnly: 'గ్రామం & జిల్లా మాన్యువల్ నమోదు',
      submit: 'పూర్తి చేసి డ్యాష్‌బోర్డ్ తెరవండి',
      submitting: 'మీ పొలం వివరాలు సేవ్ అవుతున్నాయి...',
      notSet: 'నమోదు చేయలేదు',
      schemaMissing:
        'Supabase లో farms, fields, field_crops పట్టికలు ఇంకా సృష్టించబడలేదు. దయచేసి మీ Supabase SQL Editor లో supabase/schema.sql ను రన్ చేసి మళ్లీ ప్రయత్నించండి.',
      saveError:
        'మీ పొలం వివరాలను సేవ్ చేయలేకపోయాము. దయచేసి ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
    },
    validation: {
      nameRequired: 'దయచేసి మీ పూర్తి పేరును నమోదు చేయండి.',
      phoneInvalid: 'సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి.',
      villageRequired: 'దయచేసి మీ గ్రామం లేదా పట్టణం పేరు నమోదు చేయండి.',
      districtRequired: 'దయచేసి మీ జిల్లా పేరు నమోదు చేయండి.',
      stateRequired: 'దయచేసి మీ రాష్ట్రాన్ని ఎంచుకోండి.',
      pinInvalid: 'పిన్ కోడ్ 6 అంకెలుగా ఉండాలి.',
      farmNameRequired: 'దయచేసి మీ పొలానికి ఒక పేరు ఇవ్వండి.',
      areaInvalid: '0 కంటే ఎక్కువ విస్తీర్ణం నమోదు చేయండి.',
      soilRequired: 'దయచేసి మీ నేల రకాన్ని ఎంచుకోండి.',
      irrigationRequired: 'దయచేసి నీటిపారుదల విధానాన్ని ఎంచుకోండి.',
      experienceInvalid: 'సరైన సంవత్సరాల సంఖ్య (0–90) నమోదు చేయండి.',
      cropRequired: 'కనీసం ఒక పంటను జోడించండి.',
      cropNameRequired: 'పంట పేరు నమోదు చేయండి.',
      sowingDateRequired: 'విత్తిన తేదీని ఎంచుకోండి.',
      cropAreaInvalid: '0 కంటే ఎక్కువ విస్తీర్ణం నమోదు చేయండి.',
      stageRequired: 'ప్రస్తుత పంట దశను ఎంచుకోండి.',
    },
    dashboard: {
      welcome: 'నమస్కారం',
      navDashboard: 'డ్యాష్‌బోర్డ్',
      navProfile: 'నా పొలాలు',
      navInspect: 'పంట పరిశీలన',
      navWeather: 'వాతావరణం',
      navGuide: 'పంట సూచనలు',
      totalFarms: 'పొలాలు',
      totalFields: 'భాగాలు',
      activeCrops: 'ప్రస్తుత పంటలు',
      totalArea: 'మొత్తం విస్తీర్ణం',
      myFarmsTitle: 'నా పొలాలు & పంటలు',
      addFarmButton: 'పొలం జోడించండి',
      addFieldButton: 'భాగం జోడించండి',
      addCropButton: 'పంట జోడించండి',
      cropsInFarm: 'సాగు చేస్తున్న పంటలు',
      noFarmsYet: 'ఇంకా పొలాలు జోడించలేదు. మీ మొదటి పొలాన్ని జోడించి పంటలను నిర్వహించండి.',
      noCropsYet: 'ఈ పొలం భాగంలో ఇంకా పంటలు నమోదు కాలేదు.',
      deleteCrop: 'తొలగించండి',
      editOnboarding: 'ప్రొఫైల్ మార్చు',
      farmNameLabel: 'పొలం పేరు',
      fieldNameLabel: 'భాగం పేరు',
      save: 'సేవ్',
      cancel: 'రద్దు',
      savedSuccess: 'మీ రైతు ఖాతాలో సేవ్ చేయబడింది.',
      locationLabel: 'ప్రాంతం',
      soilLabel: 'నేల',
      irrigationLabel: 'నీటిపారుదల',
      sownLabel: 'విత్తిన తేదీ',
      quickActionsTitle: 'రోజువారీ పంట సేవలు',
      signOut: 'సైన్ అవుట్',
    },
  },
};
