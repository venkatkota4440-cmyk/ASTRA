import { Language } from '../types';

export interface AuthStrings {
  brand: string;
  switchLangLabel: string;
  leftPanel: {
    headline: string;
    description: string;
    tagline: string;
    imageAlt: string;
  };
  tabs: {
    login: string;
    signup: string;
  };
  setupBanner: {
    title: string;
    body: string;
    hint: string;
  };
  login: {
    heading: string;
    description: string;
    identifierEmailLabel: string;
    identifierEmailPlaceholder: string;
    identifierPhoneOrEmailLabel: string;
    identifierPhoneOrEmailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    rememberLabel: string;
    forgotLink: string;
    submit: string;
    submitting: string;
    divider: string;
    googleButton: string;
    switchPrompt: string;
    switchAction: string;
    showPassword: string;
    hidePassword: string;
  };
  signup: {
    heading: string;
    description: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    phoneLabel: string;
    phoneHint: string;
    phonePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    languageLabel: string;
    langTelugu: string;
    langEnglish: string;
    termsPrefix: string;
    termsLink: string;
    termsMiddle: string;
    privacyLink: string;
    termsSuffix: string;
    submit: string;
    submitting: string;
    switchPrompt: string;
    switchAction: string;
    verifyEmailTitle: string;
    verifyEmailBody: string;
    backToLogin: string;
    strengthTitle: string;
    rules: {
      length: string;
      upper: string;
      lower: string;
      number: string;
    };
  };
  forgot: {
    heading: string;
    description: string;
    emailLabel: string;
    emailPlaceholder: string;
    submit: string;
    submitting: string;
    sentTitle: string;
    sentBody: string;
    backToLogin: string;
  };
  reset: {
    heading: string;
    description: string;
    newPasswordLabel: string;
    confirmLabel: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    continueButton: string;
  };
  validation: {
    fullNameRequired: string;
    emailRequired: string;
    emailInvalid: string;
    phoneInvalid: string;
    passwordRequired: string;
    passwordWeak: string;
    confirmMismatch: string;
    termsRequired: string;
    invalidCredentials: string;
    duplicateEmail: string;
    emailNotConfirmed: string;
    rateLimited: string;
    emailRateLimited: string;
    emailNotAuthorized: string;
    retryCountdown: string;
    genericError: string;
  };
  termsModal: {
    title: string;
    close: string;
    termsHeading: string;
    termsBody: string;
    privacyHeading: string;
    privacyBody: string;
  };
  onboardingGate: {
    eyebrow: string;
    greeting: string;
    subtitle: string;
    accountDetailsTitle: string;
    nameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    languageLabel: string;
    locationLabel: string;
    notProvided: string;
    savedLanguageNote: string;
    nextModuleTitle: string;
    nextModuleBody: string;
    sessionStatus: string;
    verifyServerButton: string;
    verifyingServer: string;
    serverVerified: string;
    serverVerifyFailed: string;
    logoutButton: string;
    loggingOut: string;
    footerNote: string;
  };
  loadingSession: string;
}

export const AUTH_STRINGS: Record<Language, AuthStrings> = {
  en: {
    brand: 'PantaMitra AI',
    switchLangLabel: 'తెలుగు',
    leftPanel: {
      headline: 'A smarter way to care for your crops.',
      description:
        'Understand your crops, prepare for changing weather and make better farming decisions.',
      tagline: 'Rooted in knowledge. Powered by intelligence.',
      imageAlt: 'Lush green Indian paddy fields under soft golden sunrise light',
    },
    tabs: {
      login: 'Sign in',
      signup: 'Create account',
    },
    setupBanner: {
      title: 'Supabase Authentication setup required',
      body: 'To enable real farmer registration, login, password recovery, and saved profiles, configure SUPABASE_URL and SUPABASE_ANON_KEY on the server and run the schema in supabase/schema.sql.',
      hint: 'No demo or fake login is enabled. Your account data stays protected.',
    },
    login: {
      heading: 'Welcome back',
      description: "Your farm's next smart decision starts here.",
      identifierEmailLabel: 'Email address',
      identifierEmailPlaceholder: 'farmer@example.com',
      identifierPhoneOrEmailLabel: 'Email address or mobile number',
      identifierPhoneOrEmailPlaceholder: 'farmer@example.com or +91 9876543210',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      rememberLabel: 'Keep me signed in on this device',
      forgotLink: 'Forgot password?',
      submit: 'Sign in',
      submitting: 'Signing in...',
      divider: 'or',
      googleButton: 'Continue with Google',
      switchPrompt: 'New to PantaMitra AI?',
      switchAction: 'Create your farmer account',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
    },
    signup: {
      heading: 'Create your farmer account',
      description: 'Start making informed decisions for your farm.',
      fullNameLabel: 'Full name',
      fullNamePlaceholder: 'Enter your full name',
      emailLabel: 'Email address',
      emailPlaceholder: 'farmer@example.com',
      phoneLabel: 'Mobile number',
      phoneHint: 'Optional',
      phonePlaceholder: '+91 98765 43210',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Create a strong password',
      confirmPasswordLabel: 'Confirm password',
      confirmPasswordPlaceholder: 'Re-enter your password',
      languageLabel: 'Preferred language',
      langTelugu: 'తెలుగు (Telugu)',
      langEnglish: 'English',
      termsPrefix: 'I agree to the ',
      termsLink: 'Terms of Use',
      termsMiddle: ' and ',
      privacyLink: 'Privacy Policy',
      termsSuffix: '.',
      submit: 'Create farmer account',
      submitting: 'Creating account...',
      switchPrompt: 'Already have a farmer account?',
      switchAction: 'Sign in',
      verifyEmailTitle: 'Check your email to continue',
      verifyEmailBody:
        'We have sent a verification link to your email address. Please confirm your email, then sign in to continue to farmer onboarding.',
      backToLogin: 'Back to sign in',
      strengthTitle: 'Password requirements',
      rules: {
        length: 'At least 8 characters',
        upper: 'One uppercase letter (A–Z)',
        lower: 'One lowercase letter (a–z)',
        number: 'One number (0–9)',
      },
    },
    forgot: {
      heading: 'Reset your password',
      description:
        'Enter the email linked to your farmer account and we will send a recovery link.',
      emailLabel: 'Email address',
      emailPlaceholder: 'farmer@example.com',
      submit: 'Send recovery link',
      submitting: 'Sending link...',
      sentTitle: 'Recovery link sent',
      sentBody:
        'If an account matches this email address, a password recovery link has been sent. Please check your inbox and spam folder.',
      backToLogin: 'Back to sign in',
    },
    reset: {
      heading: 'Set a new password',
      description: 'Choose a strong new password for your PantaMitra AI farmer account.',
      newPasswordLabel: 'New password',
      confirmLabel: 'Confirm new password',
      submit: 'Update password',
      submitting: 'Updating...',
      successTitle: 'Password updated',
      successBody: 'Your password has been changed securely.',
      continueButton: 'Continue to onboarding',
    },
    validation: {
      fullNameRequired: 'Please enter your full name.',
      emailRequired: 'Please enter your email address.',
      emailInvalid: 'Please enter a valid email address.',
      phoneInvalid: 'Please enter a valid 10-digit mobile number (with optional +91).',
      passwordRequired: 'Please enter your password.',
      passwordWeak:
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.',
      confirmMismatch: 'Passwords do not match.',
      termsRequired: 'Please agree to the Terms of Use and Privacy Policy to continue.',
      invalidCredentials: 'Incorrect email or password. Please check your details and try again.',
      duplicateEmail:
        'A farmer account already exists with this email address. Please sign in or reset your password.',
      emailNotConfirmed:
        'Please confirm your email address using the link we sent before signing in.',
      rateLimited:
        'Too many authentication requests (rate limited by Supabase Auth). Please wait for the countdown before trying again.',
      emailRateLimited:
        'Email sending limit reached. Supabase Free Tier built-in email allows only a few emails per hour. Please wait before requesting another confirmation or reset email, or try signing in if your account is already confirmed.',
      emailNotAuthorized:
        'This recipient email is restricted by Supabase default email settings. Please configure custom SMTP in Supabase Auth or confirm the user manually in the Supabase Dashboard.',
      retryCountdown: 'Retry available in {seconds}s',
      genericError: 'We could not complete your request right now. Please try again.',
    },
    termsModal: {
      title: 'Terms & Privacy',
      close: 'Close',
      termsHeading: 'Terms of Use',
      termsBody:
        'PantaMitra AI is designed exclusively for farmers to support informed agricultural planning. All crop observations and seasonal advisories are educational and preliminary. Always verify chemical use against product labels and consult your local Agriculture Officer or Krishi Vigyan Kendra before applying treatments.',
      privacyHeading: 'Privacy Policy',
      privacyBody:
        'We do not collect Aadhaar numbers or sell farmer information. Your profile is stored securely in Supabase PostgreSQL protected by Row Level Security, meaning only you can read or update your own farmer record. Passwords are handled directly by Supabase Auth.',
    },
    onboardingGate: {
      eyebrow: 'Authenticated Farmer Session · Module 01 Complete',
      greeting: 'Welcome',
      subtitle:
        'Your farmer account is verified and signed in securely via Supabase Authentication.',
      accountDetailsTitle: 'Farmer Profile',
      nameLabel: 'Full name',
      emailLabel: 'Email address',
      phoneLabel: 'Mobile number',
      languageLabel: 'Preferred language',
      locationLabel: 'Farm location',
      notProvided: 'Not added yet',
      savedLanguageNote: 'Language preference updated.',
      nextModuleTitle: 'Next step: Farmer Onboarding',
      nextModuleBody:
        'Module 01 (Authentication) is active and ready. Farmer onboarding, village/district setup, weather, and crop advisory modules will connect after this step.',
      sessionStatus: 'Protected session active via Supabase Auth',
      verifyServerButton: 'Verify session on server',
      verifyingServer: 'Verifying...',
      serverVerified: 'Server confirmed your farmer identity.',
      serverVerifyFailed: 'Could not verify session on the server.',
      logoutButton: 'Sign out',
      loggingOut: 'Signing out...',
      footerNote: 'PantaMitra AI · Exclusively for farmers',
    },
    loadingSession: 'Checking your farmer session...',
  },
  te: {
    brand: 'పంటమిత్ర AI',
    switchLangLabel: 'English',
    leftPanel: {
      headline: 'మీ పంటల సంరక్షణకు తెలివైన మార్గం.',
      description:
        'మీ పంటలను అర్థం చేసుకోండి, మారుతున్న వాతావరణానికి సిద్ధంగా ఉండండి మరియు మెరుగైన వ్యవసాయ నిర్ణయాలు తీసుకోండి.',
      tagline: 'జ్ఞానంలో వేరూని ఉంది. మేధస్సుతో పనిచేస్తుంది.',
      imageAlt: 'ఉదయపు వెలుతురులో పచ్చని భారతీయ వరి పొలాలు',
    },
    tabs: {
      login: 'సైన్ ఇన్',
      signup: 'ఖాతా సృష్టించండి',
    },
    setupBanner: {
      title: 'Supabase Authentication సెటప్ అవసరం',
      body: 'నిజమైన రైతు రిజిస్ట్రేషన్, లాగిన్, పాస్‌వర్డ్ రికవరీ మరియు ప్రొఫైల్ నిల్వ కోసం సర్వర్‌లో SUPABASE_URL మరియు SUPABASE_ANON_KEY లను సెట్ చేసి, supabase/schema.sql ను రన్ చేయండి.',
      hint: 'ఎలాంటి నకిలీ లాగిన్ ఏర్పాటు లేదు. మీ ఖాతా వివరాలు సురక్షితంగా ఉంటాయి.',
    },
    login: {
      heading: 'తిరిగి స్వాగతం',
      description: 'మీ పొలానికి సంబంధించిన తదుపరి మంచి నిర్ణయం ఇక్కడే మొదలవుతుంది.',
      identifierEmailLabel: 'ఇమెయిల్ చిరునామా',
      identifierEmailPlaceholder: 'farmer@example.com',
      identifierPhoneOrEmailLabel: 'ఇమెయిల్ చిరునామా లేదా మొబైల్ నంబర్',
      identifierPhoneOrEmailPlaceholder: 'farmer@example.com లేదా +91 9876543210',
      passwordLabel: 'పాస్‌వర్డ్',
      passwordPlaceholder: 'మీ పాస్‌వర్డ్ నమోదు చేయండి',
      rememberLabel: 'ఈ పరికరంలో నన్ను సైన్ ఇన్‌లో ఉంచండి',
      forgotLink: 'పాస్‌వర్డ్ మర్చిపోయారా?',
      submit: 'సైన్ ఇన్',
      submitting: 'సైన్ ఇన్ అవుతోంది...',
      divider: 'లేదా',
      googleButton: 'Google తో కొనసాగండి',
      switchPrompt: 'పంటమిత్ర AI కి కొత్తవారా?',
      switchAction: 'మీ రైతు ఖాతాను సృష్టించండి',
      showPassword: 'పాస్‌వర్డ్ చూపించు',
      hidePassword: 'పాస్‌వర్డ్ దాచు',
    },
    signup: {
      heading: 'మీ రైతు ఖాతాను సృష్టించండి',
      description: 'మీ పొలానికి సరైన సమాచారంతో నిర్ణయాలు తీసుకోవడం ప్రారంభించండి.',
      fullNameLabel: 'పూర్తి పేరు',
      fullNamePlaceholder: 'మీ పూర్తి పేరు నమోదు చేయండి',
      emailLabel: 'ఇమెయిల్ చిరునామా',
      emailPlaceholder: 'farmer@example.com',
      phoneLabel: 'మొబైల్ నంబర్',
      phoneHint: 'ఐచ్ఛికం',
      phonePlaceholder: '+91 98765 43210',
      passwordLabel: 'పాస్‌వర్డ్',
      passwordPlaceholder: 'బలమైన పాస్‌వర్డ్ సృష్టించండి',
      confirmPasswordLabel: 'పాస్‌వర్డ్ నిర్ధారించండి',
      confirmPasswordPlaceholder: 'పాస్‌వర్డ్‌ను మళ్లీ నమోదు చేయండి',
      languageLabel: 'ప్రాధాన్య భాష',
      langTelugu: 'తెలుగు',
      langEnglish: 'English',
      termsPrefix: 'నేను ',
      termsLink: 'వినియోగ నిబంధనలు',
      termsMiddle: ' మరియు ',
      privacyLink: 'గోప్యతా విధానానికి',
      termsSuffix: ' అంగీకరిస్తున్నాను.',
      submit: 'రైతు ఖాతాను సృష్టించండి',
      submitting: 'ఖాతా సృష్టిస్తోంది...',
      switchPrompt: 'ఇప్పటికే రైతు ఖాతా ఉందా?',
      switchAction: 'సైన్ ఇన్',
      verifyEmailTitle: 'కొనసాగడానికి మీ ఇమెయిల్ తనిఖీ చేయండి',
      verifyEmailBody:
        'మేము మీ ఇమెయిల్ చిరునామాకు నిర్ధారణ లింక్‌ను పంపాము. దయచేసి ఇమెయిల్‌ను నిర్ధారించి, రైతు ఆన్‌బోర్డింగ్‌కు సైన్ ఇన్ చేయండి.',
      backToLogin: 'సైన్ ఇన్‌కు తిరిగి వెళ్లండి',
      strengthTitle: 'పాస్‌వర్డ్ అవసరాలు',
      rules: {
        length: 'కనీసం 8 అక్షరాలు',
        upper: 'ఒక పెద్ద అక్షరం (A–Z)',
        lower: 'ఒక చిన్న అక్షరం (a–z)',
        number: 'ఒక సంఖ్య (0–9)',
      },
    },
    forgot: {
      heading: 'పాస్‌వర్డ్ రీసెట్ చేయండి',
      description:
        'మీ రైతు ఖాతాకు లింక్ అయిన ఇమెయిల్‌ను నమోదు చేయండి. మేము రికవరీ లింక్ పంపుతాము.',
      emailLabel: 'ఇమెయిల్ చిరునామా',
      emailPlaceholder: 'farmer@example.com',
      submit: 'రికవరీ లింక్ పంపండి',
      submitting: 'పంపుతోంది...',
      sentTitle: 'రికవరీ లింక్ పంపబడింది',
      sentBody:
        'ఈ ఇమెయిల్‌తో ఖాతా ఉంటే, పాస్‌వర్డ్ రికవరీ లింక్ పంపబడింది. దయచేసి మీ ఇన్‌బాక్స్ మరియు స్పామ్ ఫోల్డర్ తనిఖీ చేయండి.',
      backToLogin: 'సైన్ ఇన్‌కు తిరిగి వెళ్లండి',
    },
    reset: {
      heading: 'కొత్త పాస్‌వర్డ్ సెట్ చేయండి',
      description: 'మీ పంటమిత్ర AI రైతు ఖాతాకు బలమైన కొత్త పాస్‌వర్డ్ ఎంచుకోండి.',
      newPasswordLabel: 'కొత్త పాస్‌వర్డ్',
      confirmLabel: 'కొత్త పాస్‌వర్డ్ నిర్ధారించండి',
      submit: 'పాస్‌వర్డ్ అప్‌డేట్ చేయండి',
      submitting: 'అప్‌డేట్ అవుతోంది...',
      successTitle: 'పాస్‌వర్డ్ అప్‌డేట్ అయింది',
      successBody: 'మీ పాస్‌వర్డ్ సురక్షితంగా మార్చబడింది.',
      continueButton: 'ఆన్‌బోర్డింగ్‌కు కొనసాగండి',
    },
    validation: {
      fullNameRequired: 'దయచేసి మీ పూర్తి పేరును నమోదు చేయండి.',
      emailRequired: 'దయచేసి మీ ఇమెయిల్ చిరునామాను నమోదు చేయండి.',
      emailInvalid: 'దయచేసి సరైన ఇమెయిల్ చిరునామాను నమోదు చేయండి.',
      phoneInvalid: 'దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.',
      passwordRequired: 'దయచేసి మీ పాస్‌వర్డ్‌ను నమోదు చేయండి.',
      passwordWeak:
        'పాస్‌వర్డ్‌లో కనీసం 8 అక్షరాలు, పెద్ద అక్షరం, చిన్న అక్షరం మరియు సంఖ్య ఉండాలి.',
      confirmMismatch: 'రెండు పాస్‌వర్డ్‌లు ఒకేలా లేవు.',
      termsRequired: 'కొనసాగడానికి దయచేసి నిబంధనలు మరియు గోప్యతా విధానానికి అంగీకరించండి.',
      invalidCredentials:
        'ఇమెయిల్ లేదా పాస్‌వర్డ్ సరైనవి కావు. దయచేసి తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
      duplicateEmail:
        'ఈ ఇమెయిల్‌తో ఇప్పటికే ఒక రైతు ఖాతా ఉంది. దయచేసి సైన్ ఇన్ చేయండి లేదా పాస్‌వర్డ్ రీసెట్ చేయండి.',
      emailNotConfirmed:
        'సైన్ ఇన్ చేసే ముందు మేము పంపిన లింక్ ద్వారా మీ ఇమెయిల్‌ను నిర్ధారించండి.',
      rateLimited:
        'చాలా సార్లు ప్రయత్నించడం వల్ల Supabase Auth తాత్కాలికంగా నిలిపివేసింది. దయచేసి కౌంట్‌డౌన్ ముగిసే వరకు వేచి ఉండండి.',
      emailRateLimited:
        'ఇమెయిల్ పంపే పరిమితి ముగిసింది. Supabase ఫ్రీ టైర్‌లో గంటకు పరిమిత సంఖ్యలోనే ఇమెయిల్స్ వెళ్తాయి. దయచేసి కొంత సమయం తర్వాత మళ్లీ ప్రయత్నించండి లేదా ఖాతా ఇప్పటికే నిర్ధారించబడితే సైన్ ఇన్ చేయండి.',
      emailNotAuthorized:
        'ఈ ఇమెయిల్‌కు Supabase డిఫాల్ట్ ఇమెయిల్ ద్వారా సందేశం పంపలేము. Supabase Auth లో కస్టమ్ SMTP సెటప్ చేయండి లేదా Dashboard లో ఖాతాను నిర్ధారించండి.',
      retryCountdown: '{seconds} సెకన్లలో మళ్లీ ప్రయత్నించవచ్చు',
      genericError: 'ప్రస్తుతం మీ అభ్యర్థనను పూర్తి చేయలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    },
    termsModal: {
      title: 'నిబంధనలు & గోప్యత',
      close: 'మూసివేయండి',
      termsHeading: 'వినియోగ నిబంధనలు',
      termsBody:
        'పంటమిత్ర AI పూర్తిగా రైతుల కోసం రూపొందించబడింది. ఇందులోని పంట సూచనలు ప్రాథమిక మార్గదర్శకం కోసం మాత్రమే. రసాయన మందులు వాడే ముందు ఎప్పుడూ ప్రొడక్ట్ లేబుల్ మరియు స్థానిక వ్యవసాయ అధికారి సలహా తీసుకోండి.',
      privacyHeading: 'గోప్యతా విధానం',
      privacyBody:
        'మేము ఆధార్ నంబర్లు సేకరించము మరియు రైతుల సమాచారాన్ని ఎవరికీ విక్రయించము. మీ ప్రొఫైల్ Supabase Row Level Security తో సురక్షితంగా రక్షించబడుతుంది.',
    },
    onboardingGate: {
      eyebrow: 'ధృవీకరించబడిన రైతు సెషన్ · మాడ్యూల్ 01 పూర్తయింది',
      greeting: 'స్వాగతం',
      subtitle:
        'మీ రైతు ఖాతా Supabase Authentication ద్వారా సురక్షితంగా సైన్ ఇన్ అయింది.',
      accountDetailsTitle: 'రైతు ప్రొఫైల్',
      nameLabel: 'పూర్తి పేరు',
      emailLabel: 'ఇమెయిల్ చిరునామా',
      phoneLabel: 'మొబైల్ నంబర్',
      languageLabel: 'ప్రాధాన్య భాష',
      locationLabel: 'పొలం ప్రాంతం',
      notProvided: 'ఇంకా నమోదు చేయలేదు',
      savedLanguageNote: 'భాషా ప్రాధాన్యత అప్‌డేట్ చేయబడింది.',
      nextModuleTitle: 'తదుపరి దశ: రైతు ఆన్‌బోర్డింగ్',
      nextModuleBody:
        'మాడ్యూల్ 01 (Authentication) సిద్ధంగా ఉంది. తదుపరి దశలో గ్రామం/జిల్లా ఆన్‌బోర్డింగ్, వాతావరణం మరియు పంట సూచన మాడ్యూళ్లు కలుస్తాయి.',
      sessionStatus: 'Supabase Auth ద్వారా సురక్షిత సెషన్ కొనసాగుతోంది',
      verifyServerButton: 'సర్వర్‌లో సెషన్‌ను ధృవీకరించండి',
      verifyingServer: 'ధృవీకరిస్తోంది...',
      serverVerified: 'సర్వర్ మీ రైతు గుర్తింపును ధృవీకరించింది.',
      serverVerifyFailed: 'సర్వర్‌లో సెషన్ ధృవీకరణ విఫలమైంది.',
      logoutButton: 'సైన్ అవుట్',
      loggingOut: 'సైన్ అవుట్ అవుతోంది...',
      footerNote: 'పంటమిత్ర AI · పూర్తిగా రైతుల కోసం',
    },
    loadingSession: 'మీ రైతు సెషన్‌ను తనిఖీ చేస్తోంది...',
  },
};

export function mapAuthError(
  errorMessage: string | undefined,
  strings: AuthStrings['validation']
): string {
  const msg = (errorMessage || '').toLowerCase();
  if (
    msg.includes('invalid login credentials') ||
    msg.includes('invalid_credentials') ||
    msg.includes('invalid email or password')
  ) {
    return strings.invalidCredentials;
  }
  if (
    msg.includes('user already registered') ||
    msg.includes('already exists') ||
    msg.includes('duplicate')
  ) {
    return strings.duplicateEmail;
  }
  if (msg.includes('email not confirmed')) {
    return strings.emailNotConfirmed;
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return strings.rateLimited;
  }
  if (msg.includes('password') && msg.includes('weak')) {
    return strings.passwordWeak;
  }
  return errorMessage || strings.genericError;
}
