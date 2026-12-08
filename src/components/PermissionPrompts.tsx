import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { ModalSheet } from './UI';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { lang } = useApp();
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0 z-40 max-w-[92vw] sm:max-w-[380px] px-4 py-2.5 rounded-[14px] bg-on-surface text-surface shadow-lg border border-border flex items-center gap-2.5"
        >
          <span className="material-symbols-outlined text-[18px] text-warning shrink-0" aria-hidden="true">
            wifi_off
          </span>
          <span className="font-label text-[12px] font-medium leading-[16px]">
            {lang === 'fr'
              ? 'Connexion interrompue · Mode hors ligne actif'
              : 'Connection lost · Offline mode active'}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const NotificationPermissionSheet: React.FC = () => {
  const {
    lang,
    pushPlatformInfo,
    pushPermission,
    isPromptingPush,
    pushPromptOpen,
    setPushPromptOpen,
    dismissPushPrompt,
    requestPushPermission,
    sendTestPushNotification,
    showToast,
  } = useApp();

  const handleEnableClick = async () => {
    const result = await requestPushPermission();
    if (result === 'granted') {
      setPushPromptOpen(false);
      await sendTestPushNotification();
      showToast(
        lang === 'fr'
          ? 'Notifications activées sur cet appareil'
          : 'Notifications enabled on this device'
      );
    } else if (result === 'denied') {
      showToast(
        lang === 'fr'
          ? 'Autorisation refusée dans le navigateur'
          : 'Permission blocked in browser settings'
      );
    }
  };

  const handleLater = () => {
    dismissPushPrompt();
    setPushPromptOpen(false);
  };

  const title =
    pushPermission === 'ios-needs-install'
      ? lang === 'fr'
        ? "Installer l'app sur iPhone / iPad"
        : 'Add Fluckero to Home Screen'
      : pushPermission === 'denied'
        ? lang === 'fr'
          ? 'Notifications bloquées'
          : 'Notifications blocked'
        : lang === 'fr'
          ? 'Alertes de nouveaux messages'
          : 'New message alerts';

  return (
    <ModalSheet
      open={pushPromptOpen}
      onClose={() => setPushPromptOpen(false)}
      title={title}
    >
      <div className="flex flex-col gap-5">
        {/* Realistic Mobile/Desktop Notification Preview Card */}
        <div className="rounded-[16px] bg-surface-container-low border border-border p-3.5 flex items-start gap-3">
          <img
            src="/icons/favicon-96x96.png"
            alt=""
            aria-hidden="true"
            className="w-10 h-10 rounded-[10px] object-contain shrink-0 border border-border bg-surface"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                {lang === 'fr' ? 'Nouveau message de Camille78' : 'New message from Camille78'}
              </span>
              <span className="font-mono text-[10px] text-on-surface-variant shrink-0">
                {lang === 'fr' ? 'Maintenant' : 'Now'}
              </span>
            </div>
            <p className="font-body text-[13px] leading-[18px] text-on-surface-variant mt-0.5">
              {lang === 'fr'
                ? '« Merci pour votre retour sur la stratégie produit, on peut en discuter ? »'
                : '"Thanks for your thoughts on the product strategy, shall we discuss?"'}
            </p>
          </div>
        </div>

        {pushPermission === 'ios-needs-install' ? (
          <div className="flex flex-col gap-3">
            <p className="font-body text-[14px] leading-[21px] text-on-surface-variant">
              {lang === 'fr'
                ? "Sur iOS (iPhone / iPad), Apple autorise les notifications push uniquement une fois Fluckero ajouté à votre écran d'accueil."
                : 'On iOS (iPhone / iPad), Apple enables web push notifications only after adding Fluckero to your Home Screen.'}
            </p>
            <div className="flex flex-col gap-2.5 bg-surface border border-border rounded-[14px] p-4">
              {!pushPlatformInfo.isIOSSafari && (
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-[10px] bg-warning-tint text-on-warning-tint inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      explore
                    </span>
                  </span>
                  <p className="font-body text-[13px] text-on-surface">
                    {lang === 'fr'
                      ? '0. Ouvrez d’abord cette page dans Safari (requis par iOS pour l’installation PWA).'
                      : '0. Open this page in Safari first (required on iOS for PWA installation).'}
                  </p>
                </div>
              )}
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-[10px] bg-primary-tint text-primary inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    ios_share
                  </span>
                </span>
                <p className="font-body text-[13px] text-on-surface">
                  {lang === 'fr'
                    ? '1. Touchez le bouton Partager dans la barre Safari.'
                    : '1. Tap the Share icon in the Safari toolbar.'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-[10px] bg-primary-tint text-primary inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add_box
                  </span>
                </span>
                <p className="font-body text-[13px] text-on-surface">
                  {lang === 'fr'
                    ? '2. Choisissez « Sur l’écran d’accueil », ouvrez Fluckero puis autorisez les alertes.'
                    : '2. Choose “Add to Home Screen”, open Fluckero from your Home Screen, then allow alerts.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPushPromptOpen(false)}
              className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark transition-colors"
            >
              {lang === 'fr' ? 'J’ai compris' : 'Got it'}
            </button>
          </div>
        ) : pushPermission === 'denied' ? (
          <div className="flex flex-col gap-3">
            <p className="font-body text-[14px] leading-[21px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Les notifications sont actuellement bloquées par votre navigateur. Pour les réactiver :'
                : 'Notifications are currently blocked by your browser. To re-enable them:'}
            </p>
            <ul className="flex flex-col gap-2 bg-surface border border-border rounded-[14px] p-4 font-body text-[13px] text-on-surface">
              {pushPlatformInfo.isAndroid && (
                <li>
                  {lang === 'fr'
                    ? '• Android (Chrome / Samsung) : menu ⋮ ou cadenas → Paramètres du site → Notifications → Autoriser.'
                    : '• Android (Chrome / Samsung): menu ⋮ or lock icon → Site settings → Notifications → Allow.'}
                </li>
              )}
              {pushPlatformInfo.isIOS && (
                <li>
                  {lang === 'fr'
                    ? '• iOS (iPhone / iPad) : Réglages iPhone → Notifications → Fluckero → Autoriser les notifications.'
                    : '• iOS (iPhone / iPad): iPhone Settings → Notifications → Fluckero → Allow Notifications.'}
                </li>
              )}
              {!pushPlatformInfo.isAndroid && (
                <li>
                  {lang === 'fr'
                    ? '• Android : Paramètres du site → Notifications → Autoriser pour Fluckero.'
                    : '• Android: Site settings → Notifications → Allow for Fluckero.'}
                </li>
              )}
              {!pushPlatformInfo.isIOS && (
                <li>
                  {lang === 'fr'
                    ? '• iOS : Réglages iPhone → Notifications → Fluckero.'
                    : '• iOS: iPhone Settings → Notifications → Fluckero.'}
                </li>
              )}
              <li>
                {lang === 'fr'
                  ? '• Ordinateur : icône cadenas/réglages dans la barre d’adresse → Notifications → Autoriser.'
                  : '• Desktop: lock/settings icon in the address bar → Notifications → Allow.'}
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setPushPromptOpen(false)}
              className="w-full min-h-[44px] rounded-[12px] border border-border font-label text-[14px] font-semibold text-on-surface hover:bg-surface-container-low"
            >
              {lang === 'fr' ? 'Fermer' : 'Close'}
            </button>
          </div>
        ) : pushPermission === 'unsupported' ? (
          <div className="flex flex-col gap-3">
            <p className="font-body text-[14px] leading-[21px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Ce navigateur ne prend pas en charge les notifications push web. Vous retrouverez toujours toutes vos alertes dans la cloche Fluckero.'
                : 'This browser does not support Web Push notifications. All alerts remain visible inside your Fluckero inbox.'}
            </p>
            <button
              type="button"
              onClick={() => setPushPromptOpen(false)}
              className="w-full min-h-[44px] rounded-[12px] border border-border font-label text-[14px] font-semibold text-on-surface hover:bg-surface-container-low"
            >
              {lang === 'fr' ? 'Fermer' : 'Close'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="font-body text-[14px] leading-[21px] text-on-surface-variant">
              {pushPlatformInfo.isAndroid
                ? lang === 'fr'
                  ? 'Recevez une alerte locale Android dès qu’un nouveau message arrive, même lorsque la conversation est en arrière-plan :'
                  : 'Receive an Android local alert whenever a new private message arrives, even in the background:'
                : pushPlatformInfo.isIOS
                  ? lang === 'fr'
                    ? 'Votre app iOS installée peut afficher des alertes natives à la réception d’un nouveau message :'
                    : 'Your installed iOS app can deliver native alerts whenever a new private message arrives:'
                  : lang === 'fr'
                    ? 'Recevez uniquement les alertes utiles, configurables à tout moment dans vos réglages :'
                    : 'Receive only essential alerts, customizable anytime in your settings:'}
            </p>

            <ul className="flex flex-col gap-2.5">
              {[
                {
                  icon: 'chat_bubble_outline',
                  text:
                    lang === 'fr'
                      ? 'Nouveaux messages privés et demandes de discussion en temps réel'
                      : 'New private messages and discussion requests in real time',
                },
                {
                  icon: 'edit_note',
                  text:
                    lang === 'fr'
                      ? 'La question du jour dès sa publication'
                      : 'Today’s daily question as soon as it goes live',
                },
                {
                  icon: 'verified_user',
                  text:
                    lang === 'fr'
                      ? 'Demandes de Reveal mutuel et validations de preuves'
                      : 'Mutual Reveal requests and skill proof updates',
                },
              ].map((item) => (
                <li key={item.icon} className="flex items-start gap-2.5">
                  <span
                    className="material-symbols-outlined text-[18px] text-primary mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-body text-[13px] leading-[19px] text-on-surface">
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={handleLater}
                className="sm:flex-1 min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[14px] font-semibold text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
              >
                {lang === 'fr' ? 'Plus tard' : 'Not now'}
              </button>
              <button
                type="button"
                disabled={isPromptingPush}
                onClick={() => void handleEnableClick()}
                className="sm:flex-1 min-h-[44px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  notifications_active
                </span>
                <span>
                  {isPromptingPush
                    ? lang === 'fr'
                      ? 'Autorisation...'
                      : 'Requesting...'
                    : lang === 'fr'
                      ? 'Autoriser les alertes'
                      : 'Allow alerts'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalSheet>
  );
};

export const MessagePushBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    lang,
    pushPlatformInfo,
    pushPermission,
    isPromptingPush,
    softPushDismissed,
    dismissPushPrompt,
    setPushPromptOpen,
    requestPushPermission,
    sendTestPushNotification,
    showToast,
  } = useApp();

  if (
    pushPermission === 'granted' ||
    pushPermission === 'unsupported' ||
    (softPushDismissed && pushPermission !== 'ios-needs-install')
  ) {
    return null;
  }

  if (compact && softPushDismissed) {
    return null;
  }

  const handlePrimaryAction = async () => {
    if (pushPermission === 'default') {
      const result = await requestPushPermission();
      if (result === 'granted') {
        await sendTestPushNotification();
      } else if (result === 'denied') {
        setPushPromptOpen(true);
        showToast(
          lang === 'fr'
            ? 'Autorisation refusée dans le navigateur'
            : 'Permission blocked in browser settings'
        );
      }
      return;
    }
    setPushPromptOpen(true);
  };

  const titleText =
    pushPermission === 'ios-needs-install'
      ? lang === 'fr'
        ? 'Alertes messages sur iOS (Écran d’accueil)'
        : 'iOS message alerts (Home Screen)'
      : pushPermission === 'denied'
        ? lang === 'fr'
          ? 'Alertes messages désactivées'
          : 'Message alerts blocked'
        : pushPlatformInfo.isAndroid
          ? lang === 'fr'
            ? 'Alertes mobiles pour vos messages'
            : 'Mobile alerts for new messages'
          : lang === 'fr'
            ? 'Être alerté dès qu’un message arrive'
            : 'Get alerted on new messages';

  const bodyText =
    pushPermission === 'ios-needs-install'
      ? lang === 'fr'
        ? 'Ajoutez Fluckero à votre écran d’accueil via Partager pour recevoir vos messages sur iPhone / iPad.'
        : 'Add Fluckero to your Home Screen from Safari Share to receive new message alerts on iOS.'
      : pushPermission === 'denied'
        ? lang === 'fr'
          ? 'Réactivez les notifications dans les réglages de votre navigateur pour être prévenu des réponses.'
          : 'Re-enable notifications in browser settings to receive new message alerts.'
        : pushPlatformInfo.isAndroid
          ? lang === 'fr'
            ? 'Activez les notifications locales Android pour ne manquer aucune réponse sous pseudonyme.'
            : 'Enable Android local notifications so you never miss an anonymous reply.'
          : lang === 'fr'
            ? 'Recevez une notification locale instantanée à chaque nouveau message privé.'
            : 'Receive an instant local browser notification for every new private message.';

  const ctaLabel =
    pushPermission === 'ios-needs-install'
      ? lang === 'fr'
        ? 'Guide iOS'
        : 'iOS guide'
      : pushPermission === 'denied'
        ? lang === 'fr'
          ? 'Réactiver'
          : 'How to'
        : isPromptingPush
          ? lang === 'fr'
            ? 'En cours...'
            : 'Enabling...'
          : lang === 'fr'
            ? 'Activer'
            : 'Enable';

  if (compact) {
    return (
      <div
        role="region"
        aria-label={titleText}
        className="mx-1 sm:mx-2 lg:mx-5 mt-3 rounded-[12px] bg-primary-tint/55 border border-primary/20 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
            notifications_active
          </span>
          <p className="font-body text-[12px] leading-[17px] text-on-surface truncate">
            {titleText}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isPromptingPush}
            onClick={() => void handlePrimaryAction()}
            className="min-h-[32px] px-3 rounded-[8px] bg-primary text-on-primary font-label text-[11.5px] font-semibold hover:bg-primary-dark transition-colors disabled:opacity-60"
          >
            {ctaLabel}
          </button>
          <button
            type="button"
            onClick={dismissPushPrompt}
            aria-label={lang === 'fr' ? 'Masquer cette invitation' : 'Dismiss prompt'}
            className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface/80"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={titleText}
      className="bg-surface border border-primary/20 rounded-[16px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        <span className="w-10 h-10 rounded-[12px] bg-primary-tint text-primary inline-flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {pushPermission === 'ios-needs-install'
              ? 'add_to_home_screen'
              : pushPermission === 'denied'
                ? 'notifications_off'
                : 'notifications_active'}
          </span>
        </span>
        <div className="min-w-0 flex flex-col gap-0.5">
          <h2 className="font-title text-[14px] font-semibold text-on-surface">
            {titleText}
          </h2>
          <p className="font-body text-[12.5px] leading-[18px] text-on-surface-variant">
            {bodyText}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={dismissPushPrompt}
          className="min-h-[38px] px-3 rounded-[10px] border border-border font-label text-[12px] font-semibold text-on-surface-variant hover:bg-surface-container-low"
        >
          {lang === 'fr' ? 'Plus tard' : 'Later'}
        </button>
        <button
          type="button"
          disabled={isPromptingPush}
          onClick={() => void handlePrimaryAction()}
          className="min-h-[38px] px-4 rounded-[10px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-primary-dark transition-colors disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            notifications_active
          </span>
          <span>{ctaLabel}</span>
        </button>
      </div>
    </section>
  );
};

export const DeviceCapabilitiesCard: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const {
    lang,
    pushPlatformInfo,
    pushPermission,
    setPushPromptOpen,
    sendTestPushNotification,
    showToast,
  } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const handleTestNotification = async () => {
    const sent = await sendTestPushNotification();
    if (!sent) {
      showToast(
        lang === 'fr'
          ? 'Impossible d’afficher la notification sur cet appareil'
          : 'Unable to display notification on this device'
      );
    }
  };

  const handleInstallApp = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        showToast(
          lang === 'fr'
            ? 'Fluckero installé sur votre appareil'
            : 'Fluckero installed on your device'
        );
      }
      return;
    }
    if (isIOS) {
      setIosGuideOpen((v) => !v);
    }
  };

  const platformBadge = pushPlatformInfo.isIOS
    ? pushPlatformInfo.isStandalone
      ? 'iOS PWA'
      : 'iOS Safari'
    : pushPlatformInfo.isAndroid
      ? 'Android'
      : lang === 'fr'
        ? 'Navigateur'
        : 'Browser';

  return (
    <div
      className={`rounded-[14px] border border-border bg-surface-container-low/75 ${
        compact ? 'p-3.5' : 'p-4'
      } flex flex-col gap-3`}
    >
      {/* Push Notification Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-9 h-9 rounded-[10px] inline-flex items-center justify-center shrink-0 ${
              pushPermission === 'granted'
                ? 'bg-success-tint text-on-success-tint'
                : pushPermission === 'denied'
                  ? 'bg-warning-tint text-on-warning-tint'
                  : 'bg-primary-tint text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {pushPermission === 'granted'
                ? 'notifications_active'
                : pushPermission === 'denied'
                  ? 'notifications_off'
                  : 'notifications'}
            </span>
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                {lang === 'fr' ? 'Notifications push' : 'Push notifications'}
              </p>
              <span className="font-mono text-[10px] text-on-surface-variant shrink-0">
                · {platformBadge}
              </span>
            </div>
            <p className="font-body text-[12px] text-on-surface-variant truncate">
              {pushPermission === 'granted'
                ? lang === 'fr'
                  ? 'Actives pour les nouveaux messages'
                  : 'Active for new incoming messages'
                : pushPermission === 'ios-needs-install'
                  ? lang === 'fr'
                    ? 'Installation iOS requise'
                    : 'iOS Home Screen install required'
                  : pushPermission === 'denied'
                    ? lang === 'fr'
                      ? 'Bloquées dans le navigateur'
                      : 'Blocked in browser settings'
                    : pushPermission === 'unsupported'
                      ? lang === 'fr'
                        ? 'Non supportées sur ce navigateur'
                        : 'Unsupported on this browser'
                      : lang === 'fr'
                        ? 'En attente de votre accord'
                        : 'Not enabled yet'}
            </p>
          </div>
        </div>

        {pushPermission === 'granted' ? (
          <button
            type="button"
            onClick={() => void handleTestNotification()}
            className="min-h-[34px] px-3 rounded-[10px] bg-surface border border-border font-label text-[12px] font-semibold text-primary hover:bg-surface-container-low shrink-0"
          >
            {lang === 'fr' ? 'Tester' : 'Test'}
          </button>
        ) : pushPermission !== 'unsupported' ? (
          <button
            type="button"
            onClick={() => setPushPromptOpen(true)}
            className="min-h-[34px] px-3 rounded-[10px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-primary-dark shrink-0"
          >
            {pushPermission === 'denied'
              ? lang === 'fr'
                ? 'Débloquer'
                : 'Guide'
              : lang === 'fr'
                ? 'Activer'
                : 'Enable'}
          </button>
        ) : null}
      </div>

      {/* PWA Install Row (hidden when already standalone) */}
      {!isInstalled && (isInstallable || isIOS) && (
        <div className="pt-2.5 border-t border-border flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-[10px] bg-surface border border-border text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  install_mobile
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                  {lang === 'fr' ? "Installer l'application" : 'Install Fluckero app'}
                </p>
                <p className="font-body text-[12px] text-on-surface-variant truncate">
                  {isIOS
                    ? lang === 'fr'
                      ? 'Accès plein écran iOS & alertes natives'
                      : 'Full-screen iOS access & native alerts'
                    : lang === 'fr'
                      ? 'Lancement rapide et accès hors ligne'
                      : 'Fast launch & offline access'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleInstallApp()}
              className="min-h-[34px] px-3 rounded-[10px] bg-surface border border-border font-label text-[12px] font-semibold text-on-surface hover:bg-surface-container-low shrink-0"
            >
              {isIOS
                ? iosGuideOpen
                  ? lang === 'fr'
                    ? 'Masquer'
                    : 'Hide'
                  : lang === 'fr'
                    ? 'Comment faire'
                    : 'How to'
                : lang === 'fr'
                  ? 'Installer'
                  : 'Install'}
            </button>
          </div>

          {isIOS && iosGuideOpen && (
            <p className="font-body text-[12px] leading-[18px] text-on-surface-variant bg-surface rounded-[10px] p-3 border border-border">
              {lang === 'fr'
                ? 'Dans Safari, touchez l’icône Partager puis « Sur l’écran d’accueil » pour profiter du dock plein écran et des notifications iOS.'
                : 'In Safari, tap the Share icon then “Add to Home Screen” to unlock full-screen mode and iOS notifications.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
