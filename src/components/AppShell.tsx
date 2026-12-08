import React, { useRef, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { AppRoute } from '../types';
import {
  DeviceCapabilitiesCard,
  NotificationPermissionSheet,
  OfflineBanner,
} from './PermissionPrompts';
import { Avatar, EmptyStateCard, FluckeroLogo, ModalSheet } from './UI';

export type AppShellTab =
  | 'home'
  | 'archive'
  | 'cercle'
  | 'messagerie'
  | 'mon-compte'
  | 'admin';

const MOBILE_DOCK_ORDER: Array<'home' | 'archive' | 'cercle' | 'messagerie' | 'mon-compte'> = [
  'home',
  'archive',
  'cercle',
  'messagerie',
  'mon-compte',
];

export const AppShell: React.FC<{
  activeTab: AppShellTab;
  children: React.ReactNode;
  aside?: React.ReactNode;
  pageTitle?: string;
  pageSubtitle?: string;
  hideMobileHeader?: boolean;
  hideMobileDock?: boolean;
  contentWidth?: 'standard' | 'wide';
}> = ({
  activeTab,
  children,
  aside,
  pageTitle,
  pageSubtitle,
  hideMobileHeader = false,
  hideMobileDock = false,
  contentWidth = 'standard',
}) => {
  const {
    lang,
    setLang,
    theme,
    setTheme,
    toggleTheme,
    t,
    user,
    navigate,
    notifications,
    unreadNotificationsCount,
    unreadMessagesCount,
    pendingDiscussionRequestsCount,
    pendingRevealRequestsCount,
    markAllNotificationsRead,
    markNotificationRead,
    publicDataLoading,
    refreshAppData,
  } = useApp();

  const shouldReduceMotion = useReducedMotion();
  const [notifOpen, setNotifOpen] = useState(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const isModeratorOrAdmin =
    user.roles.includes('admin') || user.roles.includes('moderator');

  const messagesBadgeCount = unreadMessagesCount + pendingDiscussionRequestsCount;
  const accountBadgeCount = pendingRevealRequestsCount;

  const mobileDockItems: Array<{
    id: 'home' | 'archive' | 'cercle' | 'messagerie' | 'mon-compte';
    label: string;
    icon: string;
    badge?: number;
  }> = [
    {
      id: 'home',
      label: lang === 'fr' ? 'Accueil' : 'Home',
      icon: 'home',
    },
    {
      id: 'archive',
      label: t('archive'),
      icon: 'inventory_2',
    },
    {
      id: 'cercle',
      label: t('cercle'),
      icon: 'group',
    },
    {
      id: 'messagerie',
      label: t('messages'),
      icon: 'chat_bubble_outline',
      badge: messagesBadgeCount,
    },
    {
      id: 'mon-compte',
      label: lang === 'fr' ? 'Compte' : 'Account',
      icon: 'person',
      badge: accountBadgeCount,
    },
  ];

  const desktopSidebarItems: Array<{
    id: AppShellTab;
    label: string;
    icon: string;
    badge?: number;
  }> = [
    {
      id: 'home',
      label: lang === 'fr' ? 'Accueil' : 'Home',
      icon: 'home',
    },
    {
      id: 'archive',
      label: t('archive'),
      icon: 'inventory_2',
    },
    {
      id: 'cercle',
      label: t('cercle'),
      icon: 'group',
    },
    {
      id: 'messagerie',
      label: lang === 'fr' ? 'Messagerie' : 'Messages',
      icon: 'chat_bubble_outline',
      badge: messagesBadgeCount,
    },
    {
      id: 'mon-compte',
      label: t('account'),
      icon: 'person',
      badge: accountBadgeCount,
    },
    ...(isModeratorOrAdmin
      ? [
          {
            id: 'admin' as const,
            label: lang === 'fr' ? 'Modération' : 'Moderation',
            icon: 'admin_panel_settings',
          },
        ]
      : []),
  ];

  const resolvedDesktopTitle =
    pageTitle ??
    desktopSidebarItems.find((item) => item.id === activeTab)?.label ??
    t('brand');

  const resolvedDesktopSubtitle =
    pageSubtitle ??
    (activeTab === 'home'
      ? lang === 'fr'
        ? 'Une question par jour · Réponses choisies'
        : 'One daily question · Curated replies'
      : activeTab === 'cercle'
        ? lang === 'fr'
          ? 'Découvrez les membres par leurs idées et compétences vérifiées'
          : 'Discover members by ideas and verified skills'
        : activeTab === 'archive'
          ? lang === 'fr'
            ? 'Votre mémoire éditoriale et discussions suivies'
            : 'Your editorial memory and followed discussions'
          : activeTab === 'messagerie'
            ? lang === 'fr'
              ? 'Échanges protégés sous pseudonyme'
              : 'Protected pseudonymous exchanges'
            : activeTab === 'mon-compte'
              ? lang === 'fr'
                ? 'Profil anonyme, justificatifs et confidentialité'
                : 'Anonymous profile, proofs and privacy'
              : lang === 'fr'
                ? 'Pilotage éditorial et sécurité'
                : 'Editorial & safety console');

  const handleOpenNotification = (id: string, route?: AppRoute, targetId?: string) => {
    markNotificationRead(id);
    setNotifOpen(false);
    if (route === 'conversation' && targetId) {
      navigate('conversation', { conversationId: targetId });
    } else if (route === 'demande-discussion' && targetId) {
      navigate('demande-discussion', { requestId: targetId });
    } else if (route) {
      navigate(route);
    }
  };

  const handleDockTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleDockTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (!swipeStartRef.current) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - swipeStartRef.current.x;
    const dy = touch.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) < 44 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;

    const currentIdx = MOBILE_DOCK_ORDER.indexOf(
      activeTab === 'admin' ? 'mon-compte' : activeTab
    );
    if (currentIdx === -1) return;

    const nextIdx = dx < 0 ? currentIdx + 1 : currentIdx - 1;
    if (nextIdx >= 0 && nextIdx < MOBILE_DOCK_ORDER.length) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(6);
      }
      navigate(MOBILE_DOCK_ORDER[nextIdx]);
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col lg:flex-row">
      {/* Desktop Web Left Persistent Sidebar */}
      <aside
        aria-label={lang === 'fr' ? 'Barre latérale Fluckero' : 'Fluckero sidebar'}
        className="hidden lg:flex lg:flex-col w-[268px] shrink-0 sticky top-0 h-screen border-r border-border bg-surface/90 backdrop-blur-xl px-4 py-5 justify-between z-30"
      >
        <div className="flex flex-col gap-6 min-h-0">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-3 px-2 py-1 text-left rounded-[12px] hover:bg-surface-container-low/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <FluckeroLogo size="md" />
            <div className="min-w-0">
              <span className="font-headline text-[19px] leading-[22px] font-semibold text-on-surface tracking-tight block">
                {t('brand')}
              </span>
              <span className="font-label text-[11px] text-on-surface-variant block truncate">
                {lang === 'fr' ? 'Cercle pro anonyme' : 'Anonymous pro circle'}
              </span>
            </div>
          </button>

          {/* Primary Sidebar Navigation */}
          <nav
            aria-label={lang === 'fr' ? 'Navigation bureau' : 'Desktop navigation'}
            className="flex flex-col gap-1"
          >
            <LayoutGroup id="desktop-sidebar-nav">
              {desktopSidebarItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group relative w-full min-h-[42px] px-3.5 rounded-[12px] flex items-center justify-between gap-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isActive
                        ? 'text-primary'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low/75'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="desktop-sidebar-active-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }
                        }
                        className="absolute inset-0 rounded-[12px] bg-primary-tint border border-primary/15"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[20px] transition-transform duration-150 group-hover:translate-x-0.5 ${
                          isActive ? 'material-symbols-filled text-primary' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="font-label text-[13.5px] font-semibold truncate whitespace-nowrap">
                        {item.label}
                      </span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`relative z-10 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full font-mono text-[11px] font-semibold tabular-nums shrink-0 ${
                          isActive
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container text-on-surface'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </LayoutGroup>
          </nav>
        </div>

        {/* Bottom Workspace Utilities & Account Card */}
        <div className="flex flex-col gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full min-h-[42px] px-3.5 rounded-[12px] bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-primary-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              edit_note
            </span>
            <span className="whitespace-nowrap">{t('dailyQuestionLabel')}</span>
          </button>

          {/* Compact Appearance & Language Switchers */}
          <div className="flex flex-col gap-2">
            <div
              role="group"
              aria-label={t('appearanceLabel')}
              className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-surface-container-low border border-border"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`min-h-[30px] rounded-[7px] font-label text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  theme === 'light'
                    ? 'bg-surface text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  light_mode
                </span>
                <span>{t('themeLight')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`min-h-[30px] rounded-[7px] font-label text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  theme === 'dark'
                    ? 'bg-surface text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  dark_mode
                </span>
                <span>{t('themeDark')}</span>
              </button>
            </div>

            <div
              role="group"
              aria-label={lang === 'fr' ? 'Choix de la langue' : 'Language selector'}
              className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-surface-container-low border border-border"
            >
              <button
                type="button"
                onClick={() => setLang('fr')}
                className={`min-h-[30px] rounded-[7px] font-label text-[12px] font-semibold transition-colors ${
                  lang === 'fr'
                    ? 'bg-surface text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Français
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[30px] rounded-[7px] font-label text-[12px] font-semibold transition-colors ${
                  lang === 'en'
                    ? 'bg-surface text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Account Summary Card */}
          <button
            type="button"
            onClick={() => navigate('mon-compte')}
            className="w-full p-2.5 rounded-[14px] bg-surface-container-low/70 hover:bg-surface-container-low border border-border flex items-center gap-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Avatar
              src={user.avatarUrl}
              initials={user.initials}
              alt={user.pseudonym}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="font-title text-[13px] font-semibold text-on-surface truncate">
                {user.pseudonym}
              </p>
              <p className="font-label text-[11px] text-on-surface-variant truncate">
                {user.domain || (lang === 'fr' ? 'Profil actif' : 'Active profile')}
              </p>
            </div>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              chevron_right
            </span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Contextual Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-20 h-16 px-8 items-center justify-between gap-4 bg-background/85 backdrop-blur-xl border-b border-border">
          <div className="min-w-0 flex items-baseline gap-3">
            <h2 className="font-headline text-[19px] leading-[24px] font-semibold text-on-surface truncate">
              {resolvedDesktopTitle}
            </h2>
            <span className="font-label text-[12px] text-on-surface-variant truncate hidden xl:inline">
              {resolvedDesktopSubtitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAppData()}
              disabled={publicDataLoading}
              aria-label={lang === 'fr' ? 'Actualiser les données' : 'Refresh data'}
              className="w-10 h-10 rounded-full bg-surface text-on-surface-variant hover:text-on-surface border border-border inline-flex items-center justify-center transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  publicDataLoading ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                sync
              </span>
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={t('notifications')}
              className="relative inline-flex items-center gap-2 h-10 px-3.5 rounded-full bg-surface text-on-surface border border-border font-label text-[12.5px] font-semibold transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                notifications
              </span>
              <span>{t('notifications')}</span>
              {unreadNotificationsCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-warning-tint text-on-warning-tint font-mono text-[11px] tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('messagerie')}
              aria-label={`${t('messages')}, ${messagesBadgeCount}`}
              className={`relative inline-flex items-center gap-2 h-10 px-3.5 rounded-full border font-label text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0 ${
                activeTab === 'messagerie'
                  ? 'bg-primary-tint text-primary border-primary/20'
                  : 'bg-surface text-on-surface border-border hover:bg-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                chat_bubble_outline
              </span>
              <span>{t('messages')}</span>
              {messagesBadgeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-on-primary font-mono text-[11px] tabular-nums">
                  {messagesBadgeCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('mon-compte')}
              aria-label={user.pseudonym}
              className="rounded-full shrink-0 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Avatar
                src={user.avatarUrl}
                initials={user.initials}
                alt={user.pseudonym}
                size="md"
              />
            </button>
          </div>
        </header>

        {/* Mobile Compact Glass Header */}
        {!hideMobileHeader && (
          <header className="lg:hidden sticky top-0 z-30 bg-background/85 backdrop-blur-xl backdrop-saturate-150 border-b border-border/80">
            <div className="w-full max-w-[680px] mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
              >
                <FluckeroLogo />
                <span className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface tracking-tight whitespace-nowrap">
                  {t('brand')}
                </span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    theme === 'dark'
                      ? lang === 'fr'
                        ? 'Activer le mode clair'
                        : 'Switch to light mode'
                      : lang === 'fr'
                        ? 'Activer le mode sombre'
                        : 'Switch to dark mode'
                  }
                  aria-pressed={theme === 'dark'}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface/90 text-on-surface border border-border transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    {theme === 'dark' ? 'light_mode' : 'dark_mode'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  aria-label={t('notifications')}
                  className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface/90 text-on-surface border border-border transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    notifications
                  </span>
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-warning text-on-warning font-mono text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-background">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('messagerie')}
                  aria-label={`${t('messages')}, ${messagesBadgeCount}`}
                  className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface/90 text-on-surface border border-border transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    chat_bubble_outline
                  </span>
                  {messagesBadgeCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-primary text-on-primary font-mono text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-background">
                      {messagesBadgeCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('mon-compte')}
                  aria-label={user.pseudonym}
                  className="rounded-full shrink-0 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Avatar
                    src={user.avatarUrl}
                    initials={user.initials}
                    alt={user.pseudonym}
                    size="md"
                  />
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Main Content Canvas */}
        <div
          className={`flex-1 w-full max-w-[680px] lg:max-w-[1220px] mx-auto px-4 sm:px-5 lg:px-8 pt-5 lg:pt-7 ${
            hideMobileDock ? 'pb-6 lg:pb-12' : 'pb-28 lg:pb-12'
          }`}
        >
          {aside ? (
            <div className="lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
              <main className="lg:col-span-8">
                <motion.div
                  key={activeTab}
                  initial={shouldReduceMotion ? false : { opacity: 0.72, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col gap-7"
                >
                  {children}
                </motion.div>
              </main>
              <aside className="hidden lg:flex lg:col-span-4 flex-col gap-5 sticky top-24">
                {aside}
              </aside>
            </div>
          ) : (
            <main
              className={
                contentWidth === 'wide'
                  ? 'w-full max-w-[1000px] mx-auto'
                  : 'w-full max-w-[820px] mx-auto'
              }
            >
              <motion.div
                key={activeTab}
                initial={shouldReduceMotion ? false : { opacity: 0.72, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-7"
              >
                {children}
              </motion.div>
            </main>
          )}
        </div>
      </div>

      {/* Mobile Floating iOS Liquid Glass Bottom Dock */}
      {!hideMobileDock && (
        <div className="lg:hidden pointer-events-none fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-0 z-40 px-3 flex justify-center">
          <nav
            aria-label={lang === 'fr' ? 'Navigation principale mobile' : 'Mobile primary navigation'}
            onTouchStart={handleDockTouchStart}
            onTouchEnd={handleDockTouchEnd}
            className="pointer-events-auto relative w-full max-w-[430px] rounded-[28px] p-1.5 bg-white/75 dark:bg-[#141B18]/85 backdrop-blur-2xl backdrop-saturate-[180%] border border-white/80 dark:border-white/12 ring-1 ring-primary/[0.09] dark:ring-white/[0.06] shadow-[0_16px_40px_-10px_rgba(19,61,42,0.24),0_4px_12px_rgba(0,0,0,0.06),inset_0_1px_1px_rgba(255,255,255,0.92)] dark:shadow-[0_18px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.12)]"
          >
            {/* Subtle Apple-style top specular sheen */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-white/25 to-transparent opacity-95"
            />

            <LayoutGroup id="mobile-liquid-glass-dock">
              <ul className="grid grid-cols-5 items-center gap-0.5 relative z-10">
                {mobileDockItems.map((item) => {
                  const isActive = activeTab === item.id;
                  const badgeCount = item.badge ?? 0;

                  return (
                    <li key={item.id} className="min-w-0">
                      <motion.button
                        type="button"
                        onClick={() => {
                          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                            navigator.vibrate(5);
                          }
                          navigate(item.id);
                        }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.88 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                        aria-current={isActive ? 'page' : undefined}
                        className="relative w-full min-h-[50px] px-1 rounded-[22px] flex flex-col items-center justify-center gap-0.5 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {isActive && (
                          <motion.span
                            layoutId="mobile-dock-active-pill"
                            transition={
                              shouldReduceMotion
                                ? { duration: 0.01 }
                                : { type: 'spring', stiffness: 440, damping: 30, mass: 0.78 }
                            }
                            className="absolute inset-0 rounded-[22px] bg-primary/[0.12] dark:bg-primary/[0.18] border border-primary/15 dark:border-primary/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_8px_rgba(19,61,42,0.08)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_rgba(0,0,0,0.25)]"
                            aria-hidden="true"
                          />
                        )}

                        <motion.span
                          animate={
                            shouldReduceMotion
                              ? undefined
                              : {
                                  y: isActive ? -1 : 0,
                                  scale: isActive ? 1.08 : 1,
                                }
                          }
                          transition={{ type: 'spring', stiffness: 440, damping: 26 }}
                          className={`relative z-10 material-symbols-outlined text-[21px] ${
                            isActive
                              ? 'material-symbols-filled text-primary'
                              : 'text-on-surface-variant'
                          }`}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </motion.span>

                        <span
                          className={`relative z-10 font-label text-[10px] leading-[12px] tracking-[0.1px] whitespace-nowrap truncate max-w-full ${
                            isActive
                              ? 'font-bold text-primary'
                              : 'font-medium text-on-surface-variant'
                          }`}
                        >
                          {item.label}
                        </span>

                        {badgeCount > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-2.5 z-20 min-w-[16px] h-4 px-1 rounded-full bg-primary text-on-primary font-mono text-[9.5px] font-bold leading-none flex items-center justify-center tabular-nums shadow-sm"
                          >
                            {badgeCount > 9 ? '9+' : badgeCount}
                          </span>
                        )}
                      </motion.button>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>
          </nav>
        </div>
      )}

      {/* Notifications Drawer */}
      <ModalSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={t('notifications')}
      >
        <div className="flex flex-col gap-4">
          <DeviceCapabilitiesCard compact />

          <div className="flex items-center justify-between">
            <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
              {unreadNotificationsCount}{' '}
              {lang === 'fr' ? 'non lues' : 'unread'}
            </span>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
              >
                {lang === 'fr' ? 'Tout marquer comme lu' : 'Mark all as read'}
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <EmptyStateCard
              icon="notifications_none"
              title={lang === 'fr' ? 'Aucune notification pour le moment' : 'No notifications yet'}
              description={
                lang === 'fr'
                  ? 'Vos nouvelles réponses, demandes de discussion et validations apparaîtront ici.'
                  : 'New replies, discussion requests, and verifications will appear here.'
              }
            />
          ) : (
            <div className="divide-y divide-border border border-border rounded-[14px] overflow-hidden bg-surface">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleOpenNotification(n.id, n.data.targetRoute, n.data.targetId)}
                  className={`w-full text-left p-4 flex items-start justify-between gap-3 transition-colors hover:bg-surface-container-low ${
                    !n.isRead ? 'bg-primary-tint/35' : ''
                  }`}
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="font-title text-[14px] font-semibold text-on-surface">
                      {lang === 'fr' ? n.title : n.titleEn}
                    </span>
                    <p className="font-body text-[13px] text-on-surface-variant text-pretty">
                      {lang === 'fr' ? n.body : n.bodyEn}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums shrink-0">
                    {n.createdAt}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </ModalSheet>

      <NotificationPermissionSheet />
      <OfflineBanner />
    </div>
  );
};
