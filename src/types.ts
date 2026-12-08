export type Language = 'fr' | 'en';
export type AppTheme = 'light' | 'dark';

// ============================================================
// ENUMS ALIGNED WITH SUPABASE CHECK CONSTRAINTS
// ============================================================

export type AccountStatus = 'active' | 'suspended' | 'disabled';
export type ProfileVisibility = 'public' | 'private';
export type SkillType = 'technical' | 'functional' | 'domain';
export type VerificationLevel = 'declared' | 'justified' | 'evaluated';
export type EvidenceType = 'portfolio' | 'diploma' | 'certificate' | 'experience' | 'other';
export type EvidenceReviewStatus = 'pending' | 'approved' | 'rejected';
export type AssessmentStatus = 'pending' | 'in_progress' | 'completed' | 'failed';
export type EditorialStatus = 'draft' | 'published' | 'archived';
export type ModerationStatus = 'visible' | 'hidden' | 'removed';
export type DiscussionRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';
export type ConversationType = 'direct' | 'group';
export type ParticipantRole = 'member' | 'admin';
export type RevealRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'revoked';
export type ReportTargetType = 'profile' | 'contribution' | 'comment' | 'conversation' | 'message';
export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';
export type ModerationActionType =
  | 'content_hidden'
  | 'content_removed'
  | 'warning'
  | 'account_suspended'
  | 'account_banned'
  | 'no_action';
export type NotificationType =
  | 'question'
  | 'comment'
  | 'discussion_request'
  | 'message'
  | 'reveal'
  | 'verification'
  | 'system';
export type PlatformRoleName = 'admin' | 'moderator';

export type AppRoute =
  | 'welcome'
  | 'concept'
  | 'inscription'
  | 'login'
  | 'pseudonyme'
  | 'personnalisation'
  | 'intentions'
  | 'confirmation'
  | 'home'
  | 'archive'
  | 'cercle'
  | 'profil'
  | 'messagerie'
  | 'demande-discussion'
  | 'conversation'
  | 'mon-compte'
  | 'admin';

// ============================================================
// 1. COMPTES ET IDENTITES (user_accounts, private_profiles, anonymous_profiles, profile_privacy_settings)
// ============================================================

/** Maps to public.private_profiles */
export interface PrivateProfile {
  userId: string;
  fullName: string;
  professionalRole: string;
  organization: string;
  contactEmail: string;
  city: string;
  country: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Maps to public.profile_privacy_settings + client reveal field defaults */
export interface ProfilePrivacySettings {
  profileId: string;
  showExperiences: boolean;
  showInterests: boolean;
  showMemberSince: boolean;
  revealFields: RevealSharedFields;
  updatedAt?: string;
}

export interface RevealSharedFields {
  fullName: boolean;
  role: boolean;
  organization: boolean;
  email: boolean;
  city?: boolean;
  country?: boolean;
}

// ============================================================
// 3. COMPETENCES ET VERIFICATION (skills, profile_skills, skill_evidences, skill_assessments)
// ============================================================

export type ProposalStatus = 'pending' | 'accepted' | 'dismissed';

export interface SkillCorrectionProposal {
  source: 'moderator' | 'coherence';
  suggestedName: string;
  suggestedSkillId?: number;
  suggestedCategoryId?: number;
  suggestedSkillType?: SkillType;
  suggestedVerificationLevel?: VerificationLevel;
  reason: string;
  proposedBy?: string;
  proposedAt: string;
  status: ProposalStatus;
}

/** Maps to public.skill_evidences */
export interface SkillEvidence {
  id: string;
  profileSkillId: string;
  evidenceType: EvidenceType;
  storagePath: string;
  description: string;
  reviewStatus: EvidenceReviewStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComment?: string;
  humanNote?: string;
  correctionProposal?: SkillCorrectionProposal;
  createdAt: string;
}

/** Maps to public.skill_assessments */
export interface SkillAssessment {
  id: string;
  profileSkillId: string;
  assessmentType: string;
  description?: string;
  score?: number;
  status: AssessmentStatus;
  evaluatedBy?: string;
  evaluatedAt?: string;
  createdAt: string;
}

/** Maps to public.profile_skills joined with public.skills */
export interface ProfileSkill {
  id: string;
  profileId?: string;
  skillId?: number;
  categoryId?: number;
  name: string;
  nameEn?: string;
  skillType: SkillType;
  description: string;
  descriptionEn?: string;
  verificationLevel: VerificationLevel;
  evidences: SkillEvidence[];
  assessments?: SkillAssessment[];
  dismissedCoherenceKey?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminSkillReviewItem {
  profileSkillId: string;
  profileId: string;
  memberUserId?: string;
  memberPseudonym: string;
  skill: ProfileSkill;
}

// ============================================================
// 4. EXPERIENCES ANONYMES (anonymous_experiences)
// ============================================================

/** Maps to public.anonymous_experiences */
export interface AnonymousExperience {
  id: string;
  profileId?: string;
  title: string;
  titleEn?: string;
  organizationLabel?: string;
  organizationLabelEn?: string;
  description: string;
  descriptionEn?: string;
  startDate?: string;
  endDate?: string;
  isCurrent: boolean;
  durationLabel?: string;
  durationLabelEn?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ============================================================
// PROFIL ANONYME MEMBRE (anonymous_profiles + relations)
// ============================================================

/** Maps to public.anonymous_profiles with joined domains/sectors/skills/experiences/interests */
export interface AnonymousProfile {
  id: string;
  userId?: string;
  pseudonym: string;
  initials: string;
  avatarUrl?: string;
  tagline: string;
  taglineEn: string;
  bio: string;
  bioEn: string;
  domain: string;
  domainEn: string;
  sector: string;
  sectorEn: string;
  category: 'ia' | 'produit' | 'architecture' | 'strategie';
  yearsExperience: number;
  visibility: ProfileVisibility;
  memberSince: string;
  skills: ProfileSkill[];
  experiences: AnonymousExperience[];
  interests: string[];
  interestsEn: string[];
  privateProfile: PrivateProfile;
  createdAt?: string;
  updatedAt?: string;
}

// ============================================================
// 5. QUESTIONS ET CONTENUS EDITORIAUX (daily_questions, editorial_topics)
// ============================================================

/** Maps to public.daily_questions */
export interface DailyQuestion {
  id: string;
  publicationDate: string;
  dateLabel: string;
  dateLabelEn: string;
  domain: string;
  domainEn: string;
  question: string;
  questionEn: string;
  prompt: string;
  promptEn: string;
  status: EditorialStatus;
  publishedAt?: string;
  baseResponseCount: number;
}

/** Maps to public.editorial_topics */
export interface EditorialTopic {
  id: string;
  domain: string;
  domainEn: string;
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  fullText: string;
  fullTextEn: string;
  readTimeMinutes: number;
  status: EditorialStatus;
  publishedAt?: string;
  discussionContributionId?: string;
}

// ============================================================
// 6. CONTRIBUTIONS, COMMENTAIRES ET ENGAGEMENT
// ============================================================

/** Maps to public.contribution_comments */
export interface ContributionComment {
  id: string;
  contributionId: string;
  profileId: string;
  parentCommentId: string | null;
  authorPseudonym: string;
  authorAvatar?: string;
  authorInitials: string;
  content: string;
  moderationStatus: ModerationStatus;
  createdAt: string;
  updatedAt?: string;
}

/** Maps to public.contribution_reactions */
export interface ContributionReaction {
  id: string;
  contributionId: string;
  profileId: string;
  reactionType: string;
  createdAt: string;
}

/** Maps to public.contributions */
export interface Contribution {
  id: string;
  questionId: string;
  profileId: string;
  questionTitle: string;
  questionTitleEn?: string;
  questionDomain: string;
  authorPseudonym: string;
  authorDomain: string;
  authorAvatar?: string;
  authorInitials: string;
  verificationBadge: VerificationLevel;
  content: string;
  isHighlighted: boolean;
  moderationStatus: ModerationStatus;
  createdAt: string;
  updatedAt?: string;
  comments: ContributionComment[];
  reactionProfileIds: string[];
}

// ============================================================
// 7. DEMANDES DE DISCUSSION ET CONVERSATIONS
// ============================================================

/** Maps to public.discussion_requests */
export interface DiscussionRequest {
  id: string;
  senderProfileId: string;
  receiverProfileId: string;
  introMessage: string;
  status: DiscussionRequestStatus;
  createdAt: string;
  respondedAt?: string;
}

/** Maps to public.conversation_participants */
export interface ConversationParticipant {
  id: string;
  conversationId: string;
  profileId: string;
  participantRole: ParticipantRole;
  joinedAt: string;
  lastReadAt?: string;
}

/** Maps to public.messages */
export interface ChatMessage {
  id: string;
  conversationId: string;
  senderProfileId: string;
  content: string;
  createdAt: string;
  editedAt?: string;
  deletedAt?: string;
  isNewDivider?: boolean;
}

/** Maps to public.conversations */
export interface Conversation {
  id: string;
  conversationType: ConversationType;
  participants: ConversationParticipant[];
  memberId: string; // direct peer profile_id convenience reference
  unreadCount: number;
  lastTimestamp: string;
  messages: ChatMessage[];
  createdAt?: string;
  updatedAt?: string;
}

// ============================================================
// 8. REVEAL ET CONSENTEMENT MUTUEL (reveal_requests, reveal_consents)
// ============================================================

/** Maps to public.reveal_consents */
export interface RevealConsent {
  id: string;
  revealRequestId: string;
  profileId: string;
  sharedFields: RevealSharedFields;
  consentedAt: string;
  revokedAt?: string;
}

/** Maps to public.reveal_requests */
export interface RevealRequest {
  id: string;
  conversationId: string;
  requesterProfileId: string;
  recipientProfileId: string;
  status: RevealRequestStatus;
  consents: RevealConsent[];
  createdAt: string;
  respondedAt?: string;
}

// ============================================================
// 9. BLOCAGE ET SIGNALEMENTS (blocks, reports, moderation_actions)
// ============================================================

/** Maps to public.blocks */
export interface BlockRecord {
  id: string;
  blockerProfileId: string;
  blockedProfileId: string;
  createdAt: string;
}

/** Maps to public.reports */
export interface ReportItem {
  id: string;
  reporterProfileId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  description?: string;
  status: ReportStatus;
  createdAt: string;
  reviewedAt?: string;
}

/** Maps to public.moderation_actions */
export interface ModerationAction {
  id: string;
  reportId?: string;
  moderatorUserId: string;
  targetType: ReportTargetType;
  targetId: string;
  actionType: ModerationActionType;
  reason?: string;
  createdAt: string;
}

// ============================================================
// 10. NOTIFICATIONS ET PREFERENCES (notifications, notification_preferences)
// ============================================================

/** Maps to public.notifications */
export interface NotificationItem {
  id: string;
  userId: string;
  notificationType: NotificationType;
  title: string;
  titleEn: string;
  body: string;
  bodyEn: string;
  data: {
    targetRoute?: AppRoute;
    targetId?: string;
  };
  isRead: boolean;
  createdAt: string;
}

/** Maps to public.notification_preferences */
export interface NotificationPreferences {
  userId: string;
  dailyQuestion: boolean;
  replies: boolean;
  messages: boolean;
  reveal: boolean;
  verification: boolean;
  updatedAt?: string;
}

// ============================================================
// 11. COMPTE UTILISATEUR COMPLET (user_accounts + profile + settings + roles)
// ============================================================

export interface UserAccount {
  id: string;
  profileId: string;
  isAuthenticated: boolean;
  accountStatus: AccountStatus;
  email: string;
  pseudonym: string;
  initials: string;
  avatarUrl?: string;
  tagline: string;
  bio: string;
  domain: string;
  sector: string;
  category: 'ia' | 'produit' | 'architecture' | 'strategie';
  yearsExperience: number;
  visibility: ProfileVisibility;
  roles: PlatformRoleName[];
  skills: ProfileSkill[];
  domains: string[];
  sectors: string[];
  intentions: string[];
  experiences: AnonymousExperience[];
  interests: string[];
  privateProfile: PrivateProfile;
  privacy: ProfilePrivacySettings;
  notificationPreferences: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}
