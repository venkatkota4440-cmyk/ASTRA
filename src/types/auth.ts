export type AuthScreen = 'login' | 'signup' | 'forgot' | 'reset';

export interface AuthConfig {
  configured: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  googleEnabled: boolean;
  phoneAuthEnabled: boolean;
}

export type { FarmerProfile } from './onboarding';
