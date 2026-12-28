export interface LabeledOption {
  id: string;
  en: string;
  te: string;
}

export const INDIAN_STATES: LabeledOption[] = [
  { id: 'Andhra Pradesh', en: 'Andhra Pradesh', te: 'ఆంధ్రప్రదేశ్' },
  { id: 'Telangana', en: 'Telangana', te: 'తెలంగాణ' },
  { id: 'Karnataka', en: 'Karnataka', te: 'కర్ణాటక' },
  { id: 'Tamil Nadu', en: 'Tamil Nadu', te: 'తమిళనాడు' },
  { id: 'Maharashtra', en: 'Maharashtra', te: 'మహారాష్ట్ర' },
  { id: 'Madhya Pradesh', en: 'Madhya Pradesh', te: 'మధ్యప్రదేశ్' },
  { id: 'Gujarat', en: 'Gujarat', te: 'గుజరాత్' },
  { id: 'Punjab', en: 'Punjab', te: 'పంజాబ్' },
  { id: 'Haryana', en: 'Haryana', te: 'హర్యానా' },
  { id: 'Uttar Pradesh', en: 'Uttar Pradesh', te: 'ఉత్తరప్రదేశ్' },
  { id: 'Odisha', en: 'Odisha', te: 'ఒడిశా' },
  { id: 'Kerala', en: 'Kerala', te: 'కేరళ' },
  { id: 'West Bengal', en: 'West Bengal', te: 'పశ్చిమ బెంగాల్' },
  { id: 'Rajasthan', en: 'Rajasthan', te: 'రాజస్థాన్' },
  { id: 'Bihar', en: 'Bihar', te: 'బీహార్' },
];

export const IRRIGATION_TYPES: LabeledOption[] = [
  { id: 'rainfed', en: 'Rainfed', te: 'వర్షాధారం' },
  { id: 'borewell', en: 'Borewell', te: 'బోరుబావి' },
  { id: 'canal', en: 'Canal irrigation', te: 'కాలువ నీటిపారుదల' },
  { id: 'drip', en: 'Drip irrigation', te: 'డ్రిప్ నీటిపారుదల' },
  { id: 'sprinkler', en: 'Sprinkler irrigation', te: 'స్ప్రింక్లర్ నీటిపారుదల' },
  { id: 'open_well', en: 'Open well / Tank', te: 'బావి / చెరువు' },
  { id: 'mixed', en: 'Mixed sources', te: 'మిశ్రమ నీటి వనరులు' },
];

export const SOIL_OPTIONS: LabeledOption[] = [
  { id: 'black_cotton', en: 'Black cotton soil (Regur)', te: 'నల్లరేగడి నేల' },
  { id: 'red_loam', en: 'Red sandy loam (Chalka)', te: 'ఎర్ర చల్కా నేల' },
  { id: 'alluvial', en: 'Alluvial / Delta soil', te: 'ఒండ్రు నేల' },
  { id: 'clay', en: 'Heavy clay soil', te: 'బంకమట్టి నేల' },
  { id: 'sandy', en: 'Light sandy soil', te: 'ఇసుక నేల' },
  { id: 'laterite', en: 'Laterite / Red gravel soil', te: 'లాటరైట్ నేల' },
  { id: 'unsure', en: 'Not sure yet', te: 'ఇంకా స్పష్టంగా తెలియదు' },
];

export const CROP_SUGGESTIONS: LabeledOption[] = [
  { id: 'paddy', en: 'Paddy (Rice)', te: 'వరి' },
  { id: 'chilli', en: 'Chilli', te: 'మిర్చి' },
  { id: 'cotton', en: 'Cotton', te: 'పత్తి' },
  { id: 'tomato', en: 'Tomato', te: 'టమాటో' },
  { id: 'maize', en: 'Maize', te: 'మొక్కజొన్న' },
  { id: 'groundnut', en: 'Groundnut', te: 'వేరుశనగ' },
  { id: 'turmeric', en: 'Turmeric', te: 'పసుపు' },
  { id: 'red_gram', en: 'Red gram (Pigeon pea)', te: 'కందులు' },
  { id: 'black_gram', en: 'Black gram', te: 'మినుములు' },
  { id: 'green_gram', en: 'Green gram', te: 'పెసలు' },
  { id: 'sugarcane', en: 'Sugarcane', te: 'చెరకు' },
  { id: 'banana', en: 'Banana', te: 'అరటి' },
  { id: 'onion', en: 'Onion', te: 'ఉల్లి' },
  { id: 'brinjal', en: 'Brinjal', te: 'వంకాయ' },
  { id: 'wheat', en: 'Wheat', te: 'గోధుమ' },
  { id: 'soybean', en: 'Soybean', te: 'సోయాబీన్' },
];

export const CROP_GROWTH_STAGES: LabeledOption[] = [
  { id: 'land_prep', en: 'Sowing / Germination', te: 'విత్తనం / మొలక దశ' },
  { id: 'seedling', en: 'Seedling / Nursery', te: 'నారు దశ' },
  { id: 'vegetative', en: 'Leaf & stem growth', te: 'శాఖీయ పెరుగుదల' },
  { id: 'flowering', en: 'Flowering', te: 'పూత దశ' },
  { id: 'fruiting', en: 'Fruit / Grain filling', te: 'కాయ / గింజ పట్టే దశ' },
  { id: 'maturity', en: 'Near harvest', te: 'కోతకు దగ్గరైన దశ' },
];

export function findLabel(
  options: LabeledOption[],
  id: string | null | undefined,
  lang: 'en' | 'te'
): string {
  if (!id) return '';
  const match = options.find((o) => o.id === id);
  return match ? match[lang] : id;
}
