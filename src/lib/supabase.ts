import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

export const REMEMBER_ME_STORAGE_KEY = 'fluckero_remember_me_v1';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseUrl.trim().length > 0 &&
    supabasePublishableKey &&
    supabasePublishableKey.trim().length > 0
);

function isCodeVerifierKey(key: string): boolean {
  return key.endsWith('-code-verifier');
}

function isAuthTokenKey(key: string): boolean {
  return (key.startsWith('sb-') || key.startsWith('supabase.auth.')) && !isCodeVerifierKey(key);
}

export function getRememberMePreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(REMEMBER_ME_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function purgeAuthKeysFromStorage(storage: Storage): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && (isAuthTokenKey(k) || isCodeVerifierKey(k))) keys.push(k);
    }
    for (const k of keys) {
      storage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

function moveAuthKeysBetweenStorages(from: Storage, to: Storage): void {
  try {
    const entries: Array<[string, string]> = [];
    for (let i = 0; i < from.length; i += 1) {
      const k = from.key(i);
      if (k && isAuthTokenKey(k)) {
        const val = from.getItem(k);
        if (val !== null) entries.push([k, val]);
      }
    }
    for (const [k, val] of entries) {
      to.setItem(k, val);
      from.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Switches session persistence securely between persistent localStorage ("Se souvenir de moi")
 * and ephemeral tab-scoped sessionStorage (shared/public devices), migrating active tokens
 * and scrubbing the previous store so zero stale credentials remain.
 */
export function setRememberMePreference(remember: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMEMBER_ME_STORAGE_KEY, remember ? 'true' : 'false');
    if (remember) {
      moveAuthKeysBetweenStorages(window.sessionStorage, window.localStorage);
    } else {
      moveAuthKeysBetweenStorages(window.localStorage, window.sessionStorage);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearAllAuthTokens(): void {
  if (typeof window === 'undefined') return;
  purgeAuthKeysFromStorage(window.localStorage);
  purgeAuthKeysFromStorage(window.sessionStorage);
}

const adaptiveAuthStorage = {
  getItem: (key: string): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      // Allow PKCE code verifier across tabs when clicking email confirmation links
      if (isCodeVerifierKey(key)) {
        return (
          window.localStorage.getItem(key) ??
          window.sessionStorage.getItem(key)
        );
      }
      if (getRememberMePreference()) {
        return (
          window.localStorage.getItem(key) ??
          window.sessionStorage.getItem(key)
        );
      }
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    if (typeof window === 'undefined') return;
    try {
      if (isCodeVerifierKey(key) || getRememberMePreference()) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage quota errors
    }
  },
  removeItem: (key: string): void => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  },
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!.trim(), supabasePublishableKey!.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storage: adaptiveAuthStorage,
      },
    })
  : null;
