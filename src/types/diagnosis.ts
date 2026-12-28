export type DiagnosisSeverity = 'low' | 'moderate' | 'high' | 'uncertain' | null;

export interface DiagnosisResultPayload {
  crop: string;
  likely_problem: string;
  confidence: number;
  confidence_type: 'model_estimate';
  severity: DiagnosisSeverity;
  visible_symptoms: string[];
  alternative_causes: string[];
  weather_note: string | null;
  next_steps: string[];
  additional_questions: string[];
  expert_review_required: boolean;
  language: 'en' | 'te';
  /** Server-derived flag when image is unclear or confidence < threshold */
  low_confidence: boolean;
  /** Server-configured low-confidence threshold */
  confidence_threshold: number;
  /** Optional safety note returned by the server */
  safety_note: string;
  /** ISO timestamp when analyzed */
  analyzed_at: string;
}

export interface DiagnosisRecord {
  id: string;
  farmer_id: string;
  field_id: string | null;
  crop_name: string;
  image_path: string | null;
  signed_image_url?: string | null;
  result_json: DiagnosisResultPayload;
  confidence: number;
  language: 'en' | 'te';
  created_at: string;
}
