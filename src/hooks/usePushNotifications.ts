import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildIncomingMessageNotificationPayload,
  detectDevicePlatform,
  DevicePlatformInfo,
  PushPermissionState,
  requestBrowserNotificationPermission,
  resolvePushPermissionState,
  shouldNotifyIncomingMessage,
} from '../lib/pushNotifications';
import { AppRoute, Language, NotificationPreferences } from '../types';

export type { PushPermissionState };

const PROMPT_DISMISSED_KEY = 'fluckero_push_prompt_dismissed_v1';

interface AndroidFriendlyNotificationOptions extends NotificationOptions {
  renotify?: boolean;
  vibrate?: number[];
}

async function resolveActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing?.active) {
      return existing;
    }

    const readyOrTimeout = await Promise.race([
      navigator.serviceWorker.ready.catch(() => null),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1200)),
    ]);

    if (readyOrTimeout?.active) {
      return readyOrTimeout;
    }

    // Attempt registration if not yet registered (e.g. mobile first boot)
    const reg = await navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch(() => null);
    if (reg?.active) {
      return reg;
    }
    return existing ?? reg ?? null;
  } catch {
    return null;
  }
}

export function usePushNotifications(preferences?: NotificationPreferences) {
  const [platformInfo, setPlatformInfo] = useState<DevicePlatformInfo>(() =>
    detectDevicePlatform()
  );
  const [permission, setPermission] = useState<PushPermissionState>(() =>
    resolvePushPermissionState()
  );
  const [isPrompting, setIsPrompting] = useState(false);
  const [softPromptDismissed, setSoftPromptDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PROMPT_DISMISSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const seenMessageIdsRef = useRef<Set<string>>(new Set());

  const syncPermission = useCallback(() => {
    const nextPlatform = detectDevicePlatform();
    setPlatformInfo(nextPlatform);
    setPermission(resolvePushPermissionState({ platformInfo: nextPlatform }));
  }, []);

  useEffect(() => {
    syncPermission();
    const handleFocus = () => syncPermission();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncPermission();
    };
    const mql = window.matchMedia?.('(display-mode: standalone)');
    const handleStandaloneChange = () => syncPermission();

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    mql?.addEventListener?.('change', handleStandaloneChange);

    let permissionStatus: PermissionStatus | null = null;
    if ('permissions' in navigator && typeof navigator.permissions?.query === 'function') {
      navigator.permissions
        .query({ name: 'notifications' as PermissionName })
        .then((status) => {
          permissionStatus = status;
          status.onchange = () => syncPermission();
        })
        .catch(() => {
          // Safari iOS may throw on Permissions API for 'notifications'
        });
    }

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      mql?.removeEventListener?.('change', handleStandaloneChange);
      if (permissionStatus) {
        permissionStatus.onchange = null;
      }
    };
  }, [syncPermission]);

  const dismissSoftPrompt = useCallback(() => {
    setSoftPromptDismissed(true);
    try {
      localStorage.setItem(PROMPT_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  /**
   * Must ONLY be called directly inside a user gesture (click/tap) handler,
   * following Apple HIG & Google Material Design two-step permission guidance.
   */
  const requestPermission = useCallback(async (): Promise<PushPermissionState> => {
    const detectedPlatform = detectDevicePlatform();
    setPlatformInfo(detectedPlatform);
    const current = resolvePushPermissionState({ platformInfo: detectedPlatform });
    if (current !== 'default') {
      setPermission(current);
      return current;
    }

    setIsPrompting(true);
    try {
      const result = await requestBrowserNotificationPermission();
      const next = resolvePushPermissionState({
        platformInfo: detectDevicePlatform(),
        notificationPermission: result,
      });
      setPermission(next);
      if (next !== 'default') {
        dismissSoftPrompt();
      }
      // Pre-warm Service Worker right after permission is granted on Android/iOS
      if (next === 'granted') {
        void resolveActiveServiceWorkerRegistration();
      }
      return next;
    } catch {
      syncPermission();
      return resolvePushPermissionState();
    } finally {
      setIsPrompting(false);
    }
  }, [dismissSoftPrompt, syncPermission]);

  const dispatchNativeNotification = useCallback(
    async (opts: {
      title: string;
      body: string;
      route?: AppRoute;
      targetId?: string;
      tag?: string;
      renotify?: boolean;
      category?: keyof Omit<NotificationPreferences, 'userId' | 'updatedAt'>;
    }): Promise<boolean> => {
      if (typeof window === 'undefined' || !('Notification' in window)) return false;
      if (Notification.permission !== 'granted') return false;

      if (opts.category && preferences && preferences[opts.category] === false) {
        return false;
      }

      const route = opts.route ?? 'home';
      const targetUrl = opts.targetId
        ? `/?route=${encodeURIComponent(route)}&targetId=${encodeURIComponent(opts.targetId)}`
        : `/?route=${encodeURIComponent(route)}`;

      const notifOptions: AndroidFriendlyNotificationOptions = {
        body: opts.body,
        icon: '/icons/android-chrome-192x192.png',
        badge: '/icons/favicon-96x96.png',
        tag: opts.tag ?? 'fluckero-update',
        renotify: Boolean(opts.renotify),
        vibrate: [120, 40, 120],
        data: {
          route,
          targetId: opts.targetId,
          url: targetUrl,
        },
      };

      try {
        // Android Chrome & iOS 16.4+ Standalone PWA require ServiceWorkerRegistration.showNotification().
        const reg = await resolveActiveServiceWorkerRegistration();
        if (reg && 'showNotification' in reg) {
          await reg.showNotification(opts.title, notifOptions);
          return true;
        }
      } catch {
        // Fall through to window.Notification if SW showNotification fails (e.g. non-active SW)
      }

      // Note: Android Chrome forbids `new Notification()` ("Illegal constructor"),
      // so we wrap safely in try/catch and only construct on compatible browsers.
      try {
        const nativeNotif = new Notification(opts.title, notifOptions);
        nativeNotif.onclick = () => {
          window.focus();
          window.dispatchEvent(
            new CustomEvent('fluckero:navigate', {
              detail: { route, targetId: opts.targetId },
            })
          );
          nativeNotif.close();
        };
        return true;
      } catch {
        return false;
      }
    },
    [preferences]
  );

  const notifyIncomingMessage = useCallback(
    async (params: {
      messageId: string;
      conversationId: string;
      senderProfileId: string;
      currentProfileId: string;
      senderPseudonym?: string;
      content: string;
      lang: Language;
      blockedMemberIds: string[];
      activeRoute: AppRoute;
      activeConversationId: string;
      isDocumentVisible?: boolean;
    }): Promise<boolean> => {
      const allowed = shouldNotifyIncomingMessage({
        messageId: params.messageId,
        conversationId: params.conversationId,
        senderProfileId: params.senderProfileId,
        currentProfileId: params.currentProfileId,
        blockedMemberIds: params.blockedMemberIds,
        messagesNotificationsEnabled: preferences?.messages !== false,
        activeRoute: params.activeRoute,
        activeConversationId: params.activeConversationId,
        isDocumentVisible:
          params.isDocumentVisible ??
          (typeof document !== 'undefined'
            ? document.visibilityState === 'visible'
            : true),
        seenMessageIds: seenMessageIdsRef.current,
      });

      if (!allowed) return false;

      if (params.messageId) {
        seenMessageIdsRef.current.add(params.messageId);
        if (seenMessageIdsRef.current.size > 200) {
          const oldest = seenMessageIdsRef.current.values().next().value;
          if (oldest) seenMessageIdsRef.current.delete(oldest);
        }
      }

      const payload = buildIncomingMessageNotificationPayload({
        conversationId: params.conversationId,
        senderPseudonym: params.senderPseudonym,
        content: params.content,
        lang: params.lang,
      });

      return dispatchNativeNotification({
        title: payload.title,
        body: payload.body,
        route: payload.route,
        targetId: payload.targetId,
        tag: payload.tag,
        renotify: payload.renotify,
        category: 'messages',
      });
    },
    [dispatchNativeNotification, preferences?.messages]
  );

  return {
    platformInfo,
    permission,
    isPrompting,
    softPromptDismissed,
    dismissSoftPrompt,
    requestPermission,
    dispatchNativeNotification,
    notifyIncomingMessage,
    syncPermission,
  };
}
