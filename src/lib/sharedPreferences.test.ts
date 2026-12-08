import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPreferenceScopeKey,
  markSharedAvatarSynced,
  readSharedProfilePreferences,
  resolveEffectiveAvatar,
  StorageLike,
  writeSharedAvatarPreference,
} from './sharedPreferences';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('getPreferenceScopeKey separates real user UUIDs from preview/anonymous sessions', () => {
  assert.equal(getPreferenceScopeKey(undefined), 'preview');
  assert.equal(getPreferenceScopeKey(''), 'preview');
  assert.equal(getPreferenceScopeKey('usr-temp-1'), 'preview');
  assert.equal(
    getPreferenceScopeKey('4d6d1234-aaaa-4bbb-8ccc-1234567890ab'),
    '4d6d1234-aaaa-4bbb-8ccc-1234567890ab'
  );
});

test('writeSharedAvatarPreference and markSharedAvatarSynced persist and clear avatar selections cleanly', () => {
  const storage = createMemoryStorage();
  const messages: unknown[] = [];
  const channel = { postMessage: (msg: unknown) => messages.push(msg) };
  const scope = 'user-123';

  const saved = writeSharedAvatarPreference(
    scope,
    '/avatars/avatar-55.svg',
    true,
    storage,
    channel
  );
  assert.equal(saved.avatarUrl, '/avatars/avatar-55.svg');
  assert.equal(saved.pendingAvatarSync, true);
  assert.equal(messages.length, 1);

  const loaded = readSharedProfilePreferences(scope, storage);
  assert.equal(loaded?.avatarUrl, '/avatars/avatar-55.svg');
  assert.equal(loaded?.pendingAvatarSync, true);

  markSharedAvatarSynced(scope, '/avatars/avatar-55.svg', storage);
  const synced = readSharedProfilePreferences(scope, storage);
  assert.equal(synced?.pendingAvatarSync, false);

  // Clearing avatar back to initials persists as null
  writeSharedAvatarPreference(scope, undefined, false, storage, channel);
  const cleared = readSharedProfilePreferences(scope, storage);
  assert.equal(cleared?.avatarUrl, null);
  assert.equal(cleared?.pendingAvatarSync, false);
});

test('resolveEffectiveAvatar prioritizes unsynced local changes and defers to remote Supabase otherwise', () => {
  const storage = createMemoryStorage();
  const scope = 'user-abc';

  // Case 1: Remote has avatar-12, local is already synced with avatar-01 -> remote wins (cross-device update)
  writeSharedAvatarPreference(scope, '/avatars/avatar-01.svg', false, storage, null);
  const syncedPref = readSharedProfilePreferences(scope, storage);
  const crossDevice = resolveEffectiveAvatar('/avatars/avatar-12.svg', syncedPref);
  assert.equal(crossDevice.avatarUrl, '/avatars/avatar-12.svg');
  assert.equal(crossDevice.needsRemotePush, false);

  // Case 2: User updated avatar offline on mobile (pendingAvatarSync: true) -> local wins and triggers push
  writeSharedAvatarPreference(scope, '/avatars/avatar-60.svg', true, storage, null);
  const pendingPref = readSharedProfilePreferences(scope, storage);
  const offlinePending = resolveEffectiveAvatar('/avatars/avatar-12.svg', pendingPref);
  assert.equal(offlinePending.avatarUrl, '/avatars/avatar-60.svg');
  assert.equal(offlinePending.needsRemotePush, true);

  // Case 3: Pending clear back to initials (null) vs remote having avatar-12 -> clears remote
  writeSharedAvatarPreference(scope, undefined, true, storage, null);
  const pendingClear = readSharedProfilePreferences(scope, storage);
  const clearResult = resolveEffectiveAvatar('/avatars/avatar-12.svg', pendingClear);
  assert.equal(clearResult.avatarUrl, undefined);
  assert.equal(clearResult.needsRemotePush, true);
});
