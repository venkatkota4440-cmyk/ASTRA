import { Language } from '../types';
import { AssistantToolName } from '../types/assistant';

export interface AssistantStrings {
  title: string;
  subtitle: string;
  safetyNote: string;
  newConversation: string;
  historyHeading: string;
  historyToggle: string;
  noConversations: string;
  deleteConversation: string;
  clearChat: string;
  clearConfirm: string;
  cancel: string;
  confirmDelete: string;
  languageLabel: string;
  emptyTitle: string;
  emptyBody: string;
  suggestedHeading: string;
  suggestedQuestions: string[];
  composerPlaceholder: string;
  attachImage: string;
  removeImage: string;
  send: string;
  typing: string;
  invalidImageType: string;
  imageTooLarge: string;
  errorGeneric: string;
  quotaError: string;
  schemaNotice: string;
  toolsPrefix: string;
  toolLabels: Record<AssistantToolName, string>;
  userLabel: string;
  assistantLabel: string;
  loadingHistory: string;
  loadingMessages: string;
  voice: {
    startMic: string;
    stopMic: string;
    cancelMic: string;
    listeningLabel: string;
    recordingBadge: string;
    previewHeading: string;
    previewEmpty: string;
    editHint: string;
    autoReadToggle: string;
    listen: string;
    pause: string;
    resume: string;
    stop: string;
    speaking: string;
    paused: string;
    unsupportedInput: string;
    unsupportedOutput: string;
    noTeluguVoiceNote: string;
    playbackError: string;
    errors: {
      unsupported: string;
      permission_denied: string;
      no_speech: string;
      no_microphone: string;
      network: string;
      unknown: string;
    };
  };
}

export const ASSISTANT_STRINGS: Record<Language, AssistantStrings> = {
  en: {
    title: 'PantaMitra AI Assistant',
    subtitle:
      'Ask follow-up questions about your crops, weather, soil, and past leaf inspections using your farm context.',
    safetyNote:
      'Preliminary agricultural information only. PantaMitra AI never prescribes pesticide quantities or chemical mixing instructions. Consult a local Agriculture Officer or KVK when symptoms persist.',
    newConversation: 'New conversation',
    historyHeading: 'Chat history',
    historyToggle: 'History',
    noConversations: 'No saved conversations yet.',
    deleteConversation: 'Delete conversation',
    clearChat: 'Clear chat',
    clearConfirm: 'Delete this conversation and its messages?',
    cancel: 'Cancel',
    confirmDelete: 'Delete',
    languageLabel: 'Language',
    emptyTitle: 'How can I help with your farm today?',
    emptyBody:
      'Share what you are seeing in the field — or attach a clear daylight leaf photo — and I will check your relevant farm details and ask practical follow-up questions.',
    suggestedHeading: 'Suggested questions',
    suggestedQuestions: [
      'My chilli leaves are curling.',
      'What does the upcoming weather mean for my crops?',
      'Review my recent leaf inspection history.',
      'What crops fit my soil and water this season?',
    ],
    composerPlaceholder: 'Ask about your crops, leaves, weather, or soil...',
    attachImage: 'Attach leaf photo',
    removeImage: 'Remove attached photo',
    send: 'Send',
    typing: 'Checking farm context and replying...',
    invalidImageType: 'Please attach a JPG, JPEG, PNG, or WEBP image.',
    imageTooLarge: 'Image must be smaller than 5 MB.',
    errorGeneric: 'Unable to get a response right now. Please try again.',
    quotaError:
      'Free-tier AI quota is temporarily reached. Please wait a moment and try again.',
    schemaNotice:
      'Chat history tables (conversations, conversation_messages) are not yet created in Supabase. Run the updated supabase/schema.sql in your SQL Editor to save chats across sessions.',
    toolsPrefix: 'Context checked',
    toolLabels: {
      get_farmer_profile: 'farmer profile',
      get_field_details: 'field & crop details',
      get_weather_forecast: 'Open-Meteo weather',
      get_diagnosis_history: 'diagnosis history',
      generate_crop_recommendation: 'crop suitability notes',
    },
    userLabel: 'You',
    assistantLabel: 'PantaMitra AI',
    loadingHistory: 'Loading conversations...',
    loadingMessages: 'Loading messages...',
    voice: {
      startMic: 'Speak',
      stopMic: 'Stop recording',
      cancelMic: 'Cancel',
      listeningLabel: 'Listening',
      recordingBadge: 'Recording',
      previewHeading: 'Live speech transcript',
      previewEmpty: 'Speak clearly into your microphone...',
      editHint: 'Recognized text appears in the box below so you can edit it before sending.',
      autoReadToggle: 'Read replies aloud',
      listen: 'Listen',
      pause: 'Pause',
      resume: 'Resume',
      stop: 'Stop',
      speaking: 'Reading aloud...',
      paused: 'Playback paused',
      unsupportedInput:
        'Voice input is not supported in this browser. You can still type your question normally below.',
      unsupportedOutput:
        'Voice playback is not supported in this browser.',
      noTeluguVoiceNote:
        'No dedicated Telugu (te-IN) voice was detected on this device; browser default voice will be used.',
      playbackError: 'Could not play voice response on this device.',
      errors: {
        unsupported: 'Voice recognition is not supported in this browser.',
        permission_denied:
          'Microphone permission was denied. Allow microphone access in browser settings or type your message.',
        no_speech: 'No speech was detected. Please try speaking again closer to the microphone.',
        no_microphone: 'No microphone was found on this device. Please type your message instead.',
        network: 'Speech recognition encountered a network issue. Please retry or type below.',
        unknown: 'Could not capture voice input. Please try again or type below.',
      },
    },
  },
  te: {
    title: 'పంటమిత్ర AI సహాయకుడు',
    subtitle:
      'మీ పొలం వివరాలను ఉపయోగించి పంటలు, వాతావరణం, నేల మరియు పాత ఆకు పరిశీలనలపై ప్రశ్నలు అడగండి.',
    safetyNote:
      'ఇది ప్రాథమిక వ్యవసాయ సమాచారం మాత్రమే. పంటమిత్ర AI పురుగుమందుల పరిమాణాలు లేదా రసాయన కలపడం సూచనలను ఇవ్వదు. లక్షణాలు కొనసాగితే స్థానిక వ్యవసాయ అధికారి లేదా KVK ను సంప్రదించండి.',
    newConversation: 'కొత్త సంభాషణ',
    historyHeading: 'చాట్ చరిత్ర',
    historyToggle: 'చరిత్ర',
    noConversations: 'ఇంకా సేవ్ చేసిన సంభాషణలు లేవు.',
    deleteConversation: 'సంభాషణ తొలగించండి',
    clearChat: 'చాట్ క్లియర్ చేయండి',
    clearConfirm: 'ఈ సంభాషణ మరియు సందేశాలను తొలగించాలా?',
    cancel: 'రద్దు',
    confirmDelete: 'తొలగించు',
    languageLabel: 'భాష',
    emptyTitle: 'ఈరోజు మీ పొలం గురించి ఎలా సహాయపడగలను?',
    emptyBody:
      'పొలంలో కనిపిస్తున్న సమస్యను రాయండి లేదా స్పష్టమైన ఆకు ఫోటోను జత చేయండి — అవసరమైన మీ పొలం వివరాలను పరిశీలించి సరైన ప్రశ్నలు మరియు సూచనలు ఇస్తాను.',
    suggestedHeading: 'సూచించిన ప్రశ్నలు',
    suggestedQuestions: [
      'నా మిర్చి ఆకులు ముడుచుకుపోతున్నాయి.',
      'రాబోయే వాతావరణం నా పంటలపై ఎలా ప్రభావం చూపుతుంది?',
      'నా ఇటీవలి ఆకు పరిశీలన చరిత్రను సమీక్షించండి.',
      'ఈ సీజన్‌లో నా నేల మరియు నీటికి ఏ పంటలు అనుకూలం?',
    ],
    composerPlaceholder: 'మీ పంటలు, ఆకులు, వాతావరణం లేదా నేల గురించి అడగండి...',
    attachImage: 'ఆకు ఫోటో జత చేయండి',
    removeImage: 'జత చేసిన ఫోటోను తొలగించండి',
    send: 'పంపండి',
    typing: 'పొలం వివరాలను పరిశీలించి సమాధానం ఇస్తోంది...',
    invalidImageType: 'దయచేసి JPG, JPEG, PNG, లేదా WEBP ఫోటోను జత చేయండి.',
    imageTooLarge: 'ఫోటో పరిమాణం 5 MB కంటే తక్కువగా ఉండాలి.',
    errorGeneric: 'ప్రస్తుతం సమాధానం పొందలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    quotaError:
      'ఉచిత AI కోటా తాత్కాలికంగా పూర్తయింది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
    schemaNotice:
      'Supabase లో చాట్ చరిత్ర పట్టికలు (conversations, conversation_messages) ఇంకా సృష్టించబడలేదు. సంభాషణలను సేవ్ చేయడానికి నవీకరించిన supabase/schema.sql ను రన్ చేయండి.',
    toolsPrefix: 'పరిశీలించిన సమాచారం',
    toolLabels: {
      get_farmer_profile: 'రైతు ప్రొఫైల్',
      get_field_details: 'పొలం & పంట వివరాలు',
      get_weather_forecast: 'Open-Meteo వాతావరణం',
      get_diagnosis_history: 'పరిశీలన చరిత్ర',
      generate_crop_recommendation: 'పంట అనుకూలత గమనికలు',
    },
    userLabel: 'మీరు',
    assistantLabel: 'పంటమిత్ర AI',
    loadingHistory: 'సంభాషణలు లోడ్ అవుతున్నాయి...',
    loadingMessages: 'సందేశాలు లోడ్ అవుతున్నాయి...',
    voice: {
      startMic: 'మాట్లాడండి',
      stopMic: 'రికార్డింగ్ ఆపండి',
      cancelMic: 'రద్దు',
      listeningLabel: 'వింటోంది',
      recordingBadge: 'రికార్డ్ అవుతోంది',
      previewHeading: 'ప్రత్యక్ష మాటల టెక్స్ట్',
      previewEmpty: 'మైక్రోఫోన్‌లో స్పష్టంగా మాట్లాడండి...',
      editHint: 'గుర్తించిన టెక్స్ట్ క్రింది బాక్స్‌లో వస్తుంది — పంపే ముందు సరిచేసుకోవచ్చు.',
      autoReadToggle: 'సమాధానాన్ని వినిపించండి',
      listen: 'వినండి',
      pause: 'ఆపండి',
      resume: 'కొనసాగించండి',
      stop: 'నిలిపివేయండి',
      speaking: 'చదువుతోంది...',
      paused: 'వినిపించడం ఆగింది',
      unsupportedInput:
        'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ సపోర్ట్ లేదు. దయచేసి మీ ప్రశ్నను క్రింద టైప్ చేయండి.',
      unsupportedOutput:
        'ఈ బ్రౌజర్‌లో వాయిస్ ప్లేబ్యాక్ సపోర్ట్ లేదు.',
      noTeluguVoiceNote:
        'ఈ పరికరంలో ప్రత్యేక తెలుగు (te-IN) వాయిస్ అందుబాటులో లేదు; బ్రౌజర్ డిఫాల్ట్ వాయిస్ వాడబడుతుంది.',
      playbackError: 'ఈ పరికరంలో వాయిస్ సమాధానం ప్లే చేయలేకపోయాము.',
      errors: {
        unsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు సపోర్ట్ లేదు.',
        permission_denied:
          'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి లేదా టైప్ చేయండి.',
        no_speech: 'ఎటువంటి మాటలు వినిపించలేదు. మైక్రోఫోన్‌కు దగ్గరగా మళ్లీ మాట్లాడండి.',
        no_microphone: 'ఈ పరికరంలో మైక్రోఫోన్ కనుగొనబడలేదు. దయచేసి టైప్ చేయండి.',
        network: 'వాయిస్ గుర్తింపులో నెట్‌వర్క్ సమస్య ఏర్పడింది. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
        unknown: 'వాయిస్ ఇన్‌పుట్ తీసుకోలేకపోయాము. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
      },
    },
  },
};
