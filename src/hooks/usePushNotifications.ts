import { useCallback, useEffect, useState } from 'react';
import { AppRoute, NotificationPreferences } from '../types';
import { isAppleTouchDevice, isRunningStandalone } from './usePWAInstall';

export type PushPermissionState =
  | 'default'
  | 'granted'
  | 'denied'
  | 'ios-needs-install'
  | 'unsupported';

const PROMPT_DISMISSED_KEY = 'fluckero_push_prompt_dismissed_v1';

function detectPermissionState(): PushPermissionState {
  if (typeof window === 'undefined') return 'unsupported';
  const ios = isAppleTouchDevice();
  const standalone = isRunningStandalone();

  // Per Apple iOS 16.4+ Safari Web Push spec, Notification API is only available
  // once the web app is installed to the Home Screen (standalone display mode).
  if (ios && !standalone && !('Notification' in window)) {
    return 'ios-needs-install';
  }

  if (!('Notification' in window)) {
    return 'unsupported';
  }

  return Notification.permission as PushPermissionState;
}

export function usePushNotifications(preferences?: NotificationPreferences) {
  const [permission, setPermission] = useState<PushPermissionState>(() =>
    detectPermissionState()
  );
  const [isPrompting, setIsPrompting] = useState(false);
  const [softPromptDismissed, setSoftPromptDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PROMPT_DISMISSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const syncPermission = useCallback(() => {
    setPermission(detectPermissionState());
  }, []);

  useEffect(() => {
    syncPermission();
    const handleFocus = () => syncPermission();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncPermission();
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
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
    const current = detectPermissionState();
    if (current !== 'default') {
      setPermission(current);
      return current;
    }

    setIsPrompting(true);
    try {
      const result = await Notification.requestPermission();
      const next = result as PushPermissionState;
      setPermission(next);
      if (next !== 'default') {
        dismissSoftPrompt();
      }
      return next;
    } catch {
      syncPermission();
      return detectPermissionState();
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
      category?: keyof Omit<NotificationPreferences, 'userId' | 'updatedAt'>;
    }): Promise<boolean> => {
      if (typeof window === 'undefined' || !('Notification' in window)) return false;
      if (Notification.permission !== 'granted') return false;

      if (opts.category && preferences && preferences[opts.category] === false) {
        return false;
      }

      const notifOptions: NotificationOptions = {
        body: opts.body,
        icon: '/icons/android-chrome-192x192.png',
        badge: '/icons/favicon-96x96.png',
        tag: opts.tag ?? 'fluckero-update',
        data: {
          route: opts.route ?? 'home',
          targetId: opts.targetId,
        },
      };

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && 'showNotification' in reg) {
            await reg.showNotification(opts.title, notifOptions);
            return true;
          }
        }
        new Notification(opts.title, notifOptions);
        return true;
      } catch {
        return false;
      }
    },
    [preferences]
  );

  return {
    permission,
    isPrompting,
    softPromptDismissed,
    dismissSoftPrompt,
    requestPermission,
    dispatchNativeNotification,
    syncPermission,
  };
}
