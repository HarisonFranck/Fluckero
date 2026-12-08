import { AppRoute, Language } from '../types';

export type DevicePlatform = 'ios' | 'android' | 'desktop';

export type PushPermissionState =
  | 'default'
  | 'granted'
  | 'denied'
  | 'ios-needs-install'
  | 'unsupported';

export interface DevicePlatformInfo {
  platform: DevicePlatform;
  isAndroid: boolean;
  isIOS: boolean;
  isIOSSafari: boolean;
  isStandalone: boolean;
  supportsNotificationApi: boolean;
  supportsServiceWorker: boolean;
}

export interface PlatformDetectionEnv {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  isStandalone?: boolean;
  hasNotification?: boolean;
  hasServiceWorker?: boolean;
}

export function isRunningStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function detectDevicePlatform(env?: PlatformDetectionEnv): DevicePlatformInfo {
  const ua =
    env?.userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const navPlatform =
    env?.platform ??
    (typeof navigator !== 'undefined' ? navigator.platform : '');
  const maxTouchPoints =
    env?.maxTouchPoints ??
    (typeof navigator !== 'undefined' ? (navigator.maxTouchPoints ?? 0) : 0);

  const isStandalone =
    env?.isStandalone ?? isRunningStandaloneMode();

  const isIOS =
    /iphone|ipad|ipod/i.test(ua) ||
    (navPlatform === 'MacIntel' && maxTouchPoints > 1);
  const isAndroid = !isIOS && /android/i.test(ua);
  const platform: DevicePlatform = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';

  // On iOS, Safari has "Safari" and excludes third-party WebKit wrappers (CriOS, FxiOS, EdgiOS, etc.)
  const isThirdPartyIOSBrowser =
    /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|FBAN|FBAV|Instagram|WhatsApp/i.test(ua);
  const isIOSSafari = isIOS && /Safari/i.test(ua) && !isThirdPartyIOSBrowser;

  const supportsNotificationApi =
    env?.hasNotification ??
    (typeof window !== 'undefined' && 'Notification' in window);
  const supportsServiceWorker =
    env?.hasServiceWorker ??
    (typeof navigator !== 'undefined' && 'serviceWorker' in navigator);

  return {
    platform,
    isAndroid,
    isIOS,
    isIOSSafari,
    isStandalone,
    supportsNotificationApi,
    supportsServiceWorker,
  };
}

export function resolvePushPermissionState(env?: {
  platformInfo?: DevicePlatformInfo;
  notificationPermission?: NotificationPermission;
}): PushPermissionState {
  const platformInfo = env?.platformInfo ?? detectDevicePlatform();

  // Per Apple iOS 16.4+ Web Push specification, Notification API is exposed
  // only once the web app is added to the Home Screen (standalone PWA mode).
  if (platformInfo.isIOS && !platformInfo.isStandalone && !platformInfo.supportsNotificationApi) {
    return 'ios-needs-install';
  }

  if (!platformInfo.supportsNotificationApi) {
    return 'unsupported';
  }

  if (env?.notificationPermission) {
    return env.notificationPermission as PushPermissionState;
  }

  if (typeof Notification !== 'undefined') {
    return Notification.permission as PushPermissionState;
  }

  return 'unsupported';
}

export interface IncomingMessageFilterParams {
  messageId: string;
  conversationId: string;
  senderProfileId: string;
  currentProfileId: string;
  blockedMemberIds: string[];
  messagesNotificationsEnabled: boolean;
  activeRoute: AppRoute;
  activeConversationId: string;
  isDocumentVisible: boolean;
  seenMessageIds?: Set<string>;
}

export function shouldNotifyIncomingMessage(
  params: IncomingMessageFilterParams
): boolean {
  if (!params.conversationId || !params.senderProfileId) return false;
  if (params.senderProfileId === params.currentProfileId) return false;
  if (params.blockedMemberIds.includes(params.senderProfileId)) return false;
  if (!params.messagesNotificationsEnabled) return false;
  if (params.messageId && params.seenMessageIds?.has(params.messageId)) {
    return false;
  }

  // Suppress local push banner only when the user is actively viewing this exact thread in foreground.
  const isViewingActiveThread =
    params.activeRoute === 'conversation' &&
    params.activeConversationId === params.conversationId &&
    params.isDocumentVisible;

  return !isViewingActiveThread;
}

export interface IncomingMessageNotificationPayload {
  title: string;
  body: string;
  route: AppRoute;
  targetId: string;
  tag: string;
  renotify: boolean;
  icon: string;
  badge: string;
  url: string;
}

export function buildIncomingMessageNotificationPayload(params: {
  conversationId: string;
  senderPseudonym?: string;
  content: string;
  lang: Language;
}): IncomingMessageNotificationPayload {
  const normalized = params.content.replace(/\s+/g, ' ').trim();
  const truncated =
    normalized.length > 140
      ? `${normalized.slice(0, 139).trimEnd()}…`
      : normalized ||
        (params.lang === 'fr'
          ? 'Vous avez reçu un nouveau message privé.'
          : 'You received a new private message.');

  const cleanPseudo = params.senderPseudonym?.trim();
  const title = cleanPseudo
    ? params.lang === 'fr'
      ? `Nouveau message de ${cleanPseudo}`
      : `New message from ${cleanPseudo}`
    : params.lang === 'fr'
      ? 'Nouveau message Fluckero'
      : 'New Fluckero message';

  const targetId = params.conversationId;
  return {
    title,
    body: truncated,
    route: 'conversation',
    targetId,
    tag: `fluckero-msg-${targetId}`,
    renotify: true,
    icon: '/icons/android-chrome-192x192.png',
    badge: '/icons/favicon-96x96.png',
    url: `/?route=conversation&targetId=${encodeURIComponent(targetId)}`,
  };
}

const ALLOWED_NOTIFICATION_ROUTES: ReadonlySet<AppRoute> = new Set<AppRoute>([
  'home',
  'archive',
  'cercle',
  'messagerie',
  'conversation',
  'demande-discussion',
  'mon-compte',
  'profil',
  'admin',
]);

export function parseNotificationDeepLink(
  search: string
): { route: AppRoute; targetId?: string } | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawRoute = params.get('route') as AppRoute | null;
  if (!rawRoute || !ALLOWED_NOTIFICATION_ROUTES.has(rawRoute)) {
    return null;
  }
  const targetId = params.get('targetId')?.trim() || undefined;
  return { route: rawRoute, targetId };
}

/**
 * Safely invokes Notification.requestPermission() directly inside a user gesture,
 * supporting both modern Promise-based browsers (Chrome Android, Safari iOS 16.4+)
 * and legacy callback-based implementations.
 */
export async function requestBrowserNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  return new Promise<NotificationPermission>((resolve) => {
    let settled = false;
    const finish = (perm: NotificationPermission) => {
      if (settled) return;
      settled = true;
      resolve(perm);
    };

    try {
      const maybePromise = Notification.requestPermission((perm) => {
        finish(perm);
      });
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then((perm) => finish(perm))
          .catch(() => finish(Notification.permission));
      }
    } catch {
      finish(Notification.permission);
    }
  });
}
