import { Language } from '../types';

export type AssistantToolName =
  | 'get_farmer_profile'
  | 'get_field_details'
  | 'get_weather_forecast'
  | 'get_diagnosis_history'
  | 'generate_crop_recommendation';

export interface AssistantConversation {
  id: string;
  farmer_id?: string;
  title: string;
  language: Language;
  created_at: string;
  updated_at: string;
}

export interface AssistantMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  image_path?: string | null;
  signed_image_url?: string | null;
  tools_used?: AssistantToolName[] | null;
  language: Language;
  created_at: string;
}

export interface AssistantChatResponse {
  conversation: AssistantConversation | null;
  userMessage: AssistantMessage;
  assistantMessage: AssistantMessage;
  toolsUsed: AssistantToolName[];
  persistenceAvailable: boolean;
  code?: string;
  warning?: string | null;
}
