import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIncomingMessageNotificationPayload,
  detectDevicePlatform,
  parseNotificationDeepLink,
  resolvePushPermissionState,
  shouldNotifyIncomingMessage,
} from './pushNotifications';

test('detectDevicePlatform distinguishes Android, iOS Safari, iOS third-party, and desktop', () => {
  const android = detectDevicePlatform({
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36',
    isStandalone: false,
    hasNotification: true,
    hasServiceWorker: true,
  });
  assert.equal(android.platform, 'android');
  assert.equal(android.isAndroid, true);
  assert.equal(android.isIOS, false);

  const iosSafari = detectDevicePlatform({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    isStandalone: false,
    hasNotification: false,
    hasServiceWorker: true,
  });
  assert.equal(iosSafari.platform, 'ios');
  assert.equal(iosSafari.isIOS, true);
  assert.equal(iosSafari.isIOSSafari, true);

  const iosChrome = detectDevicePlatform({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.0.0 Mobile/15E148 Safari/604.1',
    isStandalone: false,
    hasNotification: false,
    hasServiceWorker: true,
  });
  assert.equal(iosChrome.isIOS, true);
  assert.equal(iosChrome.isIOSSafari, false);

  const ipadDesktopMode = detectDevicePlatform({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    platform: 'MacIntel',
    maxTouchPoints: 5,
    isStandalone: true,
    hasNotification: true,
    hasServiceWorker: true,
  });
  assert.equal(ipadDesktopMode.isIOS, true);
  assert.equal(ipadDesktopMode.isStandalone, true);
});

test('resolvePushPermissionState enforces iOS Home Screen rule before standalone', () => {
  const iosTab = detectDevicePlatform({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1',
    isStandalone: false,
    hasNotification: false,
    hasServiceWorker: true,
  });
  assert.equal(
    resolvePushPermissionState({ platformInfo: iosTab }),
    'ios-needs-install'
  );

  const iosStandalone = detectDevicePlatform({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1',
    isStandalone: true,
    hasNotification: true,
    hasServiceWorker: true,
  });
  assert.equal(
    resolvePushPermissionState({
      platformInfo: iosStandalone,
      notificationPermission: 'default',
    }),
    'default'
  );
  assert.equal(
    resolvePushPermissionState({
      platformInfo: iosStandalone,
      notificationPermission: 'granted',
    }),
    'granted'
  );
});

test('shouldNotifyIncomingMessage filters self, blocked, disabled prefs, duplicates, and active foreground thread', () => {
  const base = {
    messageId: 'msg-1',
    conversationId: 'conv-1',
    senderProfileId: 'peer-1',
    currentProfileId: 'me-1',
    blockedMemberIds: [] as string[],
    messagesNotificationsEnabled: true,
    activeRoute: 'home' as const,
    activeConversationId: '',
    isDocumentVisible: true,
    seenMessageIds: new Set<string>(),
  };

  assert.equal(shouldNotifyIncomingMessage(base), true);
  assert.equal(
    shouldNotifyIncomingMessage({ ...base, senderProfileId: 'me-1' }),
    false
  );
  assert.equal(
    shouldNotifyIncomingMessage({ ...base, blockedMemberIds: ['peer-1'] }),
    false
  );
  assert.equal(
    shouldNotifyIncomingMessage({ ...base, messagesNotificationsEnabled: false }),
    false
  );
  assert.equal(
    shouldNotifyIncomingMessage({
      ...base,
      activeRoute: 'conversation',
      activeConversationId: 'conv-1',
      isDocumentVisible: true,
    }),
    false
  );
  // Still notify when viewing the thread on screen, if app/tab is backgrounded
  assert.equal(
    shouldNotifyIncomingMessage({
      ...base,
      activeRoute: 'conversation',
      activeConversationId: 'conv-1',
      isDocumentVisible: false,
    }),
    true
  );
  // Still notify when viewing a DIFFERENT conversation
  assert.equal(
    shouldNotifyIncomingMessage({
      ...base,
      activeRoute: 'conversation',
      activeConversationId: 'conv-2',
      isDocumentVisible: true,
    }),
    true
  );
  // Deduplication
  assert.equal(
    shouldNotifyIncomingMessage({
      ...base,
      seenMessageIds: new Set(['msg-1']),
    }),
    false
  );
});

test('buildIncomingMessageNotificationPayload formats title, body truncation, and deep link', () => {
  const longText = 'Bonjour   '.repeat(30);
  const fr = buildIncomingMessageNotificationPayload({
    conversationId: 'conv-abc',
    senderPseudonym: 'Camille78',
    content: longText,
    lang: 'fr',
  });
  assert.equal(fr.title, 'Nouveau message de Camille78');
  assert.equal(fr.body.length <= 140, true);
  assert.equal(fr.body.endsWith('…'), true);
  assert.equal(fr.tag, 'fluckero-msg-conv-abc');
  assert.equal(fr.renotify, true);
  assert.equal(fr.url, '/?route=conversation&targetId=conv-abc');

  const enFallback = buildIncomingMessageNotificationPayload({
    conversationId: 'conv-xyz',
    content: '   ',
    lang: 'en',
  });
  assert.equal(enFallback.title, 'New Fluckero message');
  assert.equal(enFallback.body, 'You received a new private message.');
});

test('parseNotificationDeepLink parses valid routes and rejects invalid ones', () => {
  assert.deepEqual(
    parseNotificationDeepLink('?route=conversation&targetId=conv-123'),
    { route: 'conversation', targetId: 'conv-123' }
  );
  assert.deepEqual(
    parseNotificationDeepLink('?route=messagerie'),
    { route: 'messagerie', targetId: undefined }
  );
  assert.equal(parseNotificationDeepLink('?route=unknown_hack'), null);
  assert.equal(parseNotificationDeepLink('?code=oauth'), null);
});
