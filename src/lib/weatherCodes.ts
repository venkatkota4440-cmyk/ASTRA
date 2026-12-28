import { Language, WeatherResponse } from '../types';

export function getWeatherDescription(code: number, language: Language): string {
  const map: Record<number, { en: string; te: string }> = {
    0: { en: 'Clear sky', te: 'నిర్మలమైన ఆకాశం' },
    1: { en: 'Mainly clear', te: 'ఎక్కువగా నిర్మలంగా ఉంది' },
    2: { en: 'Partly cloudy', te: 'పాక్షికంగా మేఘావృతం' },
    3: { en: 'Overcast', te: 'మేఘావృతం' },
    45: { en: 'Foggy', te: 'పొగమంచు' },
    48: { en: 'Rime fog', te: 'దట్టమైన పొగమంచు' },
    51: { en: 'Light drizzle', te: 'తేలికపాటి చినుకులు' },
    53: { en: 'Moderate drizzle', te: 'మధ్యస్థ చినుకులు' },
    55: { en: 'Dense drizzle', te: 'ఎక్కువ చినుకులు' },
    61: { en: 'Light rain', te: 'తేలికపాటి వర్షం' },
    63: { en: 'Moderate rain', te: 'మధ్యస్థ వర్షం' },
    65: { en: 'Heavy rain', te: 'భారీ వర్షం' },
    71: { en: 'Light snow', te: 'తేలికపాటి మంచు' },
    80: { en: 'Passing rain showers', te: 'వర్షపు జల్లులు' },
    81: { en: 'Moderate showers', te: 'మధ్యస్థ జల్లులు' },
    82: { en: 'Heavy showers', te: 'భారీ జల్లులు' },
    95: { en: 'Thunderstorm', te: 'ఉరుములతో కూడిన వర్షం' },
    96: { en: 'Thunderstorm with hail', te: 'వడగండ్ల వర్షం' },
    99: { en: 'Severe thunderstorm', te: 'తీవ్రమైన తుఫాను వర్షం' },
  };

  return map[code]?.[language] ?? (language === 'te' ? 'మారుతున్న వాతావరణం' : 'Variable conditions');
}

export interface FieldNote {
  title: string;
  body: string;
}

/**
 * Generates grounded field-care reminders strictly from actual Open-Meteo readings.
 * Never prescribes chemical doses or invents weather conditions.
 */
export function buildWeatherFieldNotes(
  weather: WeatherResponse,
  language: Language
): FieldNote[] {
  const notes: FieldNote[] = [];
  const { current, daily } = weather;
  const today = daily[0];
  const rainSoonProb = today?.precipitationProbMax ?? 0;
  const rainSoonMm = today?.precipitationSumMm ?? 0;

  if (rainSoonProb >= 50 || rainSoonMm >= 3 || current.precipitationMm > 0) {
    notes.push(
      language === 'te'
        ? {
            title: 'వర్ష సూచన గమనిక',
            body: `నేడు వర్ష అవకాశం ${rainSoonProb}% గా ఉంది. ఫీల్డ్ డ్రైనేజీ మార్గాలను తెరిచి ఉంచండి మరియు వర్షం పడే సమయంలో ఎటువంటి పిచికారీ పనులు చేయకండి.`,
          }
        : {
            title: 'Rain and drainage watch',
            body: `Open-Meteo shows a ${rainSoonProb}% rain probability today. Check field drainage channels and avoid foliar spraying ahead of expected rainfall.`,
          }
    );
  }

  if (current.windSpeedKmh >= 18) {
    notes.push(
      language === 'te'
        ? {
            title: 'అధిక గాలి వేగం',
            body: `ప్రస్తుతం గాలి వేగం ${Math.round(current.windSpeedKmh)} కి.మీ/గం గా ఉంది. గాలి ఎక్కువగా ఉన్నప్పుడు పిచికారీ మందులు ఇతర పంటలపై పడే ప్రమాదం ఉంటుంది; గాలి తగ్గిన సమయాన్ని ఎంచుకోండి.`,
          }
        : {
            title: 'Elevated wind caution',
            body: `Wind is currently ${Math.round(current.windSpeedKmh)} km/h. High wind increases drift risk during spraying and can stress tall or newly transplanted crops.`,
          }
    );
  }

  if (current.humidityPercent >= 78) {
    notes.push(
      language === 'te'
        ? {
            title: 'అధిక తేమ — ఆకుల పరిశీలన',
            body: `గాలిలో తేమ ${Math.round(current.humidityPercent)}% గా ఉంది. అధిక తేమ ఫంగస్ లక్షణాలు పెరగడానికి దోహదం చేస్తుంది; ఉదయం ఆకులు ఆరిన తర్వాత పొలాన్ని పరిశీలించండి.`,
          }
        : {
            title: 'High humidity monitoring',
            body: `Relative humidity is ${Math.round(current.humidityPercent)}%. Prolonged dampness favors fungal leaf issues; inspect lower leaves and inner canopy closely.`,
          }
    );
  }

  if (current.temperatureC >= 35) {
    notes.push(
      language === 'te'
        ? {
            title: 'అధిక వేడి సంరక్షణ',
            body: `ఉష్ణోగ్రత ${Math.round(current.temperatureC)}°C గా నమోదైంది. పంటపై వేడి ఒత్తిడిని తగ్గించడానికి తెల్లవారుజామున లేదా సాయంత్రం నీరు పెట్టడం మంచిది.`,
          }
        : {
            title: 'High temperature care',
            body: `Current temperature is ${Math.round(current.temperatureC)}°C. Prefer early morning or evening irrigation to reduce evaporation and plant heat stress.`,
          }
    );
  }

  if (notes.length === 0) {
    notes.push(
      language === 'te'
        ? {
            title: 'సాధారణ పొలం పనులకు అనుకూల వాతావరణం',
            body: `ప్రస్తుతం ఉష్ణోగ్రత ${Math.round(current.temperatureC)}°C, తేమ ${Math.round(current.humidityPercent)}%, గాలి వేగం ${Math.round(current.windSpeedKmh)} కి.మీ/గం గా ఉన్నాయి. సాధారణ పంట పరిశీలన మరియు కలుపు నివారణకు ఇది అనుకూల సమయం.`,
          }
        : {
            title: 'Moderate field conditions',
            body: `Current readings show ${Math.round(current.temperatureC)}°C, ${Math.round(current.humidityPercent)}% humidity, and ${Math.round(current.windSpeedKmh)} km/h wind — suitable for routine scouting and manual field care.`,
          }
    );
  }

  return notes;
}

export function formatWeatherSummaryForAI(
  weather: WeatherResponse,
  locationLabel: string
): string {
  const today = weather.daily[0];
  return `Location: ${locationLabel} (${weather.latitude.toFixed(2)}, ${weather.longitude.toFixed(2)}). Source: Open-Meteo observed ${weather.current.observedAt}. Current temperature ${weather.current.temperatureC}°C, humidity ${weather.current.humidityPercent}%, wind ${weather.current.windSpeedKmh} km/h, current precipitation ${weather.current.precipitationMm} mm. Today's forecast: high ${today?.tempMaxC ?? 'N/A'}°C, low ${today?.tempMinC ?? 'N/A'}°C, rain probability ${today?.precipitationProbMax ?? 'N/A'}%, expected rain ${today?.precipitationSumMm ?? 'N/A'} mm.`;
}
