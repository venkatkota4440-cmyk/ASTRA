import { AuthScreen } from '../types/auth';
import { DashboardSection } from '../types/dashboard';

export type AppRouteMatch =
  | { kind: 'root' }
  | { kind: 'logout' }
  | { kind: 'auth'; screen: AuthScreen }
  | { kind: 'onboarding' }
  | { kind: 'dashboard'; section: DashboardSection };

export function normalizePathname(raw: string): string {
  const cleaned = raw.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned.toLowerCase();
}

export function parseAppRoute(pathname: string): AppRouteMatch {
  const p = normalizePathname(pathname);
  switch (p) {
    case '/':
      return { kind: 'root' };
    case '/logout':
    case '/signout':
      return { kind: 'logout' };
    case '/login':
    case '/signin':
      return { kind: 'auth', screen: 'login' };
    case '/register':
    case '/signup':
      return { kind: 'auth', screen: 'signup' };
    case '/forgot-password':
    case '/forgot':
      return { kind: 'auth', screen: 'forgot' };
    case '/reset-password':
    case '/reset':
      return { kind: 'auth', screen: 'reset' };
    case '/onboarding':
      return { kind: 'onboarding' };
    case '/dashboard':
    case '/overview':
      return { kind: 'dashboard', section: 'overview' };
    case '/farms':
      return { kind: 'dashboard', section: 'farms' };
    case '/diagnosis':
    case '/scanner':
      return { kind: 'dashboard', section: 'scanner' };
    case '/weather':
      return { kind: 'dashboard', section: 'weather' };
    case '/market':
    case '/prices':
      return { kind: 'dashboard', section: 'market' };
    case '/recommendations':
      return { kind: 'dashboard', section: 'recommendations' };
    case '/assistant':
      return { kind: 'dashboard', section: 'assistant' };
    case '/history':
      return { kind: 'dashboard', section: 'history' };
    case '/settings':
      return { kind: 'dashboard', section: 'settings' };
    default:
      return { kind: 'root' };
  }
}

export function pathForAuthScreen(screen: AuthScreen): string {
  switch (screen) {
    case 'login':
      return '/login';
    case 'signup':
      return '/register';
    case 'forgot':
      return '/forgot-password';
    case 'reset':
      return '/reset-password';
  }
}

export function pathForDashboardSection(section: DashboardSection): string {
  switch (section) {
    case 'overview':
      return '/dashboard';
    case 'farms':
      return '/farms';
    case 'scanner':
      return '/diagnosis';
    case 'weather':
      return '/weather';
    case 'market':
      return '/market';
    case 'recommendations':
      return '/recommendations';
    case 'assistant':
      return '/assistant';
    case 'history':
      return '/history';
    case 'settings':
      return '/settings';
  }
}

export function navigateToPath(targetPath: string, replace = false): void {
  const current = normalizePathname(window.location.pathname);
  const next = normalizePathname(targetPath);
  if (current === next) return;
  if (replace) {
    window.history.replaceState({}, '', targetPath);
  } else {
    window.history.pushState({}, '', targetPath);
  }
}
