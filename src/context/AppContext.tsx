import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DOMAIN_CATALOG,
  DomainCatalogItem,
  INTENTION_CATALOG,
  IntentionCatalogItem,
  SECTOR_CATALOG,
  SectorCatalogItem,
  SKILL_CATALOG,
  SKILL_CATEGORIES,
  SkillCatalogItem,
  SkillCategoryCatalogItem,
} from '../data/catalog';
import { PushPermissionState, usePushNotifications } from '../hooks/usePushNotifications';
import { TRANSLATIONS } from '../i18n/translations';
import {
  clearAllAuthTokens,
  getRememberMePreference,
  isSupabaseConfigured,
  REMEMBER_ME_STORAGE_KEY,
  setRememberMePreference,
  supabase,
} from '../lib/supabase';
import { localizeGenericError } from '../lib/formErrors';
import {
  getPreferenceScopeKey,
  markSharedAvatarSynced,
  readSharedProfilePreferences,
  resolveEffectiveAvatar,
  subscribeSharedPreferencesUpdates,
  writeSharedAvatarPreference,
} from '../lib/sharedPreferences';
import { DevicePlatformInfo, parseNotificationDeepLink } from '../lib/pushNotifications';
import {
  buildCoherenceKey,
  serializeEvidenceReviewComment,
} from '../lib/skillVerification';
import {
  acceptDiscussionRequestInSupabase,
  createCommentInSupabase,
  createContributionInSupabase,
  createDiscussionRequestInSupabase,
  createNotificationInSupabase,
  createReportInSupabase,
  createSkillEvidenceRecord,
  deactivateOwnAccountInSupabase,
  fetchCatalogsFromSupabase,
  fetchOwnAnonymousAvatarFromSupabase,
  fetchPublicBoardData,
  fetchRevealedPrivateProfile,
  hydrateAuthenticatedSession,
  insertExperienceInSupabase,
  insertProfileSkillInSupabase,
  insertProfileSkillWithResult,
  insertRevealRequestAndConsent,
  markConversationReadInSupabase,
  resendSignupConfirmationEmail,
  resolveReportInSupabase,
  respondRevealInSupabase,
  reviewSkillEvidenceInSupabase,
  revokeRevealInSupabase,
  sendMessageInSupabase,
  signInWithEmail,
  signOutSession,
  signUpWithEmail,
  toggleBlockInSupabase,
  toggleBookmarkInSupabase,
  toggleContributionHighlightInSupabase,
  toggleFollowQuestionInSupabase,
  toggleReactionInSupabase,
  updateAnonymousAvatarInSupabase,
  updateDailyQuestionInSupabase,
  updateDiscussionRequestStatusInSupabase,
  updateEvidenceReviewCommentInSupabase,
  updateProfileSkillDetailsInSupabase,
  updateSkillVerificationInSupabase,
  upsertAnonymousProfile,
  upsertAnonymousProfileWithResult,
  upsertNotificationPreferences,
  upsertPrivateProfile,
  uploadSkillEvidenceFileToSupabase,
  verifyAndRefreshSupabaseSession,
  verifyAndUpdateAuthPassword,
} from '../lib/supabaseService';
import {
  AdminSkillReviewItem,
  AnonymousExperience,
  AnonymousProfile,
  AppRoute,
  AppTheme,
  Contribution,
  Conversation,
  DailyQuestion,
  DiscussionRequest,
  EditorialTopic,
  EvidenceReviewStatus,
  EvidenceType,
  Language,
  ModerationAction,
  ModerationActionType,
  NotificationItem,
  NotificationPreferences,
  ProfilePrivacySettings,
  ProfileSkill,
  ReportItem,
  ReportTargetType,
  RevealRequest,
  RevealSharedFields,
  SkillCorrectionProposal,
  SkillType,
  UserAccount,
  VerificationLevel,
} from '../types';

export interface CatalogBundle {
  domains: DomainCatalogItem[];
  sectors: SectorCatalogItem[];
  skillCategories: SkillCategoryCatalogItem[];
  skills: SkillCatalogItem[];
  intentions: IntentionCatalogItem[];
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  t: (key: string) => string;
  route: AppRoute;
  selectedMemberId: string;
  selectedConversationId: string;
  selectedContributionId: string | null;
  selectedRequestId: string;
  navigate: (
    route: AppRoute,
    params?: {
      memberId?: string;
      conversationId?: string;
      contributionId?: string | null;
      requestId?: string;
    }
  ) => void;
  resetToRoute: (route: AppRoute) => void;
  goBack: () => void;

  catalogs: CatalogBundle;
  publicDataLoading: boolean;
  refreshAppData: () => Promise<void>;

  dailyQuestion: DailyQuestion;
  updateDailyQuestion: (patch: Partial<DailyQuestion>) => void;

  user: UserAccount;
  updateUser: (patch: Partial<UserAccount>) => void;
  saveAvatarSelection: (avatarUrl: string | undefined) => Promise<{
    ok: boolean;
    persistedRemotely: boolean;
    queuedOffline?: boolean;
    error?: string;
  }>;
  updatePrivacy: (patch: Partial<ProfilePrivacySettings>) => void;
  updateNotificationPreferences: (patch: Partial<NotificationPreferences>) => void;
  addUserSkill: (skill: Omit<ProfileSkill, 'id' | 'evidences'>) => void;
  updateUserSkill: (skillId: string, patch: Partial<ProfileSkill>) => void;
  submitSkillProof: (
    skillId: string,
    evidenceType: EvidenceType,
    description?: string,
    options?: {
      storagePath?: string;
      file?: File | null;
      overrideCatalogSkillId?: number;
      overrideCategoryId?: number;
      overrideName?: string;
      overrideSkillType?: SkillType;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  respondToSkillProposal: (
    skillId: string,
    evidenceId: string | null,
    proposal: SkillCorrectionProposal,
    decision: 'accept' | 'dismiss'
  ) => void;
  removeUserSkill: (skillId: string) => void;
  addUserExperience: (exp: Omit<AnonymousExperience, 'id'>) => void;
  removeUserExperience: (expId: string) => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  completeAuth: (email?: string) => void;
  isSupabaseEnabled: boolean;
  isRealSession: boolean;
  authLoading: boolean;
  rememberMe: boolean;
  setRememberMe: (remember: boolean) => void;
  signUpWithSupabase: (
    email: string,
    password: string
  ) => Promise<{ needsEmailConfirmation: boolean; hasAnonymousProfile: boolean }>;
  resendConfirmationEmail: (email: string) => Promise<void>;
  signInWithSupabase: (email: string, password: string) => Promise<{ hasAnonymousProfile: boolean }>;
  syncOnboardingToSupabase: (overrides?: Partial<UserAccount>) => Promise<{
    ok: boolean;
    reason?: 'pseudonym_taken' | 'session_missing' | 'rls_denied' | 'fk_missing' | 'unknown';
    error?: string;
  }>;
  loadRevealedProfileForMember: (memberId: string) => Promise<void>;
  signOut: () => void;
  deleteAccount: () => void;

  members: AnonymousProfile[];
  allMembers: AnonymousProfile[];
  pastQuestions: DailyQuestion[];
  editorialTopics: EditorialTopic[];
  blockedMemberIds: string[];
  blockMember: (memberId: string) => void;
  unblockMember: (memberId: string) => void;

  reports: ReportItem[];
  moderationActions: ModerationAction[];
  adminSkillQueue: AdminSkillReviewItem[];
  reportContent: (
    reason: string,
    target?: { type: ReportTargetType; id: string; label: string; description?: string }
  ) => void;
  resolveReport: (
    reportId: string,
    actionType: ModerationActionType,
    reason?: string
  ) => void;
  adminReviewSkillEvidence: (
    skillId: string,
    evidenceId: string | null,
    decision: EvidenceReviewStatus,
    reviewComment?: string,
    targetUserId?: string
  ) => void;
  adminProposeSkillCorrection: (
    skillId: string,
    evidenceId: string | null,
    proposal: {
      suggestedName: string;
      suggestedSkillId?: number;
      suggestedCategoryId?: number;
      suggestedSkillType?: SkillType;
      suggestedVerificationLevel?: VerificationLevel;
      reason: string;
    },
    targetUserId?: string
  ) => void;
  adminUpdateSkillStatus: (
    skillId: string,
    level: VerificationLevel,
    targetUserId?: string
  ) => void;
  toggleContributionHighlight: (contributionId: string) => void;

  contributions: Contribution[];
  bookmarkedIds: string[];
  followedQuestionIds: string[];
  toggleBookmark: (contributionId: string) => void;
  toggleFollowQuestion: (questionId: string) => void;
  toggleReaction: (contributionId: string) => void;
  publishAnswer: (content: string, questionId?: string) => void;
  addComment: (contributionId: string, content: string, parentCommentId?: string | null) => void;

  conversations: Conversation[];
  sendMessage: (conversationId: string, content: string) => void;
  markConversationRead: (conversationId: string) => void;
  startOrOpenConversation: (memberId: string, introMessage?: string) => string;

  discussionRequests: DiscussionRequest[];
  respondToDiscussionRequest: (requestId: string, accept: boolean) => void;
  sendDiscussionRequest: (memberId: string, introMessage: string) => void;
  cancelDiscussionRequest: (requestId: string) => void;

  revealRequests: RevealRequest[];
  sendRevealRequest: (memberId: string, sharedFields?: RevealSharedFields) => void;
  respondToRevealRequest: (requestId: string, accept: boolean, sharedFields?: RevealSharedFields) => void;
  revokeRevealRequest: (requestId: string) => void;
  isRevealedWith: (memberId: string) => boolean;

  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  pendingDiscussionRequestsCount: number;
  pendingRevealRequestsCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  // Apple HIG & Google Material compliant push permission controls
  pushPlatformInfo: DevicePlatformInfo;
  pushPermission: PushPermissionState;
  isPromptingPush: boolean;
  softPushDismissed: boolean;
  pushPromptOpen: boolean;
  setPushPromptOpen: (open: boolean) => void;
  dismissPushPrompt: () => void;
  requestPushPermission: () => Promise<PushPermissionState>;
  sendTestPushNotification: () => Promise<boolean>;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const LANG_STORAGE_KEY = 'fluckero_lang_v1';
const THEME_STORAGE_KEY = 'fluckero_theme_v1';

const EMPTY_DAILY_QUESTION: DailyQuestion = {
  id: '',
  publicationDate: '',
  dateLabel: '',
  dateLabelEn: '',
  domain: '',
  domainEn: '',
  question: '',
  questionEn: '',
  prompt: '',
  promptEn: '',
  status: 'published',
  baseResponseCount: 0,
};

function createEmptyUserAccount(): UserAccount {
  const now = new Date().toISOString();
  return {
    id: '',
    profileId: '',
    isAuthenticated: false,
    accountStatus: 'active',
    email: '',
    pseudonym: '',
    initials: 'FL',
    tagline: '',
    bio: '',
    domain: '',
    sector: '',
    category: 'produit',
    yearsExperience: 0,
    visibility: 'public',
    roles: [],
    skills: [],
    domains: [],
    sectors: [],
    intentions: [],
    experiences: [],
    interests: [],
    privateProfile: {
      userId: '',
      fullName: '',
      professionalRole: '',
      organization: '',
      contactEmail: '',
      city: '',
      country: 'France',
    },
    privacy: {
      profileId: '',
      showExperiences: true,
      showInterests: true,
      showMemberSince: true,
      revealFields: {
        fullName: true,
        role: true,
        organization: true,
        email: false,
      },
    },
    notificationPreferences: {
      userId: '',
      dailyQuestion: true,
      replies: true,
      messages: true,
      reveal: true,
      verification: true,
    },
    createdAt: now,
    updatedAt: now,
  };
}

function readInitialLang(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    // Ignore storage error
  }
  return 'fr';
}

function readInitialTheme(): AppTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return 'dark';
  } catch {
    // Ignore storage error
  }
  return 'light';
}

function syncDocumentTheme(theme: AppTheme) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0D1210' : '#05442D');
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => readInitialLang());
  const [theme, setThemeState] = useState<AppTheme>(() => readInitialTheme());
  const [route, setRoute] = useState<AppRoute>('welcome');
  const [history, setHistory] = useState<AppRoute[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [selectedConversationId, setSelectedConversationId] = useState<string>('');
  const [selectedContributionId, setSelectedContributionId] = useState<string | null>(null);
  const [selectedRequestId, setSelectedRequestId] = useState<string>('');

  const [catalogs, setCatalogs] = useState<CatalogBundle>({
    domains: DOMAIN_CATALOG,
    sectors: SECTOR_CATALOG,
    skillCategories: SKILL_CATEGORIES,
    skills: SKILL_CATALOG,
    intentions: INTENTION_CATALOG,
  });
  const [publicDataLoading, setPublicDataLoading] = useState<boolean>(isSupabaseConfigured);

  const [dailyQuestion, setDailyQuestion] = useState<DailyQuestion>(EMPTY_DAILY_QUESTION);
  const [pastQuestions, setPastQuestions] = useState<DailyQuestion[]>([]);
  const [editorialTopics, setEditorialTopics] = useState<EditorialTopic[]>([]);
  const [liveMembers, setLiveMembers] = useState<AnonymousProfile[]>([]);
  const [isRealSession, setIsRealSession] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [rememberMe, setRememberMeState] = useState<boolean>(() => getRememberMePreference());
  const hydratedUserIdRef = useRef<string | null>(null);
  const authSubmitInFlightRef = useRef<boolean>(false);
  const inFlightHydrationRef = useRef<{
    userId: string;
    promise: Promise<Awaited<ReturnType<typeof hydrateAuthenticatedSession>> | null>;
  } | null>(null);

  const [user, setUser] = useState<UserAccount>(() => createEmptyUserAccount());
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [followedQuestionIds, setFollowedQuestionIds] = useState<string[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [discussionRequests, setDiscussionRequests] = useState<DiscussionRequest[]>([]);
  const [revealRequests, setRevealRequests] = useState<RevealRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [blockedMemberIds, setBlockedMemberIds] = useState<string[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [moderationActions, setModerationActions] = useState<ModerationAction[]>([]);
  const [adminSkillQueue, setAdminSkillQueue] = useState<AdminSkillReviewItem[]>([]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pushPromptOpen, setPushPromptOpen] = useState(false);

  const routeRef = useRef<AppRoute>(route);
  const selectedConversationIdRef = useRef<string>(selectedConversationId);
  const conversationsRef = useRef<Conversation[]>(conversations);
  const liveMembersRef = useRef<AnonymousProfile[]>(liveMembers);
  const blockedMemberIdsRef = useRef<string[]>(blockedMemberIds);
  const langRef = useRef<Language>(lang);
  const pendingDeepLinkRef = useRef<{ route: AppRoute; targetId?: string } | null>(
    typeof window !== 'undefined' ? parseNotificationDeepLink(window.location.search) : null
  );

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    selectedConversationIdRef.current = selectedConversationId;
  }, [selectedConversationId]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    liveMembersRef.current = liveMembers;
  }, [liveMembers]);

  useEffect(() => {
    blockedMemberIdsRef.current = blockedMemberIds;
  }, [blockedMemberIds]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const {
    platformInfo: pushPlatformInfo,
    permission: pushPermission,
    isPrompting: isPromptingPush,
    softPromptDismissed: softPushDismissed,
    dismissSoftPrompt: dismissPushPrompt,
    requestPermission: requestPushPermissionRaw,
    dispatchNativeNotification,
    notifyIncomingMessage,
  } = usePushNotifications(user.notificationPreferences);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const applyPublicBoard = useCallback(
    (
      publicData: Awaited<ReturnType<typeof fetchPublicBoardData>>,
      excludeUserId?: string
    ) => {
      if (!publicData) return;
      const published = publicData.questions.find((q) => q.status === 'published');
      const archived = publicData.questions.filter((q) => q.status === 'archived');
      setDailyQuestion(published ?? EMPTY_DAILY_QUESTION);
      setPastQuestions(archived);
      setEditorialTopics(publicData.topics);
      setLiveMembers(
        excludeUserId
          ? publicData.members.filter((m) => m.userId !== excludeUserId)
          : publicData.members
      );
      setContributions(publicData.contributions);
    },
    []
  );

  const mergeCatalogs = useCallback(
    (remoteCatalogs: Awaited<ReturnType<typeof fetchCatalogsFromSupabase>>) => {
      if (!remoteCatalogs) return;
      setCatalogs((prev) => ({
        domains: remoteCatalogs.domains.length > 0 ? remoteCatalogs.domains : prev.domains,
        sectors: remoteCatalogs.sectors.length > 0 ? remoteCatalogs.sectors : prev.sectors,
        skillCategories:
          remoteCatalogs.skillCategories.length > 1
            ? remoteCatalogs.skillCategories
            : prev.skillCategories,
        skills: remoteCatalogs.skills.length > 0 ? remoteCatalogs.skills : prev.skills,
        intentions:
          remoteCatalogs.intentions.length > 0 ? remoteCatalogs.intentions : prev.intentions,
      }));
    },
    []
  );

  const setRememberMe = useCallback((remember: boolean) => {
    setRememberMeState(remember);
    setRememberMePreference(remember);
  }, []);

  const hydrateFromSupabase = useCallback(
    async (
      userId: string,
      email: string,
      preloaded?: {
        publicData: Awaited<ReturnType<typeof fetchPublicBoardData>>;
        remoteCatalogs: Awaited<ReturnType<typeof fetchCatalogsFromSupabase>>;
      }
    ) => {
      if (inFlightHydrationRef.current?.userId === userId) {
        return inFlightHydrationRef.current.promise;
      }

      const task = (async () => {
        setAuthLoading(true);
        setPublicDataLoading(true);
        try {
          const [boardBundle, sessionData] = await Promise.all([
            preloaded
              ? Promise.resolve([preloaded.publicData, preloaded.remoteCatalogs] as const)
              : Promise.all([fetchPublicBoardData(), fetchCatalogsFromSupabase()]),
            hydrateAuthenticatedSession(userId, email),
          ]);

          const [publicData, remoteCatalogs] = boardBundle;
          mergeCatalogs(remoteCatalogs);
          applyPublicBoard(publicData, userId);

          if (sessionData) {
            if (sessionData.userAccount.accountStatus !== 'active') {
              hydratedUserIdRef.current = null;
              await signOutSession();
              setIsRealSession(false);
              setUser(createEmptyUserAccount());
              showToast(
                lang === 'fr'
                  ? 'Ce compte est actuellement suspendu ou désactivé.'
                  : 'This account is currently suspended or disabled.'
              );
              return null;
            }

            hydratedUserIdRef.current = userId;
            setIsRealSession(true);

            const localPref = readSharedProfilePreferences(userId);
            const resolvedAvatar = resolveEffectiveAvatar(
              sessionData.userAccount.avatarUrl,
              localPref
            );
            const reconciledAccount: UserAccount = {
              ...sessionData.userAccount,
              avatarUrl: resolvedAvatar.avatarUrl,
            };

            if (sessionData.hasAnonymousProfile) {
              if (resolvedAvatar.needsRemotePush) {
                void updateAnonymousAvatarInSupabase(
                  userId,
                  resolvedAvatar.avatarUrl ?? null
                ).then((res) => {
                  if (res.ok) {
                    markSharedAvatarSynced(userId, resolvedAvatar.avatarUrl);
                  }
                });
              } else {
                markSharedAvatarSynced(userId, resolvedAvatar.avatarUrl);
              }
            }

            setUser((prev) => {
              if (
                !sessionData.hasAnonymousProfile &&
                (!prev.id || prev.id === userId || prev.id.startsWith('usr-'))
              ) {
                const draftAvatar =
                  prev.avatarUrl ??
                  resolvedAvatar.avatarUrl ??
                  (localPref?.avatarUrl || undefined);
                return {
                  ...reconciledAccount,
                  pseudonym: prev.pseudonym || reconciledAccount.pseudonym,
                  initials: prev.pseudonym ? prev.initials : reconciledAccount.initials,
                  avatarUrl: draftAvatar,
                  tagline: prev.tagline || reconciledAccount.tagline,
                  bio: prev.bio || reconciledAccount.bio,
                  domain: prev.domain || reconciledAccount.domain,
                  domains: prev.domains.length > 0 ? prev.domains : reconciledAccount.domains,
                  sector: prev.sector || reconciledAccount.sector,
                  sectors: prev.sectors.length > 0 ? prev.sectors : reconciledAccount.sectors,
                  category: prev.pseudonym ? prev.category : reconciledAccount.category,
                  yearsExperience:
                    prev.yearsExperience > 0
                      ? prev.yearsExperience
                      : reconciledAccount.yearsExperience,
                  skills: prev.skills.length > 0 ? prev.skills : reconciledAccount.skills,
                  experiences:
                    prev.experiences.length > 0
                      ? prev.experiences
                      : reconciledAccount.experiences,
                  intentions:
                    prev.intentions.length > 0
                      ? prev.intentions
                      : reconciledAccount.intentions,
                  interests:
                    prev.interests.length > 0
                      ? prev.interests
                      : reconciledAccount.interests,
                  privateProfile: {
                    ...reconciledAccount.privateProfile,
                    ...prev.privateProfile,
                    userId,
                    contactEmail:
                      prev.privateProfile.contactEmail ||
                      reconciledAccount.privateProfile.contactEmail,
                  },
                };
              }
              return reconciledAccount;
            });
            setBookmarkedIds(sessionData.bookmarkedIds);
            setFollowedQuestionIds(sessionData.followedQuestionIds);
            setDiscussionRequests(sessionData.discussionRequests);
            setRevealRequests(sessionData.revealRequests);
            setConversations(sessionData.conversations);
            setBlockedMemberIds(sessionData.blockedMemberIds);
            setReports(sessionData.reports);
            setModerationActions(sessionData.moderationActions);
            setAdminSkillQueue(sessionData.adminSkillQueue);
            setNotifications(sessionData.notifications);

            // Hydrate mutually consented revealed profiles strictly via get_revealed_profile RPC in parallel
            const acceptedReveals = sessionData.revealRequests.filter(
              (r) => r.status === 'accepted'
            );
            const revealResults = await Promise.all(
              acceptedReveals.map(async (rev) => {
                const peerProfileId =
                  rev.requesterProfileId === sessionData.userAccount.profileId
                    ? rev.recipientProfileId
                    : rev.requesterProfileId;
                const peerMember = (publicData?.members ?? []).find(
                  (m) => m.id === peerProfileId
                );
                if (!peerMember?.userId) return null;
                const revealed = await fetchRevealedPrivateProfile(peerMember.userId);
                return revealed ? { peerProfileId, revealed } : null;
              })
            );

            const validReveals = revealResults.filter(
              (r): r is NonNullable<typeof r> => Boolean(r)
            );
            if (validReveals.length > 0) {
              const revealMap = new Map(validReveals.map((r) => [r.peerProfileId, r.revealed]));
              setLiveMembers((prev) =>
                prev.map((m) => {
                  const revealed = revealMap.get(m.id);
                  if (!revealed) return m;
                  return {
                    ...m,
                    privateProfile: {
                      userId: revealed.user_id,
                      fullName: revealed.full_name ?? '',
                      professionalRole: revealed.professional_role ?? '',
                      organization: revealed.organization ?? '',
                      contactEmail: revealed.contact_email ?? '',
                      city: revealed.city ?? '',
                      country: revealed.country ?? '',
                    },
                  };
                })
              );
            }
          }
          return sessionData;
        } finally {
          inFlightHydrationRef.current = null;
          setAuthLoading(false);
          setPublicDataLoading(false);
        }
      })();

      inFlightHydrationRef.current = { userId, promise: task };
      return task;
    },
    [applyPublicBoard, lang, mergeCatalogs, showToast]
  );

  const refreshAppData = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) return;
    setPublicDataLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        await hydrateFromSupabase(data.session.user.id, data.session.user.email ?? '');
      } else {
        const [publicData, remoteCatalogs] = await Promise.all([
          fetchPublicBoardData(),
          fetchCatalogsFromSupabase(),
        ]);
        mergeCatalogs(remoteCatalogs);
        applyPublicBoard(publicData);
      }
      showToast(lang === 'fr' ? 'Données synchronisées depuis Supabase' : 'Data synced from Supabase');
    } finally {
      setPublicDataLoading(false);
    }
  }, [applyPublicBoard, hydrateFromSupabase, lang, mergeCatalogs, showToast]);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setPublicDataLoading(false);
      setAuthLoading(false);
      return;
    }

    let active = true;

    const applyPostAuthRouting = (hasAnonymousProfile: boolean) => {
      const pendingDeepLink = pendingDeepLinkRef.current;
      if (hasAnonymousProfile && pendingDeepLink) {
        pendingDeepLinkRef.current = null;
        if (pendingDeepLink.route === 'conversation' && pendingDeepLink.targetId) {
          setSelectedConversationId(pendingDeepLink.targetId);
        } else if (pendingDeepLink.route === 'demande-discussion' && pendingDeepLink.targetId) {
          setSelectedRequestId(pendingDeepLink.targetId);
        } else if (pendingDeepLink.route === 'profil' && pendingDeepLink.targetId) {
          setSelectedMemberId(pendingDeepLink.targetId);
        }
        if (window.location.search.includes('route=')) {
          window.history.replaceState(null, '', window.location.pathname);
        }
        setHistory([]);
        setRoute(pendingDeepLink.route);
        return;
      }

      setRoute((currRoute) => {
        if (
          currRoute === 'welcome' ||
          currRoute === 'concept' ||
          currRoute === 'inscription' ||
          currRoute === 'login'
        ) {
          setHistory([]);
          return hasAnonymousProfile ? 'home' : 'pseudonyme';
        }
        return currRoute;
      });
    };

    const scrubAuthParamsFromUrl = () => {
      if (
        window.location.search.includes('code=') ||
        window.location.search.includes('error=') ||
        window.location.hash.includes('access_token=') ||
        window.location.hash.includes('error=')
      ) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    };

    const urlHadAuthError =
      window.location.search.includes('error=') ||
      window.location.hash.includes('error=');

    const publicBoardPromise = Promise.all([
      fetchPublicBoardData(),
      fetchCatalogsFromSupabase(),
    ]);

    void supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!active) return;

      scrubAuthParamsFromUrl();

      if (sessionError) {
        clearAllAuthTokens();
        if (active) {
          setPublicDataLoading(false);
          setAuthLoading(false);
        }
        return;
      }

      if (urlHadAuthError && !data.session) {
        showToast(
          lang === 'fr'
            ? 'Ce lien de confirmation a expiré ou a déjà été utilisé. Connectez-vous ou demandez un nouveau lien.'
            : 'This confirmation link has expired or was already used. Please sign in or request a new link.'
        );
        setRoute('login');
      }

      try {
        const [publicData, remoteCatalogs] = await publicBoardPromise;
        if (!active) return;

        if (data.session?.user) {
          const sessionData = await hydrateFromSupabase(
            data.session.user.id,
            data.session.user.email ?? '',
            { publicData, remoteCatalogs }
          );
          if (active && sessionData) {
            applyPostAuthRouting(sessionData.hasAnonymousProfile);
          }
        } else {
          mergeCatalogs(remoteCatalogs);
          applyPublicBoard(publicData);
          setPublicDataLoading(false);
          setAuthLoading(false);
        }
      } catch (err) {
        if (active) {
          setPublicDataLoading(false);
          setAuthLoading(false);
          showToast(
            localizeGenericError(
              err,
              lang,
              'Impossible de charger votre profil pour le moment. Réessayez.',
              'Unable to load your profile right now. Please try again.'
            )
          );
        }
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (
        (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') &&
        session?.user
      ) {
        if (event === 'SIGNED_IN') {
          scrubAuthParamsFromUrl();
        }
        if (authSubmitInFlightRef.current) {
          return;
        }
        if (hydratedUserIdRef.current === session.user.id) {
          setAuthLoading(false);
          return;
        }
        void hydrateFromSupabase(session.user.id, session.user.email ?? '')
          .then((sessionData) => {
            if (active && sessionData) {
              applyPostAuthRouting(sessionData.hasAnonymousProfile);
            }
          })
          .catch(() => {
            if (active) {
              setAuthLoading(false);
            }
          });
      } else if (event === 'SIGNED_OUT') {
        hydratedUserIdRef.current = null;
        clearAllAuthTokens();
        setIsRealSession(false);
        setAuthLoading(false);
        setUser(createEmptyUserAccount());
        setConversations([]);
        setDiscussionRequests([]);
        setRevealRequests([]);
        setNotifications([]);
        setBookmarkedIds([]);
        setFollowedQuestionIds([]);
        setBlockedMemberIds([]);
        setReports([]);
        setModerationActions([]);
        setAdminSkillQueue([]);
        setRoute('welcome');
        setHistory([]);
      }
    });

    // Cross-tab session synchronization when signing out or changing persistence mode
    const handleStorageChange = (e: StorageEvent) => {
      if (!active) return;
      if (e.key === REMEMBER_ME_STORAGE_KEY && e.newValue !== null) {
        setRememberMeState(e.newValue !== 'false');
      } else if (
        e.key &&
        (e.key.startsWith('sb-') || e.key.startsWith('supabase.auth.')) &&
        e.newValue === null &&
        hydratedUserIdRef.current
      ) {
        void supabase?.auth.getSession().then(({ data }) => {
          if (active && !data.session) {
            hydratedUserIdRef.current = null;
            setIsRealSession(false);
            setUser(createEmptyUserAccount());
            setRoute('welcome');
            setHistory([]);
          }
        });
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      active = false;
      sub.subscription.unsubscribe();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [applyPublicBoard, hydrateFromSupabase, lang, mergeCatalogs, showToast]);

  // Supabase Realtime channel for live messages, notifications, discussion & reveal updates
  useEffect(() => {
    if (!supabase || !isRealSession || !user.id || !user.profileId) return;

    const channel = supabase
      .channel(`fluckero-user-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const item: NotificationItem = {
            id: String(row.id),
            userId: String(row.user_id),
            notificationType:
              (row.notification_type as NotificationItem['notificationType']) ?? 'system',
            title: String(row.title ?? 'Fluckero'),
            titleEn: String(row.title ?? 'Fluckero'),
            body: String(row.body ?? ''),
            bodyEn: String(row.body ?? ''),
            data: (row.data as NotificationItem['data']) ?? {},
            isRead: Boolean(row.is_read),
            createdAt: String(row.created_at ?? new Date().toISOString()),
          };
          setNotifications((prev) =>
            prev.some((n) => n.id === item.id) ? prev : [item, ...prev]
          );

          const prefCategory: keyof Omit<NotificationPreferences, 'userId' | 'updatedAt'> =
            item.notificationType === 'message' ||
            item.notificationType === 'discussion_request'
              ? 'messages'
              : item.notificationType === 'reveal'
                ? 'reveal'
                : item.notificationType === 'verification'
                  ? 'verification'
                  : item.notificationType === 'question'
                    ? 'dailyQuestion'
                    : 'replies';

          const notifTag =
            item.notificationType === 'message' && item.data.targetId
              ? `fluckero-msg-${item.data.targetId}`
              : `notif-${item.notificationType}`;

          void dispatchNativeNotification({
            title: item.title,
            body: item.body,
            route: item.data.targetRoute ?? 'home',
            targetId: item.data.targetId,
            tag: notifTag,
            renotify: item.notificationType === 'message',
            category: prefCategory,
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const convId = String(row.conversation_id ?? '');
          const senderId = String(row.sender_profile_id ?? '');
          const msgId = String(row.id ?? '');
          const content = String(row.content ?? '');
          const createdAt = String(row.created_at ?? new Date().toISOString());

          if (!convId || senderId === user.profileId) return;

          const isDocumentVisible =
            typeof document === 'undefined' || document.visibilityState === 'visible';
          const isViewingThisThread =
            routeRef.current === 'conversation' &&
            selectedConversationIdRef.current === convId &&
            isDocumentVisible;

          const matchedKnownConversation = conversationsRef.current.some(
            (c) => c.id === convId
          );
          if (matchedKnownConversation) {
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== convId) return c;
                if (c.messages.some((m) => m.id === msgId)) return c;
                return {
                  ...c,
                  unreadCount: isViewingThisThread ? 0 : c.unreadCount + 1,
                  lastTimestamp: createdAt,
                  messages: [
                    ...c.messages,
                    {
                      id: msgId,
                      conversationId: convId,
                      senderProfileId: senderId,
                      content,
                      createdAt,
                    },
                  ],
                };
              })
            );
          }

          if (!matchedKnownConversation) {
            void hydrateAuthenticatedSession(user.id, user.email).then((sessionData) => {
              if (sessionData) {
                setConversations(sessionData.conversations);
              }
            });
          } else if (isViewingThisThread) {
            void markConversationReadInSupabase(convId, user.profileId);
          }

          const sender = liveMembersRef.current.find((m) => m.id === senderId);
          void notifyIncomingMessage({
            messageId: msgId,
            conversationId: convId,
            senderProfileId: senderId,
            currentProfileId: user.profileId,
            senderPseudonym: sender?.pseudonym,
            content,
            lang: langRef.current,
            blockedMemberIds: blockedMemberIdsRef.current,
            activeRoute: routeRef.current,
            activeConversationId: selectedConversationIdRef.current,
            isDocumentVisible,
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'discussion_requests',
          filter: `receiver_profile_id=eq.${user.profileId}`,
        },
        () => {
          void hydrateAuthenticatedSession(user.id, user.email).then((sessionData) => {
            if (sessionData) {
              setDiscussionRequests(sessionData.discussionRequests);
              setConversations(sessionData.conversations);
            }
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reveal_requests',
          filter: `recipient_profile_id=eq.${user.profileId}`,
        },
        () => {
          void hydrateAuthenticatedSession(user.id, user.email).then((sessionData) => {
            if (sessionData) {
              setRevealRequests(sessionData.revealRequests);
            }
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'anonymous_profiles',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (!('avatar_url' in row)) return;
          const nextAvatar = row.avatar_url ? String(row.avatar_url) : undefined;
          const localPref = readSharedProfilePreferences(user.id);
          if (localPref?.pendingAvatarSync) return;
          markSharedAvatarSynced(user.id, nextAvatar);
          setUser((prev) =>
            prev.avatarUrl === nextAvatar ? prev : { ...prev, avatarUrl: nextAvatar }
          );
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [dispatchNativeNotification, isRealSession, notifyIncomingMessage, user.email, user.id, user.profileId]);

  // Cross-device & cross-tab SharedPreferences synchronization (Web, Desktop, Mobile iOS & Android)
  useEffect(() => {
    const scopeKey = getPreferenceScopeKey(isRealSession ? user.id : null);

    const applyAvatarToState = (nextAvatar: string | undefined) => {
      setUser((prev) =>
        prev.avatarUrl === nextAvatar ? prev : { ...prev, avatarUrl: nextAvatar }
      );
      if (user.profileId) {
        setLiveMembers((prevMembers) =>
          prevMembers.map((m) =>
            m.id === user.profileId ? { ...m, avatarUrl: nextAvatar } : m
          )
        );
        setContributions((prevContribs) =>
          prevContribs.map((c) => ({
            ...c,
            authorAvatar: c.profileId === user.profileId ? nextAvatar : c.authorAvatar,
            comments: c.comments.map((cm) =>
              cm.profileId === user.profileId ? { ...cm, authorAvatar: nextAvatar } : cm
            ),
          }))
        );
      }
    };

    const unsubscribe = subscribeSharedPreferencesUpdates((changedScope, nextAvatar) => {
      if (changedScope !== scopeKey) return;
      applyAvatarToState(nextAvatar);
    });

    const syncWithRemote = async () => {
      if (!isRealSession || !supabase || !user.id) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const localPref = readSharedProfilePreferences(user.id);
      if (localPref?.pendingAvatarSync) {
        const pendingVal = localPref.avatarUrl ?? null;
        const res = await updateAnonymousAvatarInSupabase(user.id, pendingVal);
        if (res.ok) {
          markSharedAvatarSynced(user.id, res.avatarUrl);
          applyAvatarToState(res.avatarUrl);
        }
        return;
      }

      const remoteAvatar = await fetchOwnAnonymousAvatarFromSupabase(user.id);
      if (remoteAvatar === null) return;
      if (remoteAvatar !== user.avatarUrl) {
        markSharedAvatarSynced(user.id, remoteAvatar);
        applyAvatarToState(remoteAvatar);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void syncWithRemote();
      }
    };
    const handleOnline = () => {
      void syncWithRemote();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [isRealSession, user.avatarUrl, user.id, user.profileId]);

  useEffect(() => {
    syncDocumentTheme(theme);
  }, [theme]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage error
    }
  }, []);

  const setTheme = useCallback((next: AppTheme) => {
    setThemeState(next);
    syncDocumentTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage error
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: AppTheme = prev === 'dark' ? 'light' : 'dark';
      syncDocumentTheme(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string) => {
      return TRANSLATIONS[lang][key] ?? TRANSLATIONS.fr[key] ?? key;
    },
    [lang]
  );

  const navigate = useCallback(
    (
      nextRoute: AppRoute,
      params?: { memberId?: string; conversationId?: string; contributionId?: string | null; requestId?: string }
    ) => {
      if (params?.memberId) setSelectedMemberId(params.memberId);
      if (params?.conversationId) setSelectedConversationId(params.conversationId);
      if (params?.contributionId !== undefined) setSelectedContributionId(params.contributionId);
      if (params?.requestId) setSelectedRequestId(params.requestId);

      setHistory((prev) => [...prev.slice(-15), route]);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [route]
  );

  const resetToRoute = useCallback((nextRoute: AppRoute) => {
    setHistory([]);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Listen for notificationclick deep links from Service Worker & direct Notification clicks
  useEffect(() => {
    const handleRoutePayload = (nextRoute?: AppRoute, targetId?: string) => {
      if (!nextRoute) return;
      if (nextRoute === 'conversation' && targetId) {
        navigate('conversation', { conversationId: targetId });
      } else if (nextRoute === 'demande-discussion' && targetId) {
        navigate('demande-discussion', { requestId: targetId });
      } else {
        navigate(nextRoute);
      }
    };

    const handleCustomNavigate = (event: Event) => {
      const detail = (event as CustomEvent<{ route?: AppRoute; targetId?: string }>).detail;
      handleRoutePayload(detail?.route, detail?.targetId);
    };
    window.addEventListener('fluckero:navigate', handleCustomNavigate);

    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return () => window.removeEventListener('fluckero:navigate', handleCustomNavigate);
    }

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'FLUCKERO_NAVIGATE' && event.data.route) {
        handleRoutePayload(
          event.data.route as AppRoute,
          event.data.targetId as string | undefined
        );
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      window.removeEventListener('fluckero:navigate', handleCustomNavigate);
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [navigate]);

  const goBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) {
        setRoute(user.isAuthenticated ? 'home' : 'welcome');
        return [];
      }
      const next = prev[prev.length - 1];
      setRoute(next);
      return prev.slice(0, -1);
    });
  }, [user.isAuthenticated]);

  const requestPushPermission = useCallback(async (): Promise<PushPermissionState> => {
    const result = await requestPushPermissionRaw();
    if (result === 'granted') {
      showToast(
        lang === 'fr'
          ? 'Notifications activées pour Fluckero'
          : 'Notifications enabled for Fluckero'
      );
    } else if (result === 'denied') {
      showToast(
        lang === 'fr'
          ? 'Notifications bloquées dans les réglages du navigateur'
          : 'Notifications blocked in browser settings'
      );
    }
    return result;
  }, [lang, requestPushPermissionRaw, showToast]);

  const sendTestPushNotification = useCallback(async (): Promise<boolean> => {
    const ok = await dispatchNativeNotification({
      title:
        lang === 'fr'
          ? 'Nouveau message · Aperçu Fluckero'
          : 'New message · Fluckero Preview',
      body:
        lang === 'fr'
          ? 'Vous recevrez vos nouveaux messages privés ici sur votre appareil mobile ou bureau.'
          : 'Incoming private messages will appear like this on your mobile or desktop device.',
      route: 'messagerie',
      tag: 'fluckero-msg-test',
      renotify: true,
      category: 'messages',
    });
    if (ok) {
      showToast(lang === 'fr' ? 'Notification locale envoyée' : 'Local notification sent');
    }
    return ok;
  }, [dispatchNativeNotification, lang, showToast]);

  const updateDailyQuestion = useCallback(
    (patch: Partial<DailyQuestion>) => {
      setDailyQuestion((prev) => {
        const next = { ...prev, ...patch };
        if (isRealSession) {
          void updateDailyQuestionInSupabase(next);
        }
        return next;
      });
      showToast(lang === 'fr' ? 'Question du jour mise à jour' : 'Daily question updated');
    },
    [isRealSession, lang, showToast]
  );

  const syncAvatarLocally = useCallback(
    (nextAvatar: string | undefined, targetProfileId?: string) => {
      const profId = targetProfileId ?? user.profileId;
      if (!profId) return;
      setLiveMembers((prevMembers) =>
        prevMembers.map((m) =>
          m.id === profId ? { ...m, avatarUrl: nextAvatar } : m
        )
      );
      setContributions((prevContribs) =>
        prevContribs.map((c) => ({
          ...c,
          authorAvatar: c.profileId === profId ? nextAvatar : c.authorAvatar,
          comments: c.comments.map((cm) =>
            cm.profileId === profId ? { ...cm, authorAvatar: nextAvatar } : cm
          ),
        }))
      );
    },
    [user.profileId]
  );

  const saveAvatarSelection = useCallback(
    async (
      avatarUrl: string | undefined
    ): Promise<{
      ok: boolean;
      persistedRemotely: boolean;
      queuedOffline?: boolean;
      error?: string;
    }> => {
      const normalized =
        avatarUrl && avatarUrl.trim().length > 0 ? avatarUrl.trim() : undefined;
      const scopeKey = getPreferenceScopeKey(isRealSession ? user.id : null);

      setUser((prev) => ({
        ...prev,
        avatarUrl: normalized,
        updatedAt: new Date().toISOString(),
      }));
      syncAvatarLocally(normalized);
      writeSharedAvatarPreference(scopeKey, normalized, Boolean(isRealSession));

      if (!isRealSession || !supabase || !user.id) {
        return { ok: true, persistedRemotely: false };
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return { ok: true, persistedRemotely: false, queuedOffline: true };
      }

      const res = await updateAnonymousAvatarInSupabase(user.id, normalized ?? null);
      if (res.ok) {
        markSharedAvatarSynced(scopeKey, normalized);
        if (res.profileId && !user.profileId) {
          setUser((prev) => ({ ...prev, profileId: res.profileId! }));
        }
        return { ok: true, persistedRemotely: true };
      }

      if (res.reason === 'profile_missing') {
        // Onboarding still in progress; keep queued until syncOnboardingToSupabase runs
        return { ok: true, persistedRemotely: false, queuedOffline: true };
      }

      if (res.reason === 'session_missing' || res.reason === 'rls_denied') {
        return {
          ok: false,
          persistedRemotely: false,
          error:
            lang === 'fr'
              ? 'Votre session a expiré. Reconnectez-vous pour synchroniser votre avatar sur vos appareils.'
              : 'Your session expired. Sign in again to sync your avatar across devices.',
        };
      }

      // Transient network error: preserve in SharedPreferences for auto-sync when back online
      return { ok: true, persistedRemotely: false, queuedOffline: true };
    },
    [isRealSession, lang, syncAvatarLocally, user.id, user.profileId]
  );

  const updateUser = useCallback(
    (patch: Partial<UserAccount>) => {
      const hasAvatarPatch = 'avatarUrl' in patch;
      let nextUserSnapshot: UserAccount | null = null;
      const isMidOnboarding =
        route === 'pseudonyme' || route === 'personnalisation' || route === 'intentions';

      setUser((prev) => {
        const updated = { ...prev, ...patch, updatedAt: new Date().toISOString() };
        if (patch.pseudonym) {
          const clean = patch.pseudonym.trim();
          const digits = clean.replace(/[^0-9]/g, '');
          const letters = clean.replace(/[^a-zA-ZÀ-ÿ]/g, '');
          const init = digits
            ? `${(letters[0] || clean[0] || 'A').toUpperCase()}${digits[0]}`
            : clean.slice(0, 2).toUpperCase();
          updated.initials = init || 'FL';
        }
        nextUserSnapshot = updated;
        return updated;
      });

      const snapshot = nextUserSnapshot ?? { ...user, ...patch };
      if (hasAvatarPatch) {
        const scopeKey = getPreferenceScopeKey(isRealSession ? snapshot.id : null);
        writeSharedAvatarPreference(
          scopeKey,
          snapshot.avatarUrl,
          Boolean(isRealSession)
        );
      }

      if (hasAvatarPatch || patch.pseudonym !== undefined) {
        const targetProfId = snapshot.profileId;
        if (targetProfId) {
          setLiveMembers((prevMembers) =>
            prevMembers.map((m) =>
              m.id === targetProfId
                ? {
                    ...m,
                    avatarUrl: snapshot.avatarUrl,
                    pseudonym: snapshot.pseudonym,
                    initials: snapshot.initials,
                  }
                : m
            )
          );
          setContributions((prevContribs) =>
            prevContribs.map((c) => ({
              ...c,
              authorAvatar: c.profileId === targetProfId ? snapshot.avatarUrl : c.authorAvatar,
              authorPseudonym:
                c.profileId === targetProfId ? snapshot.pseudonym : c.authorPseudonym,
              authorInitials:
                c.profileId === targetProfId ? snapshot.initials : c.authorInitials,
              comments: c.comments.map((cm) =>
                cm.profileId === targetProfId
                  ? {
                      ...cm,
                      authorAvatar: snapshot.avatarUrl,
                      authorPseudonym: snapshot.pseudonym,
                      authorInitials: snapshot.initials,
                    }
                  : cm
              ),
            }))
          );
        }
      }

      if (isRealSession && !isMidOnboarding) {
        if (patch.privateProfile) {
          void upsertPrivateProfile(snapshot.privateProfile);
        }
        if (
          patch.pseudonym !== undefined ||
          hasAvatarPatch ||
          patch.tagline !== undefined ||
          patch.bio !== undefined ||
          patch.domain !== undefined ||
          patch.domains !== undefined ||
          patch.sector !== undefined ||
          patch.sectors !== undefined ||
          patch.interests !== undefined ||
          patch.intentions !== undefined ||
          patch.yearsExperience !== undefined ||
          patch.visibility !== undefined
        ) {
          void upsertAnonymousProfile(snapshot).then((profId) => {
            if (profId && hasAvatarPatch) {
              markSharedAvatarSynced(
                getPreferenceScopeKey(snapshot.id),
                snapshot.avatarUrl
              );
            }
          });
        }
      }
    },
    [isRealSession, route, user]
  );

  const updatePrivacy = useCallback(
    (patch: Partial<ProfilePrivacySettings>) => {
      setUser((prev) => {
        const nextUser: UserAccount = {
          ...prev,
          privacy: {
            ...prev.privacy,
            ...patch,
            revealFields: {
              ...prev.privacy.revealFields,
              ...(patch.revealFields ?? {}),
            },
            updatedAt: new Date().toISOString(),
          },
        };
        if (isRealSession) {
          void upsertAnonymousProfile(nextUser);
        }
        return nextUser;
      });
    },
    [isRealSession]
  );

  const updateNotificationPreferences = useCallback(
    (patch: Partial<NotificationPreferences>) => {
      setUser((prev) => {
        const nextPrefs = {
          ...prev.notificationPreferences,
          ...patch,
          userId: prev.id,
          updatedAt: new Date().toISOString(),
        };
        if (isRealSession) {
          void upsertNotificationPreferences(nextPrefs);
        }
        return {
          ...prev,
          notificationPreferences: nextPrefs,
        };
      });
    },
    [isRealSession]
  );

  const addUserSkill = useCallback(
    (skill: Omit<ProfileSkill, 'id' | 'evidences'>) => {
      const tempId = `u-sk-${Date.now()}`;
      const newSkill: ProfileSkill = {
        ...skill,
        id: tempId,
        profileId: user.profileId,
        evidences: [],
        createdAt: new Date().toISOString(),
      };
      setUser((prev) => ({ ...prev, skills: [...prev.skills, newSkill] }));
      if (isRealSession && user.profileId) {
        void insertProfileSkillInSupabase(
          user.profileId,
          skill.name,
          skill.skillId,
          skill.verificationLevel,
          skill.skillType,
          skill.categoryId ?? 2
        ).then((realId) => {
          if (realId) {
            setUser((prev) => ({
              ...prev,
              skills: prev.skills.map((s) => (s.id === tempId ? { ...s, id: realId } : s)),
            }));
          }
        });
      }
      showToast(lang === 'fr' ? 'Compétence ajoutée au profil' : 'Skill added to profile');
    },
    [isRealSession, lang, showToast, user.profileId]
  );

  const updateUserSkill = useCallback(
    (skillId: string, patch: Partial<ProfileSkill>) => {
      const existing = user.skills.find((s) => s.id === skillId);
      setUser((prev) => ({
        ...prev,
        skills: prev.skills.map((s) =>
          s.id === skillId ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
        ),
      }));
      if (isRealSession) {
        const isPersistedUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          skillId
        );
        if (isPersistedUuid && (patch.verificationLevel || typeof patch.skillId === 'number')) {
          void updateProfileSkillDetailsInSupabase(skillId, {
            skillId: patch.skillId,
            verificationLevel: patch.verificationLevel,
          });
        } else if (!isPersistedUuid && user.profileId && existing) {
          void insertProfileSkillWithResult(
            user.profileId,
            patch.name ?? existing.name,
            patch.skillId ?? existing.skillId,
            patch.verificationLevel ?? existing.verificationLevel,
            patch.skillType ?? existing.skillType,
            patch.categoryId ?? existing.categoryId ?? 2
          ).then((res) => {
            if (res.id) {
              setUser((prev) => ({
                ...prev,
                skills: prev.skills.map((s) =>
                  s.id === skillId
                    ? { ...s, id: res.id!, skillId: res.skillId ?? s.skillId }
                    : s
                ),
              }));
            }
          });
        }
      }
      showToast(lang === 'fr' ? 'Compétence mise à jour' : 'Skill updated');
    },
    [isRealSession, lang, showToast, user.profileId, user.skills]
  );

  const submitSkillProof = useCallback(
    async (
      skillId: string,
      evidenceType: EvidenceType,
      description?: string,
      options?: {
        storagePath?: string;
        file?: File | null;
        overrideCatalogSkillId?: number;
        overrideCategoryId?: number;
        overrideName?: string;
        overrideSkillType?: SkillType;
      }
    ): Promise<{ ok: boolean; error?: string }> => {
      const now = new Date().toISOString();
      const desc = description?.trim() || evidenceType;
      const targetSkill = user.skills.find((s) => s.id === skillId);
      let resolvedSkillId = skillId;
      let resolvedCatalogId = options?.overrideCatalogSkillId ?? targetSkill?.skillId;

      if (isRealSession) {
        if (!user.profileId) {
          return {
            ok: false,
            error:
              lang === 'fr'
                ? 'Votre profil anonyme doit être initialisé avant d’envoyer un justificatif.'
                : 'Your anonymous profile must be initialized before submitting a proof.',
          };
        }

        const isSkillUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          skillId
        );

        if (!isSkillUuid && targetSkill) {
          const persisted = await insertProfileSkillWithResult(
            user.profileId,
            options?.overrideName ?? targetSkill.name,
            resolvedCatalogId,
            targetSkill.verificationLevel,
            options?.overrideSkillType ?? targetSkill.skillType,
            options?.overrideCategoryId ?? targetSkill.categoryId ?? 2
          );
          if (persisted.id) {
            resolvedSkillId = persisted.id;
            resolvedCatalogId = persisted.skillId ?? resolvedCatalogId;
            setUser((prev) => ({
              ...prev,
              skills: prev.skills.map((s) =>
                s.id === skillId
                  ? {
                      ...s,
                      id: persisted.id!,
                      skillId: resolvedCatalogId,
                      categoryId: options?.overrideCategoryId ?? s.categoryId,
                      name: options?.overrideName ?? s.name,
                      skillType: options?.overrideSkillType ?? s.skillType,
                    }
                  : s
              ),
            }));
          } else {
            return {
              ok: false,
              error:
                lang === 'fr'
                  ? 'Cette compétence personnalisée n’est pas encore rattachée au référentiel. Sélectionnez une compétence proche ci-dessus pour enregistrer votre justificatif en base de données.'
                  : 'This custom skill is not linked to the catalog yet. Select a matching catalog skill above to store your proof reliably.',
            };
          }
        } else if (isSkillUuid && typeof options?.overrideCatalogSkillId === 'number') {
          await updateProfileSkillDetailsInSupabase(resolvedSkillId, {
            skillId: options.overrideCatalogSkillId,
          });
        }
      }

      let finalStoragePath =
        options?.storagePath?.trim() || `private/${user.profileId}/${resolvedSkillId}/${Date.now()}.ref`;

      if (isRealSession && options?.file) {
        const uploadRes = await uploadSkillEvidenceFileToSupabase(
          user.id,
          resolvedSkillId,
          options.file
        );
        if (uploadRes.ok) {
          finalStoragePath = uploadRes.path;
        } else if (!options.storagePath && !/https:\/\//i.test(desc)) {
          return {
            ok: false,
            error: uploadRes.bucketUnavailable
              ? lang === 'fr'
                ? 'Le stockage privé de fichiers n’est pas encore activé sur le serveur. Ajoutez plutôt un lien HTTPS vérifiable ou une référence officielle pour garantir l’enregistrement.'
                : 'Private file storage is not enabled on the server yet. Please add a verifiable HTTPS link or official ID to guarantee reliable saving.'
              : localizeGenericError(
                  uploadRes.error,
                  lang,
                  'Le fichier justificatif n’a pas pu être envoyé. Vérifiez son format (PDF, PNG, JPG, max 5 Mo).',
                  'Could not upload the proof file. Please check the file format (PDF, PNG, JPG, max 5 MB).'
                ),
          };
        }
      }

      if (isRealSession) {
        const { data: saved, error } = await createSkillEvidenceRecord(
          resolvedSkillId,
          evidenceType,
          finalStoragePath,
          desc
        );
        if (error || !saved?.id) {
          return {
            ok: false,
            error: localizeGenericError(
              error,
              lang,
              'Impossible d’enregistrer votre justificatif pour le moment. Aucune donnée n’a été perdue : vérifiez votre connexion et réessayez.',
              'Could not save your proof right now. Nothing was lost: please check your connection and try again.'
            ),
          };
        }

        const savedEvidence = {
          id: String(saved.id),
          profileSkillId: resolvedSkillId,
          evidenceType,
          storagePath: finalStoragePath,
          description: desc,
          reviewStatus: 'pending' as const,
          createdAt: saved.created_at ? String(saved.created_at) : now,
        };

        setUser((prev) => ({
          ...prev,
          skills: prev.skills.map((s) =>
            s.id === resolvedSkillId || s.id === skillId
              ? {
                  ...s,
                  id: resolvedSkillId,
                  skillId: resolvedCatalogId ?? s.skillId,
                  name: options?.overrideName ?? s.name,
                  skillType: options?.overrideSkillType ?? s.skillType,
                  evidences: [savedEvidence, ...s.evidences],
                  updatedAt: now,
                }
              : s
          ),
        }));
      } else {
        const tempEvId = `ev-${Date.now()}`;
        setUser((prev) => ({
          ...prev,
          skills: prev.skills.map((s) => {
            if (s.id !== resolvedSkillId && s.id !== skillId) return s;
            const newEvidence = {
              id: tempEvId,
              profileSkillId: resolvedSkillId,
              evidenceType,
              storagePath: finalStoragePath,
              description: desc,
              reviewStatus: 'pending' as const,
              createdAt: now,
            };
            return {
              ...s,
              evidences: [newEvidence, ...s.evidences],
              updatedAt: now,
            };
          }),
        }));
      }

      showToast(
        lang === 'fr'
          ? 'Justificatif enregistré de façon confidentielle pour vérification'
          : 'Proof saved confidentially for verification'
      );
      return { ok: true };
    },
    [isRealSession, lang, showToast, user.id, user.profileId, user.skills]
  );

  const respondToSkillProposal = useCallback(
    (
      skillId: string,
      evidenceId: string | null,
      proposal: SkillCorrectionProposal,
      decision: 'accept' | 'dismiss'
    ) => {
      const now = new Date().toISOString();
      const targetSkill = user.skills.find((s) => s.id === skillId);
      const nextStatus = decision === 'accept' ? 'accepted' : 'dismissed';
      const updatedProposal: SkillCorrectionProposal = { ...proposal, status: nextStatus };

      setUser((prev) => ({
        ...prev,
        skills: prev.skills.map((s) => {
          if (s.id !== skillId) return s;
          const nextDismissedKey =
            proposal.source === 'coherence' && decision === 'dismiss'
              ? buildCoherenceKey(
                  s,
                  proposal.suggestedName,
                  proposal.suggestedSkillType ?? s.skillType
                )
              : undefined;

          const updatedEvidences = s.evidences.map((ev) => {
            if (evidenceId && ev.id !== evidenceId) return ev;
            if (!evidenceId && !ev.correctionProposal) return ev;
            const serialized = serializeEvidenceReviewComment(ev.humanNote, updatedProposal);
            return {
              ...ev,
              reviewComment: serialized ?? undefined,
              correctionProposal: updatedProposal,
            };
          });

          if (decision === 'accept') {
            return {
              ...s,
              name: proposal.suggestedName || s.name,
              skillId: proposal.suggestedSkillId ?? s.skillId,
              categoryId: proposal.suggestedCategoryId ?? s.categoryId,
              skillType: proposal.suggestedSkillType ?? s.skillType,
              verificationLevel: proposal.suggestedVerificationLevel ?? s.verificationLevel,
              evidences: updatedEvidences,
              updatedAt: now,
            };
          }

          return {
            ...s,
            dismissedCoherenceKey: nextDismissedKey ?? s.dismissedCoherenceKey,
            evidences: updatedEvidences,
            updatedAt: now,
          };
        }),
      }));

      if (isRealSession) {
        if (decision === 'accept') {
          void updateProfileSkillDetailsInSupabase(skillId, {
            skillId: proposal.suggestedSkillId,
            verificationLevel: proposal.suggestedVerificationLevel,
          });
        }
        if (evidenceId && targetSkill) {
          const ev = targetSkill.evidences.find((item) => item.id === evidenceId);
          const serialized = serializeEvidenceReviewComment(ev?.humanNote, updatedProposal);
          void updateEvidenceReviewCommentInSupabase(evidenceId, serialized);
        }
      }

      showToast(
        decision === 'accept'
          ? lang === 'fr'
            ? 'Proposition appliquée selon votre validation'
            : 'Suggested adjustment applied with your approval'
          : lang === 'fr'
            ? 'Votre choix initial a été conservé'
            : 'Your original skill choice was kept'
      );
    },
    [isRealSession, lang, showToast, user.skills]
  );

  const removeUserSkill = useCallback(
    (skillId: string) => {
      setUser((prev) => ({
        ...prev,
        skills: prev.skills.filter((s) => s.id !== skillId),
      }));
      if (isRealSession && supabase) {
        void supabase.from('profile_skills').delete().eq('id', skillId);
      }
    },
    [isRealSession]
  );

  const addUserExperience = useCallback(
    (exp: Omit<AnonymousExperience, 'id'>) => {
      const tempId = `u-exp-${Date.now()}`;
      const newExp: AnonymousExperience = {
        ...exp,
        id: tempId,
        profileId: user.profileId,
        createdAt: new Date().toISOString(),
      };
      setUser((prev) => ({ ...prev, experiences: [...prev.experiences, newExp] }));
      if (isRealSession && user.profileId) {
        void insertExperienceInSupabase(user.profileId, exp).then((realId) => {
          if (realId) {
            setUser((prev) => ({
              ...prev,
              experiences: prev.experiences.map((e) =>
                e.id === tempId ? { ...e, id: realId } : e
              ),
            }));
          }
        });
      }
      showToast(lang === 'fr' ? 'Expérience anonymisée ajoutée' : 'Anonymized experience added');
    },
    [isRealSession, lang, showToast, user.profileId]
  );

  const removeUserExperience = useCallback(
    (expId: string) => {
      setUser((prev) => ({
        ...prev,
        experiences: prev.experiences.filter((e) => e.id !== expId),
      }));
      if (isRealSession && supabase) {
        void supabase.from('anonymous_experiences').delete().eq('id', expId);
      }
    },
    [isRealSession]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (isRealSession) {
        await verifyAndUpdateAuthPassword(user.email, currentPassword, newPassword);
      }
      showToast(
        lang === 'fr'
          ? 'Mot de passe mis à jour avec succès'
          : 'Password updated successfully'
      );
    },
    [isRealSession, lang, showToast, user.email]
  );

  const signUpWithSupabase = useCallback(
    async (email: string, password: string) => {
      setRememberMePreference(rememberMe);
      authSubmitInFlightRef.current = true;
      try {
        const res = await signUpWithEmail(email, password);
        if (res.session && res.user) {
          const hydrated = await hydrateFromSupabase(
            res.user.id,
            res.user.email ?? email.trim()
          );
          return {
            needsEmailConfirmation: false,
            hasAnonymousProfile: Boolean(hydrated?.hasAnonymousProfile),
          };
        }
        setUser((prev) => ({
          ...prev,
          id: res.user?.id ?? prev.id,
          email: email.trim(),
          isAuthenticated: false,
          privateProfile: {
            ...prev.privateProfile,
            userId: res.user?.id ?? prev.privateProfile.userId,
            contactEmail: prev.privateProfile.contactEmail || email.trim(),
          },
        }));
        return {
          needsEmailConfirmation: res.needsEmailConfirmation,
          hasAnonymousProfile: false,
        };
      } finally {
        authSubmitInFlightRef.current = false;
      }
    },
    [hydrateFromSupabase, rememberMe]
  );

  const resendConfirmationEmail = useCallback(async (email: string) => {
    await resendSignupConfirmationEmail(email);
  }, []);

  const signInWithSupabase = useCallback(
    async (email: string, password: string) => {
      setRememberMePreference(rememberMe);
      authSubmitInFlightRef.current = true;
      try {
        const data = await signInWithEmail(email, password);
        if (!data.user) {
          throw new Error('AUTH_USER_MISSING');
        }
        const hydrated = await hydrateFromSupabase(
          data.user.id,
          data.user.email ?? email.trim()
        );
        if (!hydrated) {
          throw new Error('PROFILE_HYDRATION_FAILED');
        }
        return { hasAnonymousProfile: hydrated.hasAnonymousProfile };
      } finally {
        authSubmitInFlightRef.current = false;
      }
    },
    [hydrateFromSupabase, rememberMe]
  );

  const syncOnboardingToSupabase = useCallback(
    async (
      overrides?: Partial<UserAccount>
    ): Promise<{
      ok: boolean;
      reason?: 'pseudonym_taken' | 'session_missing' | 'rls_denied' | 'fk_missing' | 'unknown';
      error?: string;
    }> => {
      if (!supabase) return { ok: true };

      const sessionCheck = await verifyAndRefreshSupabaseSession();
      if (!sessionCheck.ok) {
        return {
          ok: false,
          reason: 'session_missing',
          error:
            lang === 'fr'
              ? 'Votre session n’est plus active ou a expiré. Veuillez vous reconnecter pour finaliser votre profil.'
              : 'Your session is no longer active or has expired. Please sign in again to complete your profile.',
        };
      }

      const activeUserId = sessionCheck.user.id;
      const activeEmail =
        overrides?.email || sessionCheck.user.email || user.email || '';

      const targetUser: UserAccount = {
        ...user,
        ...overrides,
        id: activeUserId,
        email: activeEmail,
        isAuthenticated: true,
        privateProfile: {
          ...user.privateProfile,
          ...(overrides?.privateProfile ?? {}),
          userId: activeUserId,
          contactEmail: user.privateProfile.contactEmail || activeEmail,
        },
      };

      const privRes = await upsertPrivateProfile(targetUser.privateProfile);
      if (!privRes.ok && privRes.error) {
        const privErr = privRes.error as { code?: string; status?: number };
        console.warn('[Fluckero][Supabase] private_profiles upsert warning', {
          code: privErr.code,
          status: privErr.status,
        });
      }

      const profRes = await upsertAnonymousProfileWithResult(targetUser);
      if (!profRes.profileId) {
        if (profRes.reason === 'session_missing') {
          return {
            ok: false,
            reason: 'session_missing',
            error:
              lang === 'fr'
                ? 'Votre session n’est plus active ou a expiré. Veuillez vous reconnecter pour finaliser votre profil.'
                : 'Your session is no longer active or has expired. Please sign in again to complete your profile.',
          };
        }
        if (profRes.reason === 'pseudonym_taken') {
          return {
            ok: false,
            reason: 'pseudonym_taken',
            error:
              lang === 'fr'
                ? 'Ce pseudonyme vient d’être pris par un autre membre. Modifiez-le à l’étape précédente.'
                : 'This pseudonym was just taken by another member. Please update it in the previous step.',
          };
        }
        if (profRes.reason === 'rls_denied' || profRes.reason === 'fk_missing') {
          return {
            ok: false,
            reason: profRes.reason,
            error:
              lang === 'fr'
                ? 'Votre session est bien active, mais les permissions de la base Supabase (RLS ou droits SQL) bloquent la création du profil anonyme. Exécutez le script supabase/seed_and_security.sql mis à jour dans votre SQL Editor Supabase puis réessayez.'
                : 'Your session is active, but Supabase database permissions (RLS or SQL grants) blocked saving your anonymous profile. Run the updated supabase/seed_and_security.sql script in your Supabase SQL Editor and try again.',
          };
        }
        return {
          ok: false,
          reason: 'unknown',
          error: localizeGenericError(
            profRes.error,
            lang,
            'Impossible d’enregistrer votre profil anonyme sur le serveur. Réessayez.',
            'Unable to save your anonymous profile to the server. Please try again.'
          ),
        };
      }

      const profileId = profRes.profileId;

      await upsertNotificationPreferences({
        ...targetUser.notificationPreferences,
        userId: activeUserId,
      });

      const syncedSkills: ProfileSkill[] = [];
      for (const sk of targetUser.skills) {
        const res = await insertProfileSkillWithResult(
          profileId,
          sk.name,
          sk.skillId,
          sk.verificationLevel,
          sk.skillType,
          sk.categoryId ?? 2
        );
        syncedSkills.push({
          ...sk,
          id: res.id ?? sk.id,
          skillId: res.skillId ?? sk.skillId,
          profileId,
        });
      }

      hydratedUserIdRef.current = activeUserId;
      setIsRealSession(true);
      setUser((prev) => ({
        ...prev,
        ...targetUser,
        id: activeUserId,
        profileId,
        isAuthenticated: true,
        skills: syncedSkills.length > 0 ? syncedSkills : prev.skills,
        privacy: {
          ...prev.privacy,
          profileId,
        },
        notificationPreferences: {
          ...prev.notificationPreferences,
          userId: activeUserId,
        },
      }));

      void fetchPublicBoardData().then((publicData) => {
        if (publicData) {
          applyPublicBoard(publicData, activeUserId);
        }
      });

      return { ok: true };
    },
    [applyPublicBoard, lang, user]
  );

  const loadRevealedProfileForMember = useCallback(
    async (memberId: string) => {
      if (!isRealSession) return;
      const target = liveMembers.find((m) => m.id === memberId);
      if (!target?.userId) return;
      const revealed = await fetchRevealedPrivateProfile(target.userId);
      if (!revealed) return;
      setLiveMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                privateProfile: {
                  userId: revealed.user_id,
                  fullName: revealed.full_name ?? '',
                  professionalRole: revealed.professional_role ?? '',
                  organization: revealed.organization ?? '',
                  contactEmail: revealed.contact_email ?? '',
                  city: revealed.city ?? '',
                  country: revealed.country ?? '',
                },
              }
            : m
        )
      );
    },
    [isRealSession, liveMembers]
  );

  const completeAuth = useCallback((email?: string) => {
    const previewPref = readSharedProfilePreferences('preview');
    setUser((prev) => ({
      ...prev,
      isAuthenticated: true,
      email: email || prev.email,
      avatarUrl: prev.avatarUrl ?? (previewPref?.avatarUrl || undefined),
    }));
  }, []);

  const signOut = useCallback(() => {
    hydratedUserIdRef.current = null;
    void signOutSession();
    setIsRealSession(false);
    setUser(createEmptyUserAccount());
    setRoute('welcome');
    setHistory([]);
  }, []);

  const deleteAccount = useCallback(() => {
    if (isRealSession && user.id) {
      void deactivateOwnAccountInSupabase(user.id, user.profileId);
    }
    hydratedUserIdRef.current = null;
    void signOutSession();
    setIsRealSession(false);
    setUser(createEmptyUserAccount());
    setBookmarkedIds([]);
    setFollowedQuestionIds([]);
    setConversations([]);
    setDiscussionRequests([]);
    setRevealRequests([]);
    setNotifications([]);
    setBlockedMemberIds([]);
    setReports([]);
    setModerationActions([]);
    setAdminSkillQueue([]);
    setRoute('welcome');
    showToast(
      lang === 'fr'
        ? 'Votre compte et vos données personnelles ont été désactivés.'
        : 'Your account and personal data have been deactivated.'
    );
  }, [isRealSession, lang, showToast, user.id, user.profileId]);

  const toggleBookmark = useCallback(
    (contributionId: string) => {
      const exists = bookmarkedIds.includes(contributionId);
      setBookmarkedIds((prev) =>
        exists ? prev.filter((id) => id !== contributionId) : [...prev, contributionId]
      );
      if (isRealSession) {
        void toggleBookmarkInSupabase(contributionId, user.profileId, !exists);
      }
      showToast(exists ? t('removedFromFavorites') : t('savedToArchive'));
    },
    [bookmarkedIds, isRealSession, showToast, t, user.profileId]
  );

  const toggleFollowQuestion = useCallback(
    (questionId: string) => {
      const exists = followedQuestionIds.includes(questionId);
      setFollowedQuestionIds((prev) =>
        exists ? prev.filter((id) => id !== questionId) : [...prev, questionId]
      );
      if (isRealSession) {
        void toggleFollowQuestionInSupabase(questionId, user.profileId, !exists);
      }
      showToast(
        exists
          ? lang === 'fr'
            ? 'Discussion retirée des suivis'
            : 'Unfollowed discussion'
          : lang === 'fr'
            ? 'Discussion suivie dans Archive'
            : 'Thread followed in Archive'
      );
    },
    [followedQuestionIds, isRealSession, lang, showToast, user.profileId]
  );

  const toggleReaction = useCallback(
    (contributionId: string) => {
      const target = contributions.find((c) => c.id === contributionId);
      const hasReacted = Boolean(target?.reactionProfileIds.includes(user.profileId));
      setContributions((prev) =>
        prev.map((c) => {
          if (c.id !== contributionId) return c;
          return {
            ...c,
            reactionProfileIds: hasReacted
              ? c.reactionProfileIds.filter((id) => id !== user.profileId)
              : [...c.reactionProfileIds, user.profileId],
          };
        })
      );
      if (isRealSession) {
        void toggleReactionInSupabase(contributionId, user.profileId, !hasReacted);
      }
    },
    [contributions, isRealSession, user.profileId]
  );

  const publishAnswer = useCallback(
    (content: string, questionId = dailyQuestion.id) => {
      const trimmed = content.trim();
      if (!trimmed || !questionId) return;
      const targetQuestion =
        questionId === dailyQuestion.id
          ? dailyQuestion
          : pastQuestions.find((q) => q.id === questionId) ?? dailyQuestion;

      const tempId = `contrib-user-${Date.now()}`;
      const newContrib: Contribution = {
        id: tempId,
        questionId: targetQuestion.id,
        profileId: user.profileId,
        questionTitle: targetQuestion.question,
        questionTitleEn: targetQuestion.questionEn,
        questionDomain: targetQuestion.domain,
        authorPseudonym: user.pseudonym,
        authorDomain: user.skills[0]?.name ?? user.domain,
        authorAvatar: user.avatarUrl,
        authorInitials: user.initials,
        verificationBadge: user.skills[0]?.verificationLevel ?? 'declared',
        content: trimmed,
        isHighlighted: false,
        moderationStatus: 'visible',
        createdAt: lang === 'fr' ? "À l'instant" : 'Just now',
        comments: [],
        reactionProfileIds: [],
      };
      setContributions((prev) => [newContrib, ...prev]);
      if (isRealSession) {
        void createContributionInSupabase(targetQuestion.id, user.profileId, trimmed).then(
          (realId) => {
            if (realId) {
              setContributions((prev) =>
                prev.map((c) => (c.id === tempId ? { ...c, id: realId } : c))
              );
            }
          }
        );
      }
      showToast(lang === 'fr' ? 'Réponse publiée sous pseudonyme' : 'Reply published pseudonymously');
    },
    [
      dailyQuestion,
      isRealSession,
      lang,
      pastQuestions,
      showToast,
      user.avatarUrl,
      user.domain,
      user.initials,
      user.profileId,
      user.pseudonym,
      user.skills,
    ]
  );

  const addComment = useCallback(
    (contributionId: string, content: string, parentCommentId: string | null = null) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const tempId = `com-${Date.now()}`;
      setContributions((prev) =>
        prev.map((c) =>
          c.id === contributionId
            ? {
                ...c,
                comments: [
                  ...c.comments,
                  {
                    id: tempId,
                    contributionId,
                    profileId: user.profileId,
                    parentCommentId,
                    authorPseudonym: user.pseudonym,
                    authorAvatar: user.avatarUrl,
                    authorInitials: user.initials,
                    content: trimmed,
                    moderationStatus: 'visible',
                    createdAt: lang === 'fr' ? "À l'instant" : 'Just now',
                  },
                ],
              }
            : c
        )
      );
      if (isRealSession) {
        void createCommentInSupabase(contributionId, user.profileId, trimmed, parentCommentId).then(
          (realId) => {
            if (realId) {
              setContributions((prev) =>
                prev.map((c) =>
                  c.id === contributionId
                    ? {
                        ...c,
                        comments: c.comments.map((cm) =>
                          cm.id === tempId ? { ...cm, id: realId } : cm
                        ),
                      }
                    : c
                )
              );
            }
          }
        );
      }
      showToast(lang === 'fr' ? 'Commentaire publié' : 'Comment posted');
    },
    [isRealSession, lang, showToast, user.avatarUrl, user.initials, user.profileId, user.pseudonym]
  );

  const markConversationRead = useCallback(
    (conversationId: string) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                unreadCount: 0,
                participants: c.participants.map((p) =>
                  p.profileId === user.profileId
                    ? { ...p, lastReadAt: new Date().toISOString() }
                    : p
                ),
              }
            : c
        )
      );
      if (isRealSession) {
        void markConversationReadInSupabase(conversationId, user.profileId);
      }
    },
    [isRealSession, user.profileId]
  );

  const sendMessage = useCallback(
    (conversationId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const nowLabel = lang === 'fr' ? "À l'instant" : 'Just now';
      const tempMsgId = `msg-${Date.now()}`;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                lastTimestamp: nowLabel,
                messages: [
                  ...c.messages,
                  {
                    id: tempMsgId,
                    conversationId,
                    senderProfileId: user.profileId,
                    content: trimmed,
                    createdAt: nowLabel,
                  },
                ],
              }
            : c
        )
      );
      if (isRealSession) {
        void sendMessageInSupabase(conversationId, user.profileId, trimmed).then((realId) => {
          if (realId) {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === conversationId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === tempMsgId ? { ...m, id: realId } : m
                      ),
                    }
                  : c
              )
            );
          }
        });
      }
    },
    [isRealSession, lang, user.profileId]
  );

  const startOrOpenConversation = useCallback(
    (memberId: string, introMessage?: string) => {
      const existing = conversations.find((c) => c.memberId === memberId);
      if (existing) {
        return existing.id;
      }
      const newId = `conv-${memberId}-${Date.now()}`;
      const nowLabel = lang === 'fr' ? "À l'instant" : 'Just now';
      const newConv: Conversation = {
        id: newId,
        conversationType: 'direct',
        memberId,
        unreadCount: 0,
        lastTimestamp: nowLabel,
        participants: [
          {
            id: `cp-me-${Date.now()}`,
            conversationId: newId,
            profileId: user.profileId,
            participantRole: 'member',
            joinedAt: nowLabel,
          },
          {
            id: `cp-peer-${Date.now()}`,
            conversationId: newId,
            profileId: memberId,
            participantRole: 'member',
            joinedAt: nowLabel,
          },
        ],
        messages: introMessage
          ? [
              {
                id: `msg-${Date.now()}`,
                conversationId: newId,
                senderProfileId: user.profileId,
                content: introMessage,
                createdAt: nowLabel,
              },
            ]
          : [],
      };
      setConversations((prev) => [newConv, ...prev]);
      return newId;
    },
    [conversations, lang, user.profileId]
  );

  const sendDiscussionRequest = useCallback(
    (memberId: string, introMessage: string) => {
      const existingConv = conversations.find((c) => c.memberId === memberId);
      if (existingConv) {
        setSelectedConversationId(existingConv.id);
        setRoute('conversation');
        return;
      }
      const messageText =
        introMessage.trim() ||
        (lang === 'fr'
          ? 'Bonjour, vos contributions m’intéressent beaucoup. Souhaiteriez-vous échanger ?'
          : 'Hello, I enjoyed your contributions. Would you like to connect?');
      const tempReqId = `req-${Date.now()}`;
      const newReq: DiscussionRequest = {
        id: tempReqId,
        senderProfileId: user.profileId,
        receiverProfileId: memberId,
        introMessage: messageText,
        status: 'pending',
        createdAt: lang === 'fr' ? "À l'instant" : 'Just now',
      };
      setDiscussionRequests((prev) => [newReq, ...prev]);
      if (isRealSession) {
        void createDiscussionRequestInSupabase(user.profileId, memberId, messageText).then(
          (realId) => {
            if (realId) {
              setDiscussionRequests((prev) =>
                prev.map((r) => (r.id === tempReqId ? { ...r, id: realId } : r))
              );
            }
          }
        );
      }
      showToast(
        lang === 'fr'
          ? 'Demande de discussion envoyée sous pseudonyme'
          : 'Discussion request sent pseudonymously'
      );
    },
    [conversations, isRealSession, lang, showToast, user.profileId]
  );

  const cancelDiscussionRequest = useCallback(
    (requestId: string) => {
      setDiscussionRequests((prev) =>
        prev.map((r) =>
          r.id === requestId ? { ...r, status: 'cancelled', respondedAt: new Date().toISOString() } : r
        )
      );
      if (isRealSession) {
        void updateDiscussionRequestStatusInSupabase(requestId, 'cancelled');
      }
      showToast(lang === 'fr' ? 'Demande annulée' : 'Request cancelled');
    },
    [isRealSession, lang, showToast]
  );

  const respondToDiscussionRequest = useCallback(
    (requestId: string, accept: boolean) => {
      const target = discussionRequests.find((r) => r.id === requestId);
      const nowLabel = lang === 'fr' ? "À l'instant" : 'Just now';
      setDiscussionRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status: accept ? 'accepted' : 'rejected', respondedAt: nowLabel }
            : r
        )
      );
      if (accept && target) {
        const memberId =
          target.senderProfileId === user.profileId
            ? target.receiverProfileId
            : target.senderProfileId;
        const convExists = conversations.find((c) => c.memberId === memberId);
        const tempConvId = `conv-${memberId}-${Date.now()}`;
        if (!convExists) {
          const newConv: Conversation = {
            id: tempConvId,
            conversationType: 'direct',
            memberId,
            unreadCount: 0,
            lastTimestamp: nowLabel,
            participants: [
              {
                id: `cp-me-${Date.now()}`,
                conversationId: tempConvId,
                profileId: user.profileId,
                participantRole: 'member',
                joinedAt: nowLabel,
              },
              {
                id: `cp-peer-${Date.now()}`,
                conversationId: tempConvId,
                profileId: memberId,
                participantRole: 'member',
                joinedAt: nowLabel,
              },
            ],
            messages: [
              {
                id: `msg-${Date.now()}`,
                conversationId: tempConvId,
                senderProfileId: memberId,
                content: target.introMessage,
                createdAt: target.createdAt,
              },
            ],
          };
          setConversations((prev) => [newConv, ...prev]);
        }
        if (isRealSession) {
          void acceptDiscussionRequestInSupabase(requestId).then((realConvId) => {
            if (realConvId && !convExists) {
              setConversations((prev) =>
                prev.map((c) => (c.id === tempConvId ? { ...c, id: realConvId } : c))
              );
            }
          });
        }
        showToast(
          lang === 'fr'
            ? 'Demande acceptée. La conversation est ouverte sous pseudonyme.'
            : 'Request accepted. Private chat opened pseudonymously.'
        );
      } else {
        if (isRealSession) {
          void updateDiscussionRequestStatusInSupabase(requestId, 'rejected');
        }
        showToast(lang === 'fr' ? 'Demande refusée.' : 'Request declined.');
      }
    },
    [conversations, discussionRequests, isRealSession, lang, showToast, user.profileId]
  );

  const sendRevealRequest = useCallback(
    (memberId: string, sharedFields?: RevealSharedFields) => {
      const convId =
        conversations.find((c) => c.memberId === memberId)?.id ?? `conv-${memberId}`;
      const existing = revealRequests.find(
        (r) =>
          r.status !== 'revoked' &&
          r.status !== 'cancelled' &&
          r.status !== 'rejected' &&
          ((r.requesterProfileId === user.profileId && r.recipientProfileId === memberId) ||
            (r.requesterProfileId === memberId && r.recipientProfileId === user.profileId))
      );
      const nowLabel = lang === 'fr' ? "À l'instant" : 'Just now';

      if (existing) {
        if (existing.status === 'pending' && existing.recipientProfileId === user.profileId) {
          const chosen = sharedFields ?? user.privacy.revealFields;
          setRevealRequests((prev) =>
            prev.map((r) =>
              r.id === existing.id
                ? {
                    ...r,
                    status: 'accepted',
                    respondedAt: nowLabel,
                    consents: [
                      ...r.consents,
                      {
                        id: `rc-${Date.now()}`,
                        revealRequestId: existing.id,
                        profileId: user.profileId,
                        sharedFields: chosen,
                        consentedAt: nowLabel,
                      },
                    ],
                  }
                : r
            )
          );
          if (isRealSession) {
            void respondRevealInSupabase(existing.id, user.profileId, true, chosen).then(() =>
              loadRevealedProfileForMember(memberId)
            );
          }
          showToast(
            lang === 'fr'
              ? 'Reveal mutuel confirmé ! Identités désormais accessibles.'
              : 'Mutual Reveal confirmed! Identities are now accessible.'
          );
        } else {
          showToast(
            lang === 'fr'
              ? 'Une demande de Reveal est déjà en cours avec ce membre.'
              : 'A Reveal request is already active with this member.'
          );
        }
        return;
      }

      const reqId = `rev-${Date.now()}`;
      const chosenFields = sharedFields ?? user.privacy.revealFields;
      const req: RevealRequest = {
        id: reqId,
        conversationId: convId,
        requesterProfileId: user.profileId,
        recipientProfileId: memberId,
        status: 'pending',
        consents: [
          {
            id: `rc-${Date.now()}`,
            revealRequestId: reqId,
            profileId: user.profileId,
            sharedFields: chosenFields,
            consentedAt: nowLabel,
          },
        ],
        createdAt: nowLabel,
      };
      setRevealRequests((prev) => [req, ...prev]);
      if (isRealSession) {
        void insertRevealRequestAndConsent(convId, user.profileId, memberId, chosenFields).then(
          (created) => {
            if (created?.id) {
              setRevealRequests((prev) =>
                prev.map((r) => (r.id === reqId ? { ...r, id: String(created.id) } : r))
              );
            }
          }
        );
      }
      showToast(
        lang === 'fr'
          ? 'Demande de Reveal envoyée. Aucune info partagée avant acceptation.'
          : 'Reveal request sent. Nothing is shared until accepted.'
      );
    },
    [
      conversations,
      isRealSession,
      lang,
      loadRevealedProfileForMember,
      revealRequests,
      showToast,
      user.privacy.revealFields,
      user.profileId,
    ]
  );

  const respondToRevealRequest = useCallback(
    (requestId: string, accept: boolean, sharedFields?: RevealSharedFields) => {
      const nowLabel = lang === 'fr' ? "À l'instant" : 'Just now';
      const chosenFields = sharedFields ?? user.privacy.revealFields;
      const targetReq = revealRequests.find((r) => r.id === requestId);
      setRevealRequests((prev) =>
        prev.map((r) => {
          if (r.id !== requestId) return r;
          const nextConsents = accept
            ? [
                ...r.consents.filter((c) => c.profileId !== user.profileId),
                {
                  id: `rc-${Date.now()}`,
                  revealRequestId: r.id,
                  profileId: user.profileId,
                  sharedFields: chosenFields,
                  consentedAt: nowLabel,
                },
              ]
            : r.consents;
          return {
            ...r,
            status: accept ? 'accepted' : 'rejected',
            respondedAt: nowLabel,
            consents: nextConsents,
          };
        })
      );
      if (isRealSession) {
        void respondRevealInSupabase(requestId, user.profileId, accept, chosenFields).then(() => {
          if (accept && targetReq) {
            const peerId =
              targetReq.requesterProfileId === user.profileId
                ? targetReq.recipientProfileId
                : targetReq.requesterProfileId;
            void loadRevealedProfileForMember(peerId);
          }
        });
      }
      showToast(
        accept
          ? lang === 'fr'
            ? 'Reveal accepté. Vos informations autorisées sont partagées.'
            : 'Reveal accepted. Authorized details are now shared.'
          : lang === 'fr'
            ? 'Reveal refusé. Votre identité reste entièrement protégée.'
            : 'Reveal declined. Your identity remains fully protected.'
      );
    },
    [
      isRealSession,
      lang,
      loadRevealedProfileForMember,
      revealRequests,
      showToast,
      user.privacy.revealFields,
      user.profileId,
    ]
  );

  const revokeRevealRequest = useCallback(
    (requestId: string) => {
      const nowLabel = lang === 'fr' ? "À l'instant" : 'Just now';
      const targetReq = revealRequests.find((r) => r.id === requestId);
      setRevealRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'revoked',
                respondedAt: nowLabel,
                consents: r.consents.map((c) =>
                  c.profileId === user.profileId ? { ...c, revokedAt: nowLabel } : c
                ),
              }
            : r
        )
      );
      if (isRealSession) {
        void revokeRevealInSupabase(requestId, user.profileId);
        if (targetReq) {
          const peerId =
            targetReq.requesterProfileId === user.profileId
              ? targetReq.recipientProfileId
              : targetReq.requesterProfileId;
          setLiveMembers((prev) =>
            prev.map((m) =>
              m.id === peerId
                ? {
                    ...m,
                    privateProfile: {
                      ...m.privateProfile,
                      fullName: '',
                      professionalRole: '',
                      organization: '',
                      contactEmail: '',
                      city: '',
                      country: '',
                    },
                  }
                : m
            )
          );
        }
      }
      showToast(
        lang === 'fr'
          ? 'Reveal révoqué. Votre identité réelle est de nouveau masquée.'
          : 'Reveal revoked. Your real identity is hidden again.'
      );
    },
    [isRealSession, lang, revealRequests, showToast, user.profileId]
  );

  const isRevealedWith = useCallback(
    (memberId: string) => {
      return revealRequests.some(
        (r) =>
          r.status === 'accepted' &&
          ((r.requesterProfileId === user.profileId && r.recipientProfileId === memberId) ||
            (r.requesterProfileId === memberId && r.recipientProfileId === user.profileId))
      );
    },
    [revealRequests, user.profileId]
  );

  const blockMember = useCallback(
    (memberId: string) => {
      setBlockedMemberIds((prev) => (prev.includes(memberId) ? prev : [...prev, memberId]));
      if (isRealSession) {
        void toggleBlockInSupabase(user.profileId, memberId, true);
      }
      showToast(
        lang === 'fr'
          ? 'Membre bloqué. Ses messages sont masqués.'
          : 'Member blocked. Messages hidden.'
      );
      setRoute('messagerie');
    },
    [isRealSession, lang, showToast, user.profileId]
  );

  const unblockMember = useCallback(
    (memberId: string) => {
      setBlockedMemberIds((prev) => prev.filter((id) => id !== memberId));
      if (isRealSession) {
        void toggleBlockInSupabase(user.profileId, memberId, false);
      }
      showToast(lang === 'fr' ? 'Membre débloqué' : 'Member unblocked');
    },
    [isRealSession, lang, showToast, user.profileId]
  );

  const reportContent = useCallback(
    (
      reason: string,
      target?: { type: ReportTargetType; id: string; label: string; description?: string }
    ) => {
      const targetType = target?.type ?? 'profile';
      const targetId = target?.id ?? 'unknown';
      const tempId = `rep-${Date.now()}`;
      const item: ReportItem = {
        id: tempId,
        reporterProfileId: user.profileId,
        targetType,
        targetId,
        targetLabel: target?.label ?? reason,
        reason,
        description: target?.description,
        status: 'pending',
        createdAt: lang === 'fr' ? "À l'instant" : 'Just now',
      };
      setReports((prev) => [item, ...prev]);
      if (isRealSession) {
        void createReportInSupabase(
          user.profileId,
          targetType,
          targetId,
          reason,
          target?.description
        ).then((realId) => {
          if (realId) {
            setReports((prev) => prev.map((r) => (r.id === tempId ? { ...r, id: realId } : r)));
          }
        });
      }
      showToast(
        lang === 'fr'
          ? `Signalement enregistré (${reason}). Merci pour votre vigilance.`
          : `Report submitted (${reason}). Thank you.`
      );
    },
    [isRealSession, lang, showToast, user.profileId]
  );

  const resolveReport = useCallback(
    (reportId: string, actionType: ModerationActionType, reason?: string) => {
      const target = reports.find((r) => r.id === reportId);
      const nowLabel = lang === 'fr' ? "À l'instant" : 'Just now';
      const nextReportStatus = actionType === 'no_action' ? 'dismissed' : 'resolved';

      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, status: nextReportStatus, reviewedAt: nowLabel } : r
        )
      );

      if (target) {
        const modAction: ModerationAction = {
          id: `mod-${Date.now()}`,
          reportId: target.id,
          moderatorUserId: user.id,
          targetType: target.targetType,
          targetId: target.targetId,
          actionType,
          reason: reason ?? target.reason,
          createdAt: nowLabel,
        };
        setModerationActions((prev) => [modAction, ...prev]);

        if (isRealSession) {
          void resolveReportInSupabase(
            reportId,
            user.id,
            target.targetType,
            target.targetId,
            actionType,
            reason ?? target.reason
          );
        }

        if (
          (actionType === 'content_hidden' || actionType === 'content_removed') &&
          target.targetType === 'contribution'
        ) {
          const nextModStatus = actionType === 'content_hidden' ? 'hidden' : 'removed';
          setContributions((prev) =>
            prev.map((c) =>
              c.id === target.targetId ? { ...c, moderationStatus: nextModStatus } : c
            )
          );
        }

        if (
          (actionType === 'account_suspended' || actionType === 'account_banned') &&
          (target.targetType === 'profile' || target.targetType === 'conversation')
        ) {
          setBlockedMemberIds((prev) =>
            prev.includes(target.targetId) ? prev : [...prev, target.targetId]
          );
        }
      }

      showToast(lang === 'fr' ? 'Action de modération enregistrée' : 'Moderation action recorded');
    },
    [isRealSession, lang, reports, showToast, user.id]
  );

  const adminReviewSkillEvidence = useCallback(
    (
      skillId: string,
      evidenceId: string | null,
      decision: EvidenceReviewStatus,
      reviewComment?: string,
      targetUserId?: string
    ) => {
      const queueItem = adminSkillQueue.find((q) => q.profileSkillId === skillId);
      const targetSkill = queueItem?.skill ?? user.skills.find((s) => s.id === skillId);
      const recipientUserId = targetUserId ?? queueItem?.memberUserId ?? user.id;
      const nowLabel = new Date().toISOString();

      const applyEvidenceUpdate = (s: ProfileSkill): ProfileSkill => {
        if (s.id !== skillId) return s;
        const updatedEvidences = s.evidences.map((ev) =>
          evidenceId === null || ev.id === evidenceId
            ? {
                ...ev,
                reviewStatus: decision,
                reviewedBy: user.id,
                reviewedAt: nowLabel,
                reviewComment,
                humanNote: reviewComment,
              }
            : ev
        );
        return {
          ...s,
          verificationLevel: decision === 'approved' ? 'justified' : s.verificationLevel,
          evidences: updatedEvidences,
          updatedAt: nowLabel,
        };
      };

      setUser((prev) => ({
        ...prev,
        skills: prev.skills.map(applyEvidenceUpdate),
      }));
      setAdminSkillQueue((prev) =>
        prev.map((q) =>
          q.profileSkillId === skillId ? { ...q, skill: applyEvidenceUpdate(q.skill) } : q
        )
      );

      if (isRealSession) {
        void reviewSkillEvidenceInSupabase(skillId, evidenceId, user.id, decision, reviewComment);
      }

      if (targetSkill) {
        const title =
          decision === 'approved'
            ? `Justificatif validé : ${targetSkill.name}`
            : `Justificatif refusé : ${targetSkill.name}`;
        const body =
          decision === 'approved'
            ? `Votre compétence « ${targetSkill.name} » est désormais Justifiée.`
            : reviewComment?.trim()
              ? `Votre justificatif pour « ${targetSkill.name} » nécessite un complément : ${reviewComment.trim()}`
              : `Votre justificatif pour « ${targetSkill.name} » nécessite un complément.`;

        if (recipientUserId === user.id && user.notificationPreferences.verification) {
          const notif: NotificationItem = {
            id: `notif-ev-${Date.now()}`,
            userId: user.id,
            notificationType: 'verification',
            title,
            titleEn:
              decision === 'approved'
                ? `Proof approved: ${targetSkill.name}`
                : `Proof rejected: ${targetSkill.name}`,
            body,
            bodyEn:
              decision === 'approved'
                ? `Your skill "${targetSkill.name}" is now Verified.`
                : reviewComment?.trim()
                  ? `Your proof for "${targetSkill.name}" needs revision: ${reviewComment.trim()}`
                  : `Your proof for "${targetSkill.name}" requires additional details.`,
            data: { targetRoute: 'mon-compte' },
            isRead: false,
            createdAt: lang === 'fr' ? "À l'instant" : 'Just now',
          };
          setNotifications((prev) => [notif, ...prev]);
        }

        if (isRealSession && recipientUserId) {
          void createNotificationInSupabase(recipientUserId, 'verification', title, body, {
            targetRoute: 'mon-compte',
          });
        }
      }

      showToast(
        decision === 'approved'
          ? lang === 'fr'
            ? 'Justificatif approuvé · Compétence Justifiée'
            : 'Proof approved · Skill Verified'
          : lang === 'fr'
            ? 'Complément demandé au membre'
            : 'Revision requested from member'
      );
    },
    [adminSkillQueue, isRealSession, lang, showToast, user.id, user.notificationPreferences.verification, user.skills]
  );

  const adminProposeSkillCorrection = useCallback(
    (
      skillId: string,
      evidenceId: string | null,
      proposalInput: {
        suggestedName: string;
        suggestedSkillId?: number;
        suggestedCategoryId?: number;
        suggestedSkillType?: SkillType;
        suggestedVerificationLevel?: VerificationLevel;
        reason: string;
      },
      targetUserId?: string
    ) => {
      const queueItem = adminSkillQueue.find((q) => q.profileSkillId === skillId);
      const targetSkill = queueItem?.skill ?? user.skills.find((s) => s.id === skillId);
      const recipientUserId = targetUserId ?? queueItem?.memberUserId ?? user.id;
      const nowLabel = new Date().toISOString();

      const proposal: SkillCorrectionProposal = {
        source: 'moderator',
        suggestedName: proposalInput.suggestedName,
        suggestedSkillId: proposalInput.suggestedSkillId,
        suggestedCategoryId: proposalInput.suggestedCategoryId,
        suggestedSkillType: proposalInput.suggestedSkillType,
        suggestedVerificationLevel: proposalInput.suggestedVerificationLevel,
        reason: proposalInput.reason,
        proposedBy: user.pseudonym || 'Modération',
        proposedAt: nowLabel,
        status: 'pending',
      };

      const serialized = serializeEvidenceReviewComment(proposalInput.reason, proposal);

      const applyProposal = (s: ProfileSkill): ProfileSkill => {
        if (s.id !== skillId) return s;
        const targetEvId = evidenceId ?? s.evidences[0]?.id ?? null;
        if (s.evidences.length === 0) {
          return {
            ...s,
            evidences: [
              {
                id: `ev-prop-${Date.now()}`,
                profileSkillId: skillId,
                evidenceType: 'other',
                storagePath: 'review/proposal',
                description: proposalInput.reason,
                reviewStatus: 'pending',
                reviewedBy: user.id,
                reviewedAt: nowLabel,
                reviewComment: serialized ?? undefined,
                humanNote: proposalInput.reason,
                correctionProposal: proposal,
                createdAt: nowLabel,
              },
            ],
            updatedAt: nowLabel,
          };
        }
        return {
          ...s,
          evidences: s.evidences.map((ev) =>
            ev.id === targetEvId
              ? {
                  ...ev,
                  reviewStatus: 'pending',
                  reviewedBy: user.id,
                  reviewedAt: nowLabel,
                  reviewComment: serialized ?? undefined,
                  humanNote: proposalInput.reason,
                  correctionProposal: proposal,
                }
              : ev
          ),
          updatedAt: nowLabel,
        };
      };

      setUser((prev) => ({ ...prev, skills: prev.skills.map(applyProposal) }));
      setAdminSkillQueue((prev) =>
        prev.map((q) => (q.profileSkillId === skillId ? { ...q, skill: applyProposal(q.skill) } : q))
      );

      if (isRealSession) {
        const targetEvId = evidenceId ?? targetSkill?.evidences[0]?.id ?? null;
        if (targetEvId) {
          void reviewSkillEvidenceInSupabase(
            skillId,
            targetEvId,
            user.id,
            'pending',
            serialized ?? undefined
          );
        }
      }

      if (targetSkill) {
        const title = `Proposition d’ajustement : ${targetSkill.name}`;
        const body = `Suite à la vérification, nous vous proposons « ${proposalInput.suggestedName} ». Vous gardez la décision finale dans Mon Compte.`;
        if (recipientUserId === user.id && user.notificationPreferences.verification) {
          setNotifications((prev) => [
            {
              id: `notif-prop-${Date.now()}`,
              userId: user.id,
              notificationType: 'verification',
              title,
              titleEn: `Suggested adjustment: ${targetSkill.name}`,
              body,
              bodyEn: `Following verification, we suggest "${proposalInput.suggestedName}". You have the final decision in My Account.`,
              data: { targetRoute: 'mon-compte' },
              isRead: false,
              createdAt: lang === 'fr' ? "À l'instant" : 'Just now',
            },
            ...prev,
          ]);
        }
        if (isRealSession && recipientUserId) {
          void createNotificationInSupabase(recipientUserId, 'verification', title, body, {
            targetRoute: 'mon-compte',
          });
        }
      }

      showToast(
        lang === 'fr'
          ? 'Proposition envoyée au membre (sa validation reste requise)'
          : 'Correction proposed to member (their approval remains final)'
      );
    },
    [
      adminSkillQueue,
      isRealSession,
      lang,
      showToast,
      user.id,
      user.notificationPreferences.verification,
      user.pseudonym,
      user.skills,
    ]
  );

  const adminUpdateSkillStatus = useCallback(
    (skillId: string, level: VerificationLevel, targetUserId?: string) => {
      const queueItem = adminSkillQueue.find((q) => q.profileSkillId === skillId);
      const targetSkill = queueItem?.skill ?? user.skills.find((s) => s.id === skillId);
      const recipientUserId = targetUserId ?? queueItem?.memberUserId ?? user.id;
      const nowLabel = new Date().toISOString();

      const applyLevel = (s: ProfileSkill): ProfileSkill =>
        s.id === skillId
          ? {
              ...s,
              verificationLevel: level,
              evidences:
                level === 'justified' || level === 'evaluated'
                  ? s.evidences.map((ev) =>
                      ev.reviewStatus === 'pending'
                        ? { ...ev, reviewStatus: 'approved', reviewedBy: user.id, reviewedAt: nowLabel }
                        : ev
                    )
                  : s.evidences,
              updatedAt: nowLabel,
            }
          : s;

      setUser((prev) => ({ ...prev, skills: prev.skills.map(applyLevel) }));
      setAdminSkillQueue((prev) =>
        prev.map((q) => (q.profileSkillId === skillId ? { ...q, skill: applyLevel(q.skill) } : q))
      );

      if (isRealSession) {
        void updateSkillVerificationInSupabase(skillId, level);
      }

      if (targetSkill) {
        const levelLabelFr =
          level === 'evaluated' ? 'Évaluée' : level === 'justified' ? 'Justifiée' : 'Déclarée';
        const levelLabelEn =
          level === 'evaluated' ? 'Evaluated' : level === 'justified' ? 'Verified' : 'Declared';
        const title = `Vérification mise à jour : ${targetSkill.name}`;
        const body = `Votre compétence « ${targetSkill.name} » est désormais au statut ${levelLabelFr}.`;
        if (recipientUserId === user.id && user.notificationPreferences.verification) {
          const notif: NotificationItem = {
            id: `notif-verif-${Date.now()}`,
            userId: user.id,
            notificationType: 'verification',
            title,
            titleEn: `Verification updated: ${targetSkill.name}`,
            body,
            bodyEn: `Your skill "${targetSkill.name}" is now marked as ${levelLabelEn}.`,
            data: { targetRoute: 'mon-compte' },
            isRead: false,
            createdAt: lang === 'fr' ? "À l'instant" : 'Just now',
          };
          setNotifications((prev) => [notif, ...prev]);
        }

        if (isRealSession && recipientUserId) {
          void createNotificationInSupabase(recipientUserId, 'verification', title, body, {
            targetRoute: 'mon-compte',
          });
        }
      }

      showToast(
        lang === 'fr'
          ? 'Statut de compétence mis à jour & notification envoyée'
          : 'Skill status updated & notification sent'
      );
    },
    [adminSkillQueue, isRealSession, lang, showToast, user.id, user.notificationPreferences.verification, user.skills]
  );

  const toggleContributionHighlight = useCallback(
    (contributionId: string) => {
      const target = contributions.find((c) => c.id === contributionId);
      const nextHighlighted = !target?.isHighlighted;
      setContributions((prev) =>
        prev.map((c) =>
          c.id === contributionId ? { ...c, isHighlighted: nextHighlighted } : c
        )
      );
      if (isRealSession) {
        void toggleContributionHighlightInSupabase(contributionId, nextHighlighted);
      }
      showToast(
        lang === 'fr' ? 'Mise en avant éditoriale actualisée' : 'Editorial highlight updated'
      );
    },
    [contributions, isRealSession, lang, showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (isRealSession && supabase && user.id) {
      void supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id);
    }
  }, [isRealSession, user.id]);

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      if (isRealSession && supabase && user.id) {
        void supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', id)
          .eq('user_id', user.id);
      }
    },
    [isRealSession, user.id]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const unreadMessagesCount = useMemo(
    () =>
      conversations
        .filter((c) => !blockedMemberIds.includes(c.memberId))
        .reduce((acc, c) => acc + c.unreadCount, 0),
    [blockedMemberIds, conversations]
  );

  const pendingDiscussionRequestsCount = useMemo(
    () =>
      discussionRequests.filter(
        (r) => r.receiverProfileId === user.profileId && r.status === 'pending'
      ).length,
    [discussionRequests, user.profileId]
  );

  const pendingRevealRequestsCount = useMemo(
    () =>
      revealRequests.filter(
        (r) => r.recipientProfileId === user.profileId && r.status === 'pending'
      ).length,
    [revealRequests, user.profileId]
  );

  const visibleMembers = useMemo(
    () =>
      liveMembers.filter(
        (m) => m.visibility === 'public' && !blockedMemberIds.includes(m.id)
      ),
    [blockedMemberIds, liveMembers]
  );

  const visibleContributions = useMemo(
    () =>
      contributions.filter(
        (c) =>
          c.moderationStatus === 'visible' && !blockedMemberIds.includes(c.profileId)
      ),
    [blockedMemberIds, contributions]
  );

  const value: AppContextValue = {
    lang,
    setLang,
    theme,
    setTheme,
    toggleTheme,
    t,
    route,
    selectedMemberId,
    selectedConversationId,
    selectedContributionId,
    selectedRequestId,
    navigate,
    resetToRoute,
    goBack,
    catalogs,
    publicDataLoading,
    refreshAppData,
    dailyQuestion,
    updateDailyQuestion,
    user,
    updateUser,
    saveAvatarSelection,
    updatePrivacy,
    updateNotificationPreferences,
    addUserSkill,
    updateUserSkill,
    submitSkillProof,
    respondToSkillProposal,
    removeUserSkill,
    addUserExperience,
    removeUserExperience,
    changePassword,
    completeAuth,
    isSupabaseEnabled: isSupabaseConfigured,
    isRealSession,
    authLoading,
    rememberMe,
    setRememberMe,
    signUpWithSupabase,
    resendConfirmationEmail,
    signInWithSupabase,
    syncOnboardingToSupabase,
    loadRevealedProfileForMember,
    signOut,
    deleteAccount,
    members: visibleMembers,
    allMembers: liveMembers,
    pastQuestions,
    editorialTopics,
    blockedMemberIds,
    blockMember,
    unblockMember,
    reports,
    moderationActions,
    adminSkillQueue,
    reportContent,
    resolveReport,
    adminReviewSkillEvidence,
    adminProposeSkillCorrection,
    adminUpdateSkillStatus,
    toggleContributionHighlight,
    contributions: visibleContributions,
    bookmarkedIds,
    followedQuestionIds,
    toggleBookmark,
    toggleFollowQuestion,
    toggleReaction,
    publishAnswer,
    addComment,
    conversations: conversations.filter((c) => !blockedMemberIds.includes(c.memberId)),
    sendMessage,
    markConversationRead,
    startOrOpenConversation,
    discussionRequests,
    respondToDiscussionRequest,
    sendDiscussionRequest,
    cancelDiscussionRequest,
    revealRequests,
    sendRevealRequest,
    respondToRevealRequest,
    revokeRevealRequest,
    isRevealedWith,
    notifications,
    unreadNotificationsCount,
    unreadMessagesCount,
    pendingDiscussionRequestsCount,
    pendingRevealRequestsCount,
    markAllNotificationsRead,
    markNotificationRead,
    pushPlatformInfo,
    pushPermission,
    isPromptingPush,
    softPushDismissed,
    pushPromptOpen,
    setPushPromptOpen,
    dismissPushPrompt,
    requestPushPermission,
    sendTestPushNotification,
    toastMessage,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
