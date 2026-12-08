export const SHARED_PREFS_STORAGE_KEY = 'fluckero_shared_prefs_v1';
export const SHARED_PREFS_CHANNEL_NAME = 'fluckero_shared_prefs_channel_v1';

export interface SharedProfilePreferences {
  avatarUrl: string | null;
  pendingAvatarSync: boolean;
  avatarUpdatedAt: string;
}

export interface SharedPreferencesStore {
  version: 1;
  profiles: Record<string, SharedProfilePreferences>;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface BroadcastLike {
  postMessage: (message: unknown) => void;
}

function defaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getPreferenceScopeKey(userId?: string | null): string {
  const clean = (userId ?? '').trim();
  if (!clean || clean.startsWith('usr-')) return 'preview';
  return clean;
}

function createEmptyStore(): SharedPreferencesStore {
  return {
    version: 1,
    profiles: {},
  };
}

export function readSharedPreferencesStore(
  storage: StorageLike | null = defaultStorage()
): SharedPreferencesStore {
  if (!storage) return createEmptyStore();
  try {
    const raw = storage.getItem(SHARED_PREFS_STORAGE_KEY);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw) as Partial<SharedPreferencesStore> | null;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.profiles !== 'object' || !parsed.profiles) {
      return createEmptyStore();
    }
    const cleanProfiles: Record<string, SharedProfilePreferences> = {};
    for (const [scopeKey, entry] of Object.entries(parsed.profiles)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Partial<SharedProfilePreferences>;
      cleanProfiles[scopeKey] = {
        avatarUrl: typeof e.avatarUrl === 'string' && e.avatarUrl.trim() ? e.avatarUrl : null,
        pendingAvatarSync: Boolean(e.pendingAvatarSync),
        avatarUpdatedAt:
          typeof e.avatarUpdatedAt === 'string' ? e.avatarUpdatedAt : new Date(0).toISOString(),
      };
    }
    return {
      version: 1,
      profiles: cleanProfiles,
    };
  } catch {
    return createEmptyStore();
  }
}

function writeSharedPreferencesStore(
  store: SharedPreferencesStore,
  storage: StorageLike | null = defaultStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SHARED_PREFS_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function readSharedProfilePreferences(
  scopeKey: string,
  storage: StorageLike | null = defaultStorage()
): SharedProfilePreferences | null {
  const store = readSharedPreferencesStore(storage);
  return store.profiles[scopeKey] ?? null;
}

export function notifySharedPreferencesChannel(
  scopeKey: string,
  avatarUrl: string | undefined,
  channel?: BroadcastLike | null
): void {
  if (channel) {
    try {
      channel.postMessage({ type: 'avatar-updated', scopeKey, avatarUrl: avatarUrl ?? null });
    } catch {
      // Ignore broadcast errors
    }
    return;
  }
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const bc = new BroadcastChannel(SHARED_PREFS_CHANNEL_NAME);
    bc.postMessage({ type: 'avatar-updated', scopeKey, avatarUrl: avatarUrl ?? null });
    bc.close();
  } catch {
    // BroadcastChannel unavailable in restricted browser contexts
  }
}

export function writeSharedAvatarPreference(
  scopeKey: string,
  avatarUrl: string | undefined,
  pendingAvatarSync: boolean,
  storage: StorageLike | null = defaultStorage(),
  channel?: BroadcastLike | null
): SharedProfilePreferences {
  const store = readSharedPreferencesStore(storage);
  const entry: SharedProfilePreferences = {
    avatarUrl: avatarUrl && avatarUrl.trim() ? avatarUrl.trim() : null,
    pendingAvatarSync,
    avatarUpdatedAt: new Date().toISOString(),
  };
  store.profiles[scopeKey] = entry;
  writeSharedPreferencesStore(store, storage);
  notifySharedPreferencesChannel(scopeKey, entry.avatarUrl ?? undefined, channel);
  return entry;
}

export function markSharedAvatarSynced(
  scopeKey: string,
  syncedAvatarUrl: string | undefined,
  storage: StorageLike | null = defaultStorage()
): SharedProfilePreferences {
  return writeSharedAvatarPreference(scopeKey, syncedAvatarUrl, false, storage, null);
}

/**
 * Reconciles the cross-device Supabase avatar with any offline/pending local device choice.
 * - If the current device has an unsynced avatar update (`pendingAvatarSync: true`), preserve it
 *   and signal `needsRemotePush: true` so it flushes to Supabase immediately.
 * - Otherwise, Supabase is authoritative across Web, Desktop, iOS & Android and updates local cache.
 */
export function resolveEffectiveAvatar(
  remoteAvatarUrl: string | undefined,
  localPref: SharedProfilePreferences | null
): { avatarUrl: string | undefined; needsRemotePush: boolean } {
  const cleanRemote =
    remoteAvatarUrl && remoteAvatarUrl.trim() ? remoteAvatarUrl.trim() : undefined;

  if (localPref?.pendingAvatarSync) {
    const cleanLocal =
      localPref.avatarUrl && localPref.avatarUrl.trim() ? localPref.avatarUrl.trim() : undefined;
    return {
      avatarUrl: cleanLocal,
      needsRemotePush: cleanLocal !== cleanRemote,
    };
  }

  return {
    avatarUrl: cleanRemote,
    needsRemotePush: false,
  };
}

export function subscribeSharedPreferencesUpdates(
  onUpdate: (scopeKey: string, avatarUrl: string | undefined) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (e.key !== SHARED_PREFS_STORAGE_KEY) return;
    const store = readSharedPreferencesStore();
    for (const [scopeKey, pref] of Object.entries(store.profiles)) {
      onUpdate(scopeKey, pref.avatarUrl ?? undefined);
    }
  };
  window.addEventListener('storage', handleStorage);

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(SHARED_PREFS_CHANNEL_NAME);
      bc.onmessage = (event) => {
        const msg = event.data as { type?: string; scopeKey?: string; avatarUrl?: string | null } | null;
        if (msg?.type === 'avatar-updated' && typeof msg.scopeKey === 'string') {
          onUpdate(msg.scopeKey, msg.avatarUrl ?? undefined);
        }
      };
    } catch {
      bc = null;
    }
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    try {
      bc?.close();
    } catch {
      // Ignore close error
    }
  };
}
