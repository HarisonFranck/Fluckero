import { clearAllAuthTokens, supabase } from './supabase';
import {
  DomainCatalogItem,
  IntentionCatalogItem,
  SectorCatalogItem,
  SkillCatalogItem,
  SkillCategoryCatalogItem,
} from '../data/catalog';
import { parseEvidenceReviewComment } from './skillVerification';
import {
  AdminSkillReviewItem,
  AnonymousExperience,
  AnonymousProfile,
  Contribution,
  ContributionComment,
  Conversation,
  DailyQuestion,
  DiscussionRequest,
  EditorialTopic,
  EvidenceReviewStatus,
  EvidenceType,
  ModerationAction,
  ModerationActionType,
  NotificationItem,
  NotificationPreferences,
  PlatformRoleName,
  PrivateProfile,
  ProfilePrivacySettings,
  ProfileSkill,
  ReportItem,
  ReportTargetType,
  RevealRequest,
  RevealSharedFields,
  UserAccount,
  VerificationLevel,
} from '../types';

export interface RevealedProfileRow {
  user_id: string;
  reveal_request_id: string;
  full_name: string | null;
  professional_role: string | null;
  organization: string | null;
  contact_email: string | null;
  city: string | null;
  country: string | null;
}

function makeInitials(pseudonym: string): string {
  const clean = pseudonym.trim() || 'FL';
  const digits = clean.replace(/[^0-9]/g, '');
  const letters = clean.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  if (digits) {
    return `${(letters[0] || clean[0] || 'A').toUpperCase()}${digits[0]}`;
  }
  return clean.slice(0, 2).toUpperCase();
}

function formatDateRangeLabel(startDate?: string | null, endDate?: string | null, isCurrent?: boolean): string {
  if (!startDate) return isCurrent ? 'En cours' : 'Expérience';
  const startYear = startDate.slice(0, 4);
  if (isCurrent) return `${startYear} – Aujourd'hui`;
  if (endDate) return `${startYear} – ${endDate.slice(0, 4)}`;
  return startYear;
}

export async function signUpWithEmail(email: string, password: string) {
  if (!supabase) throw new Error('Supabase non configuré');
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  return {
    user: data.user,
    session: data.session,
    needsEmailConfirmation: Boolean(data.user && !data.session),
  };
}

export async function resendSignupConfirmationEmail(email: string) {
  if (!supabase) throw new Error('Supabase non configuré');
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error('Supabase non configuré');
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOutSession() {
  try {
    if (supabase) {
      await supabase.auth.signOut({ scope: 'local' });
    }
  } finally {
    clearAllAuthTokens();
  }
}

export async function updateAuthPassword(newPassword: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function verifyAndUpdateAuthPassword(
  email: string,
  currentPassword: string,
  newPassword: string
) {
  if (!supabase) return;
  const cleanEmail = email.trim();
  if (cleanEmail) {
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: currentPassword,
    });
    if (verifyError) throw verifyError;
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

/**
 * Calls the SECURITY DEFINER RPC `get_revealed_profile(target_user_id)`
 * which strictly checks active accepted status + BOTH active reveal_consents
 * and returns ONLY explicitly consented private fields.
 */
export async function fetchRevealedPrivateProfile(
  targetUserId: string
): Promise<RevealedProfileRow | null> {
  if (!supabase || !targetUserId) return null;
  const { data, error } = await supabase.rpc('get_revealed_profile', {
    target_user_id: targetUserId,
  });
  if (error) {
    return null;
  }
  const rows = (Array.isArray(data) ? data : data ? [data] : []) as RevealedProfileRow[];
  return rows[0] ?? null;
}

export async function verifyAndRefreshSupabaseSession() {
  if (!supabase) {
    return { ok: false as const, error: new Error('Supabase non configuré') };
  }

  let { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  let session = sessionData.session;

  const expiresSoon =
    typeof session?.expires_at === 'number' &&
    session.expires_at * 1000 < Date.now() + 90_000;

  if (!session?.access_token || expiresSoon) {
    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshed.session?.access_token) {
      session = refreshed.session;
      sessionError = null;
    } else if (!session?.access_token) {
      return {
        ok: false as const,
        error: refreshError ?? sessionError ?? new Error('AUTH_SESSION_MISSING'),
      };
    }
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user?.id) {
    const { data: retryRefresh, error: retryErr } = await supabase.auth.refreshSession();
    if (retryRefresh.session?.access_token && retryRefresh.user?.id) {
      return { ok: true as const, user: retryRefresh.user };
    }
    return {
      ok: false as const,
      error: retryErr ?? userError ?? sessionError ?? new Error('AUTH_SESSION_INVALID'),
    };
  }

  return { ok: true as const, user: userData.user };
}

export async function ensureUserAccountExists(userId: string): Promise<{
  ok: boolean;
  reason?: 'permission' | 'unknown';
  error?: unknown;
}> {
  if (!supabase || !isUuid(userId)) {
    return { ok: false, reason: 'unknown', error: new Error('Invalid user identifier') };
  }
  const { data: existing, error: selectError } = await supabase
    .from('user_accounts')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (existing?.id) return { ok: true };

  const { error: insertError } = await supabase.from('user_accounts').insert({
    id: userId,
    account_status: 'active',
  });

  if (insertError) {
    const errObj = insertError as { code?: string; message?: string; status?: number };
    const code = String(errObj.code ?? '');
    const status = Number(errObj.status ?? 0);
    const msg = String(errObj.message ?? '').toLowerCase();
    if (code === '23505') {
      return { ok: true };
    }
    console.warn('[Fluckero][Supabase] user_accounts insert failed', {
      code,
      status,
      hasSelectError: Boolean(selectError),
    });
    const isPerm =
      code === '42501' ||
      status === 401 ||
      status === 403 ||
      msg.includes('row-level security') ||
      msg.includes('permission');
    return {
      ok: false,
      reason: isPerm ? 'permission' : 'unknown',
      error: insertError,
    };
  }
  return { ok: true };
}

export async function upsertPrivateProfile(profile: PrivateProfile): Promise<{ ok: boolean; error?: unknown }> {
  if (!supabase || !isUuid(profile.userId)) {
    return { ok: false, error: new Error('Invalid user identifier') };
  }
  await ensureUserAccountExists(profile.userId);
  const { error } = await supabase.from('private_profiles').upsert(
    {
      user_id: profile.userId,
      full_name: profile.fullName || null,
      professional_role: profile.professionalRole || null,
      organization: profile.organization || null,
      contact_email: profile.contactEmail || null,
      city: profile.city || null,
      country: profile.country || 'France',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  return { ok: !error, error };
}

export async function checkPseudonymAvailable(
  pseudonym: string,
  currentUserId?: string
): Promise<boolean> {
  if (!supabase) return true;
  const clean = pseudonym.trim();
  if (clean.length < 3) return false;
  let query = supabase
    .from('anonymous_profiles')
    .select('id, user_id')
    .ilike('pseudonym', clean)
    .limit(1);
  if (currentUserId && isUuid(currentUserId)) {
    query = query.neq('user_id', currentUserId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return !data || data.length === 0;
}

export interface UpsertAnonymousProfileResult {
  profileId: string | null;
  error?: unknown;
  reason?:
    | 'pseudonym_taken'
    | 'session_missing'
    | 'rls_denied'
    | 'fk_missing'
    | 'invalid'
    | 'unknown';
}

function classifyProfileWriteError(
  error: unknown
): 'pseudonym_taken' | 'rls_denied' | 'fk_missing' | 'unknown' {
  const errObj = (error ?? {}) as { code?: string; message?: string; status?: number };
  const code = String(errObj.code ?? '');
  const status = Number(errObj.status ?? 0);
  const msg = String(errObj.message ?? '').toLowerCase();
  if (code === '23505' || msg.includes('duplicate') || msg.includes('pseudonym')) {
    return 'pseudonym_taken';
  }
  if (code === '23503') {
    return 'fk_missing';
  }
  if (
    code === '42501' ||
    status === 401 ||
    status === 403 ||
    msg.includes('row-level security') ||
    msg.includes('permission')
  ) {
    return 'rls_denied';
  }
  return 'unknown';
}

export async function upsertAnonymousProfileWithResult(
  user: UserAccount
): Promise<UpsertAnonymousProfileResult> {
  const cleanPseudo = user.pseudonym.trim();
  if (!supabase || cleanPseudo.length < 3) {
    return { profileId: null, reason: 'invalid', error: new Error('Invalid profile payload') };
  }

  const sessionCheck = await verifyAndRefreshSupabaseSession();
  if (!sessionCheck.ok) {
    return { profileId: null, reason: 'session_missing', error: sessionCheck.error };
  }

  const authUserId = sessionCheck.user.id;
  if (!isUuid(authUserId)) {
    return { profileId: null, reason: 'session_missing', error: new Error('Invalid auth UID') };
  }

  const acctCheck = await ensureUserAccountExists(authUserId);

  const resolvedSector = user.sector.trim() || user.sectors[0]?.trim() || '';
  const resolvedDomain = user.domain.trim() || resolvedSector || 'Général';

  const profilePayload = {
    pseudonym: cleanPseudo,
    avatar_url: user.avatarUrl ?? null,
    tagline: user.tagline ?? '',
    bio: user.bio ?? '',
    domain: resolvedDomain,
    sector: resolvedSector,
    category: user.category || 'produit',
    years_experience: Number.isFinite(user.yearsExperience) ? user.yearsExperience : 0,
    visibility: user.visibility || 'public',
    updated_at: new Date().toISOString(),
  };

  const { data: existingProf, error: lookupError } = await supabase
    .from('anonymous_profiles')
    .select('id')
    .eq('user_id', authUserId)
    .maybeSingle();

  if (lookupError) {
    const errObj = lookupError as { code?: string; status?: number };
    console.warn('[Fluckero][Supabase] anonymous_profiles lookup failed', {
      code: errObj.code,
      status: errObj.status,
    });
    return {
      profileId: null,
      reason: classifyProfileWriteError(lookupError),
      error: lookupError,
    };
  }

  const { data, error } = existingProf?.id
    ? await supabase
        .from('anonymous_profiles')
        .update(profilePayload)
        .eq('id', existingProf.id)
        .eq('user_id', authUserId)
        .select('id')
        .single()
    : await supabase
        .from('anonymous_profiles')
        .insert({
          user_id: authUserId,
          ...profilePayload,
        })
        .select('id')
        .single();

  if (error || !data?.id) {
    const errObj = (error ?? {}) as { code?: string; status?: number; hint?: string };
    console.warn('[Fluckero][Supabase] anonymous_profiles write failed', {
      operation: existingProf?.id ? 'update' : 'insert',
      code: errObj.code,
      status: errObj.status,
      hint: errObj.hint,
      userAccountCheckOk: acctCheck.ok,
    });
    const classified = classifyProfileWriteError(error);
    if (classified === 'fk_missing' && acctCheck.reason === 'permission') {
      return { profileId: null, reason: 'rls_denied', error: acctCheck.error ?? error };
    }
    return { profileId: null, reason: classified, error };
  }

  const profileId = String(data.id);

  // Sync optional profile settings & junction tags safely (never fail the core profile save)
  try {
    await supabase.from('profile_privacy_settings').upsert(
      {
        profile_id: profileId,
        show_experiences: user.privacy.showExperiences,
        show_interests: user.privacy.showInterests,
        show_member_since: user.privacy.showMemberSince,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'profile_id' }
    );
  } catch {
    // Non-blocking
  }

  try {
    const domainNames = Array.from(
      new Set([...(user.domains ?? []), ...(user.domain ? [user.domain] : [])].map((d) => d.trim()).filter(Boolean))
    );
    if (domainNames.length > 0) {
      const [frRes, enRes] = await Promise.all([
        supabase.from('professional_domains').select('id').in('name', domainNames),
        supabase.from('professional_domains').select('id').in('name_en', domainNames),
      ]);
      const ids = Array.from(new Set([...(frRes.data ?? []), ...(enRes.data ?? [])].map((r) => r.id)));
      if (ids.length > 0) {
        await supabase.from('profile_domains').delete().eq('profile_id', profileId);
        await supabase.from('profile_domains').insert(
          ids.map((domain_id) => ({ profile_id: profileId, domain_id }))
        );
      }
    }
  } catch {
    // Non-blocking
  }

  try {
    const sectorNames = Array.from(
      new Set([...(user.sectors ?? []), ...(user.sector ? [user.sector] : [])].map((s) => s.trim()).filter(Boolean))
    );
    if (sectorNames.length > 0) {
      const [frRes, enRes] = await Promise.all([
        supabase.from('sectors').select('id').in('name', sectorNames),
        supabase.from('sectors').select('id').in('name_en', sectorNames),
      ]);
      const ids = Array.from(new Set([...(frRes.data ?? []), ...(enRes.data ?? [])].map((r) => r.id)));
      if (ids.length > 0) {
        await supabase.from('profile_sectors').delete().eq('profile_id', profileId);
        await supabase.from('profile_sectors').insert(
          ids.map((sector_id) => ({ profile_id: profileId, sector_id }))
        );
      }
    }
  } catch {
    // Non-blocking
  }

  try {
    const intentionNames = Array.from(
      new Set((user.intentions ?? []).map((i) => i.trim()).filter(Boolean))
    );
    await supabase.from('profile_intentions').delete().eq('profile_id', profileId);
    if (intentionNames.length > 0) {
      const [frRes, enRes] = await Promise.all([
        supabase.from('intentions').select('id').in('name', intentionNames),
        supabase.from('intentions').select('id').in('name_en', intentionNames),
      ]);
      const ids = Array.from(new Set([...(frRes.data ?? []), ...(enRes.data ?? [])].map((r) => r.id)));
      if (ids.length > 0) {
        await supabase.from('profile_intentions').insert(
          ids.map((intention_id) => ({ profile_id: profileId, intention_id }))
        );
      }
    }
  } catch {
    // Non-blocking
  }

  try {
    const interestNames = Array.from(
      new Set((user.interests ?? []).map((i) => i.trim()).filter(Boolean))
    );
    await supabase.from('profile_interests').delete().eq('profile_id', profileId);
    if (interestNames.length > 0) {
      await supabase
        .from('interests')
        .upsert(interestNames.map((name) => ({ name, name_en: name })), {
          onConflict: 'name',
          ignoreDuplicates: true,
        });
      const { data: interestRows } = await supabase
        .from('interests')
        .select('id, name')
        .in('name', interestNames);
      if (interestRows && interestRows.length > 0) {
        await supabase.from('profile_interests').insert(
          interestRows.map((r) => ({ profile_id: profileId, interest_id: r.id }))
        );
      }
    }
  } catch {
    // Non-blocking
  }

  return { profileId };
}

export async function upsertAnonymousProfile(user: UserAccount): Promise<string | null> {
  const res = await upsertAnonymousProfileWithResult(user);
  return res.profileId;
}

export interface UpdateAvatarResult {
  ok: boolean;
  profileId?: string;
  avatarUrl?: string;
  reason?: 'session_missing' | 'profile_missing' | 'rls_denied' | 'unknown';
  error?: unknown;
}

/**
 * Atomic, lightweight cross-device update of `anonymous_profiles.avatar_url`.
 * Avoids touching tags/junction tables or failing silently during avatar selection.
 */
export async function updateAnonymousAvatarInSupabase(
  userId: string,
  avatarUrl: string | null
): Promise<UpdateAvatarResult> {
  if (!supabase) {
    return { ok: false, reason: 'unknown', error: new Error('Supabase not configured') };
  }

  const sessionCheck = await verifyAndRefreshSupabaseSession();
  if (!sessionCheck.ok) {
    return { ok: false, reason: 'session_missing', error: sessionCheck.error };
  }

  const authUserId = sessionCheck.user.id;
  if (!isUuid(authUserId) || (userId && isUuid(userId) && userId !== authUserId)) {
    return { ok: false, reason: 'session_missing', error: new Error('Session mismatch') };
  }

  const normalized = avatarUrl && avatarUrl.trim() ? avatarUrl.trim() : null;
  const { data, error } = await supabase
    .from('anonymous_profiles')
    .update({
      avatar_url: normalized,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', authUserId)
    .select('id, avatar_url')
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      reason: classifyProfileWriteError(error) === 'rls_denied' ? 'rls_denied' : 'unknown',
      error,
    };
  }

  if (!data?.id) {
    return { ok: false, reason: 'profile_missing' };
  }

  return {
    ok: true,
    profileId: String(data.id),
    avatarUrl: data.avatar_url ? String(data.avatar_url) : undefined,
  };
}

export async function fetchOwnAnonymousAvatarFromSupabase(
  userId: string
): Promise<string | undefined | null> {
  if (!supabase || !isUuid(userId)) return null;
  const { data, error } = await supabase
    .from('anonymous_profiles')
    .select('avatar_url')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return data.avatar_url ? String(data.avatar_url) : undefined;
}

export async function upsertNotificationPreferences(prefs: NotificationPreferences): Promise<void> {
  if (!supabase || !prefs.userId || prefs.userId.startsWith('usr-')) return;
  await supabase.from('notification_preferences').upsert(
    {
      user_id: prefs.userId,
      daily_question: prefs.dailyQuestion,
      replies: prefs.replies,
      messages: prefs.messages,
      reveal: prefs.reveal,
      verification: prefs.verification,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
}

function highestVerificationLevel(skills: ProfileSkill[]): VerificationLevel {
  if (skills.some((s) => s.verificationLevel === 'evaluated')) return 'evaluated';
  if (skills.some((s) => s.verificationLevel === 'justified')) return 'justified';
  return 'declared';
}

export async function fetchCatalogsFromSupabase(): Promise<{
  domains: DomainCatalogItem[];
  sectors: SectorCatalogItem[];
  skillCategories: SkillCategoryCatalogItem[];
  skills: SkillCatalogItem[];
  intentions: IntentionCatalogItem[];
} | null> {
  if (!supabase) return null;
  const [domRes, secRes, catRes, skRes, intRes] = await Promise.all([
    supabase.from('professional_domains').select('id, name, name_en').order('id'),
    supabase.from('sectors').select('id, name, name_en').order('id'),
    supabase.from('skill_categories').select('id, name, name_en').order('id'),
    supabase.from('skills').select('id, category_id, name, name_en, skill_type').order('id'),
    supabase.from('intentions').select('id, name, name_en').order('id'),
  ]);

  const domains: DomainCatalogItem[] = ((domRes.data ?? []) as Array<Record<string, unknown>>).map((d) => ({
    id: Number(d.id),
    fr: String(d.name ?? ''),
    en: String(d.name_en ?? d.name ?? ''),
  }));

  const sectors: SectorCatalogItem[] = ((secRes.data ?? []) as Array<Record<string, unknown>>).map((s) => ({
    id: Number(s.id),
    fr: String(s.name ?? ''),
    en: String(s.name_en ?? s.name ?? ''),
  }));

  const mapCategoryKey = (name: string): 'tech' | 'produit' | 'rh' => {
    const low = name.toLowerCase();
    if (low.includes('rh') || low.includes('hr') || low.includes('strat')) return 'rh';
    if (low.includes('prod') || low.includes('ops')) return 'produit';
    return 'tech';
  };

  const skillCategories: SkillCategoryCatalogItem[] = [
    { id: 0, key: 'all', fr: 'Toutes', en: 'All' },
    ...((catRes.data ?? []) as Array<Record<string, unknown>>).map((c) => {
      const fr = String(c.name ?? '');
      return {
        id: Number(c.id),
        key: mapCategoryKey(fr),
        fr,
        en: String(c.name_en ?? fr),
      };
    }),
  ];

  const catKeyById = new Map<number, 'tech' | 'produit' | 'rh'>();
  for (const c of skillCategories) {
    if (c.key !== 'all') catKeyById.set(c.id, c.key);
  }

  const skills: SkillCatalogItem[] = ((skRes.data ?? []) as Array<Record<string, unknown>>).map((s) => {
    const catId = Number(s.category_id ?? 1);
    return {
      id: Number(s.id),
      categoryId: catId,
      category: catKeyById.get(catId) ?? 'tech',
      fr: String(s.name ?? ''),
      en: String(s.name_en ?? s.name ?? ''),
      skillType: (s.skill_type as SkillCatalogItem['skillType']) ?? 'technical',
    };
  });

  const intentions: IntentionCatalogItem[] = ((intRes.data ?? []) as Array<Record<string, unknown>>).map((i) => ({
    id: Number(i.id),
    fr: String(i.name ?? ''),
    en: String(i.name_en ?? i.name ?? ''),
  }));

  return { domains, sectors, skillCategories, skills, intentions };
}

export async function fetchPublicBoardData() {
  if (!supabase) return null;

  const [questionsRes, topicsRes, profilesRes, contribsRes] = await Promise.all([
    supabase
      .from('daily_questions')
      .select('id, publication_date, domain, domain_en, question, question_en, prompt, prompt_en, status, published_at')
      .in('status', ['published', 'archived'])
      .order('publication_date', { ascending: false }),
    supabase
      .from('editorial_topics')
      .select('id, domain, domain_en, title, title_en, summary, summary_en, full_text, full_text_en, read_time_minutes, status, published_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false }),
    supabase
      .from('anonymous_profiles')
      .select(`
        id, user_id, pseudonym, avatar_url, tagline, bio, domain, sector, category, years_experience, visibility, created_at, updated_at,
        profile_skills (
          id, skill_id, verification_level, created_at, updated_at,
          skills ( id, category_id, name, name_en, description, description_en, skill_type )
        ),
        anonymous_experiences (
          id, profile_id, title, organization_label, description, start_date, end_date, is_current, created_at, updated_at
        ),
        profile_interests (
          interests ( id, name, name_en )
        )
      `)
      .eq('visibility', 'public'),
    supabase
      .from('contributions')
      .select(`
        id, question_id, profile_id, content, is_highlighted, moderation_status, created_at, updated_at,
        anonymous_profiles ( id, pseudonym, avatar_url, domain ),
        daily_questions ( id, question, question_en, domain ),
        contribution_comments (
          id, contribution_id, profile_id, parent_comment_id, content, moderation_status, created_at, updated_at,
          anonymous_profiles ( pseudonym, avatar_url )
        ),
        contribution_reactions ( profile_id )
      `)
      .eq('moderation_status', 'visible')
      .order('created_at', { ascending: false }),
  ]);

  const rawQuestions = (questionsRes.data ?? []) as Array<Record<string, unknown>>;
  const mappedQuestions: DailyQuestion[] = rawQuestions.map((q) => ({
    id: String(q.id),
    publicationDate: String(q.publication_date ?? ''),
    dateLabel: String(q.publication_date ?? ''),
    dateLabelEn: String(q.publication_date ?? ''),
    domain: String(q.domain ?? ''),
    domainEn: String(q.domain_en ?? q.domain ?? ''),
    question: String(q.question ?? ''),
    questionEn: String(q.question_en ?? q.question ?? ''),
    prompt: String(q.prompt ?? ''),
    promptEn: String(q.prompt_en ?? q.prompt ?? ''),
    status: (q.status as DailyQuestion['status']) ?? 'published',
    publishedAt: q.published_at ? String(q.published_at) : undefined,
    baseResponseCount: 0,
  }));

  const rawTopics = (topicsRes.data ?? []) as Array<Record<string, unknown>>;
  const mappedTopics: EditorialTopic[] = rawTopics.map((tp) => ({
    id: String(tp.id),
    domain: String(tp.domain ?? ''),
    domainEn: String(tp.domain_en ?? tp.domain ?? ''),
    title: String(tp.title ?? ''),
    titleEn: String(tp.title_en ?? tp.title ?? ''),
    summary: String(tp.summary ?? ''),
    summaryEn: String(tp.summary_en ?? tp.summary ?? ''),
    fullText: String(tp.full_text ?? ''),
    fullTextEn: String(tp.full_text_en ?? tp.full_text ?? ''),
    readTimeMinutes: Number(tp.read_time_minutes ?? 3),
    status: (tp.status as EditorialTopic['status']) ?? 'published',
    publishedAt: tp.published_at ? String(tp.published_at) : undefined,
  }));

  const rawProfiles = (profilesRes.data ?? []) as Array<Record<string, unknown>>;
  const mappedMembers: AnonymousProfile[] = rawProfiles.map((p) => {
    const pseudo = String(p.pseudonym ?? 'Membre');
    const rawSkills = (p.profile_skills as Array<Record<string, unknown>> | null) ?? [];
    const skills: ProfileSkill[] = rawSkills.map((ps) => {
      const sk = (ps.skills as Record<string, unknown> | null) ?? {};
      const skillName = String(sk.name ?? 'Compétence');
      return {
        id: String(ps.id),
        profileId: String(p.id),
        skillId: typeof ps.skill_id === 'number' ? ps.skill_id : undefined,
        categoryId: typeof sk.category_id === 'number' ? sk.category_id : undefined,
        name: skillName,
        nameEn: sk.name_en ? String(sk.name_en) : skillName,
        skillType: (sk.skill_type as ProfileSkill['skillType']) ?? 'functional',
        description: sk.description ? String(sk.description) : '',
        descriptionEn: sk.description_en ? String(sk.description_en) : undefined,
        verificationLevel: (ps.verification_level as ProfileSkill['verificationLevel']) ?? 'declared',
        evidences: [],
        createdAt: ps.created_at ? String(ps.created_at) : undefined,
      };
    });

    const rawExps = (p.anonymous_experiences as Array<Record<string, unknown>> | null) ?? [];
    const experiences: AnonymousExperience[] = rawExps.map((ex) => ({
      id: String(ex.id),
      profileId: String(p.id),
      title: String(ex.title ?? ''),
      organizationLabel: ex.organization_label ? String(ex.organization_label) : undefined,
      description: String(ex.description ?? ''),
      startDate: ex.start_date ? String(ex.start_date) : undefined,
      endDate: ex.end_date ? String(ex.end_date) : undefined,
      isCurrent: Boolean(ex.is_current),
      durationLabel: formatDateRangeLabel(
        ex.start_date ? String(ex.start_date) : null,
        ex.end_date ? String(ex.end_date) : null,
        Boolean(ex.is_current)
      ),
    }));

    const rawInterests = (p.profile_interests as Array<Record<string, unknown>> | null) ?? [];
    const interests = rawInterests
      .map((pi) => (pi.interests as Record<string, unknown> | null)?.name)
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    const interestsEn = rawInterests
      .map((pi) => {
        const obj = pi.interests as Record<string, unknown> | null;
        return obj?.name_en ?? obj?.name;
      })
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);

    const userId = p.user_id ? String(p.user_id) : '';
    return {
      id: String(p.id),
      userId,
      pseudonym: pseudo,
      initials: makeInitials(pseudo),
      avatarUrl: p.avatar_url ? String(p.avatar_url) : undefined,
      tagline: String(p.tagline ?? ''),
      taglineEn: String(p.tagline ?? ''),
      bio: String(p.bio ?? ''),
      bioEn: String(p.bio ?? ''),
      domain: String(p.domain ?? 'Général'),
      domainEn: String(p.domain ?? 'General'),
      sector: String(p.sector ?? ''),
      sectorEn: String(p.sector ?? ''),
      category: (p.category as AnonymousProfile['category']) ?? 'produit',
      yearsExperience: Number(p.years_experience ?? 0),
      visibility: (p.visibility as AnonymousProfile['visibility']) ?? 'public',
      memberSince: p.created_at ? String(p.created_at).slice(0, 7) : '2026',
      skills,
      experiences,
      interests,
      interestsEn: interestsEn.length > 0 ? interestsEn : interests,
      // Never populated via direct SELECT; hydrated strictly via get_revealed_profile RPC
      privateProfile: {
        userId,
        fullName: '',
        professionalRole: '',
        organization: '',
        contactEmail: '',
        city: '',
        country: '',
      },
    };
  });

  const memberLevelMap = new Map<string, VerificationLevel>();
  for (const m of mappedMembers) {
    memberLevelMap.set(m.id, highestVerificationLevel(m.skills));
  }

  const rawContribs = (contribsRes.data ?? []) as Array<Record<string, unknown>>;
  const mappedContribs: Contribution[] = rawContribs.map((c) => {
    const author = (c.anonymous_profiles as Record<string, unknown> | null) ?? {};
    const q = (c.daily_questions as Record<string, unknown> | null) ?? {};
    const authorPseudo = String(author.pseudonym ?? 'Membre');
    const profileIdStr = String(c.profile_id);
    const rawComments = (c.contribution_comments as Array<Record<string, unknown>> | null) ?? [];
    const comments: ContributionComment[] = rawComments
      .filter((cm) => cm.moderation_status === 'visible')
      .map((cm) => {
        const cmAuthor = (cm.anonymous_profiles as Record<string, unknown> | null) ?? {};
        const cmPseudo = String(cmAuthor.pseudonym ?? 'Membre');
        return {
          id: String(cm.id),
          contributionId: String(c.id),
          profileId: String(cm.profile_id),
          parentCommentId: cm.parent_comment_id ? String(cm.parent_comment_id) : null,
          authorPseudonym: cmPseudo,
          authorAvatar: cmAuthor.avatar_url ? String(cmAuthor.avatar_url) : undefined,
          authorInitials: makeInitials(cmPseudo),
          content: String(cm.content ?? ''),
          moderationStatus: 'visible',
          createdAt: cm.created_at ? String(cm.created_at) : '',
        };
      });

    const rawReactions = (c.contribution_reactions as Array<Record<string, unknown>> | null) ?? [];
    return {
      id: String(c.id),
      questionId: String(c.question_id),
      profileId: profileIdStr,
      questionTitle: String(q.question ?? ''),
      questionTitleEn: q.question_en ? String(q.question_en) : undefined,
      questionDomain: String(q.domain ?? ''),
      authorPseudonym: authorPseudo,
      authorDomain: String(author.domain ?? ''),
      authorAvatar: author.avatar_url ? String(author.avatar_url) : undefined,
      authorInitials: makeInitials(authorPseudo),
      verificationBadge: memberLevelMap.get(profileIdStr) ?? 'declared',
      content: String(c.content ?? ''),
      isHighlighted: Boolean(c.is_highlighted),
      moderationStatus: 'visible',
      createdAt: c.created_at ? String(c.created_at) : '',
      comments,
      reactionProfileIds: rawReactions.map((r) => String(r.profile_id)),
    };
  });

  return {
    questions: mappedQuestions,
    topics: mappedTopics,
    members: mappedMembers,
    contributions: mappedContribs,
  };
}

export async function hydrateAuthenticatedSession(userId: string, email: string) {
  if (!supabase) return null;

  const [accountRes, privateRes, profileRes, notifPrefRes, rolesRes, notifRes] = await Promise.all([
    supabase.from('user_accounts').select('id, account_status, created_at, updated_at').eq('id', userId).maybeSingle(),
    supabase
      .from('private_profiles')
      .select('user_id, full_name, professional_role, organization, contact_email, city, country, created_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('anonymous_profiles')
      .select('id, user_id, pseudonym, avatar_url, tagline, bio, domain, sector, category, years_experience, visibility, created_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('notification_preferences')
      .select('user_id, daily_question, replies, messages, reveal, verification, updated_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase.from('user_roles').select('roles ( name )').eq('user_id', userId),
    supabase
      .from('notifications')
      .select('id, user_id, notification_type, title, body, data, is_read, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  if (profileRes.error) {
    throw profileRes.error;
  }

  const prof = profileRes.data as Record<string, unknown> | null;
  const priv = privateRes.data as Record<string, unknown> | null;
  const acct = accountRes.data as Record<string, unknown> | null;
  const nPref = notifPrefRes.data as Record<string, unknown> | null;

  const roles: PlatformRoleName[] = ((rolesRes.data ?? []) as Array<Record<string, unknown>>)
    .map((r) => (r.roles as Record<string, unknown> | null)?.name as PlatformRoleName | undefined)
    .filter((r): r is PlatformRoleName => r === 'admin' || r === 'moderator');

  const profileId = prof?.id ? String(prof.id) : '';
  const pseudonym = prof?.pseudonym ? String(prof.pseudonym) : '';

  let rawSkills: Array<Record<string, unknown>> = [];
  let rawExps: Array<Record<string, unknown>> = [];
  let rawPrivSettings: Record<string, unknown> | null = null;
  let rawDomains: Array<Record<string, unknown>> = [];
  let rawSectors: Array<Record<string, unknown>> = [];
  let rawIntentions: Array<Record<string, unknown>> = [];
  let rawInterests: Array<Record<string, unknown>> = [];

  if (profileId) {
    const [
      privSettingsRes,
      skillsRes,
      expsRes,
      domainsRes,
      sectorsRes,
      interestsRes,
      intentionsRes,
    ] = await Promise.all([
      supabase
        .from('profile_privacy_settings')
        .select('profile_id, show_experiences, show_interests, show_member_since, updated_at')
        .eq('profile_id', profileId)
        .maybeSingle(),
      supabase
        .from('profile_skills')
        .select(`
          id, skill_id, verification_level, created_at, updated_at,
          skills ( id, category_id, name, name_en, description, description_en, skill_type ),
          skill_evidences ( id, profile_skill_id, evidence_type, storage_path, description, review_status, reviewed_by, reviewed_at, review_comment, created_at )
        `)
        .eq('profile_id', profileId),
      supabase
        .from('anonymous_experiences')
        .select('id, profile_id, title, organization_label, description, start_date, end_date, is_current, created_at, updated_at')
        .eq('profile_id', profileId),
      supabase
        .from('profile_domains')
        .select('professional_domains ( id, name, name_en )')
        .eq('profile_id', profileId),
      supabase
        .from('profile_sectors')
        .select('sectors ( id, name, name_en )')
        .eq('profile_id', profileId),
      supabase
        .from('profile_interests')
        .select('interests ( id, name, name_en )')
        .eq('profile_id', profileId),
      supabase
        .from('profile_intentions')
        .select('intentions ( id, name, name_en )')
        .eq('profile_id', profileId),
    ]);

    rawPrivSettings = (privSettingsRes.data as Record<string, unknown> | null) ?? null;
    rawSkills = (skillsRes.data as Array<Record<string, unknown>> | null) ?? [];
    rawExps = (expsRes.data as Array<Record<string, unknown>> | null) ?? [];
    rawDomains = (domainsRes.data as Array<Record<string, unknown>> | null) ?? [];
    rawSectors = (sectorsRes.data as Array<Record<string, unknown>> | null) ?? [];
    rawInterests = (interestsRes.data as Array<Record<string, unknown>> | null) ?? [];
    rawIntentions = (intentionsRes.data as Array<Record<string, unknown>> | null) ?? [];
  }

  const skills: ProfileSkill[] = rawSkills.map((ps) => {
    const sk = (ps.skills as Record<string, unknown> | null) ?? {};
    const rawEvidences = (ps.skill_evidences as Array<Record<string, unknown>> | null) ?? [];
    return {
      id: String(ps.id),
      profileId,
      skillId: typeof ps.skill_id === 'number' ? ps.skill_id : undefined,
      categoryId: typeof sk.category_id === 'number' ? sk.category_id : undefined,
      name: String(sk.name ?? 'Compétence'),
      nameEn: sk.name_en ? String(sk.name_en) : undefined,
      skillType: (sk.skill_type as ProfileSkill['skillType']) ?? 'functional',
      description: '',
      verificationLevel: (ps.verification_level as ProfileSkill['verificationLevel']) ?? 'declared',
      evidences: rawEvidences.map((ev) => {
        const rawComment = ev.review_comment ? String(ev.review_comment) : undefined;
        const parsed = parseEvidenceReviewComment(rawComment);
        return {
          id: String(ev.id),
          profileSkillId: String(ev.profile_skill_id),
          evidenceType: (ev.evidence_type as EvidenceType) ?? 'other',
          storagePath: String(ev.storage_path ?? ''),
          description: String(ev.description ?? ''),
          reviewStatus: (ev.review_status as 'pending' | 'approved' | 'rejected') ?? 'pending',
          reviewedBy: ev.reviewed_by ? String(ev.reviewed_by) : undefined,
          reviewedAt: ev.reviewed_at ? String(ev.reviewed_at) : undefined,
          reviewComment: rawComment,
          humanNote: parsed.humanNote,
          correctionProposal: parsed.proposal,
          createdAt: String(ev.created_at ?? ''),
        };
      }),
    };
  });

  const experiences: AnonymousExperience[] = rawExps.map((ex) => ({
    id: String(ex.id),
    profileId,
    title: String(ex.title ?? ''),
    organizationLabel: ex.organization_label ? String(ex.organization_label) : undefined,
    description: String(ex.description ?? ''),
    startDate: ex.start_date ? String(ex.start_date) : undefined,
    endDate: ex.end_date ? String(ex.end_date) : undefined,
    isCurrent: Boolean(ex.is_current),
    durationLabel: formatDateRangeLabel(
      ex.start_date ? String(ex.start_date) : null,
      ex.end_date ? String(ex.end_date) : null,
      Boolean(ex.is_current)
    ),
  }));

  const privacy: ProfilePrivacySettings = {
    profileId,
    showExperiences: rawPrivSettings?.show_experiences !== false,
    showInterests: rawPrivSettings?.show_interests !== false,
    showMemberSince: rawPrivSettings?.show_member_since !== false,
    revealFields: {
      fullName: true,
      role: true,
      organization: true,
      email: false,
    },
  };

  const notificationPreferences: NotificationPreferences = {
    userId,
    dailyQuestion: nPref?.daily_question !== false,
    replies: nPref?.replies !== false,
    messages: nPref?.messages !== false,
    reveal: nPref?.reveal !== false,
    verification: nPref?.verification !== false,
  };

  const domains = rawDomains
    .map((pd) => (pd.professional_domains as Record<string, unknown> | null)?.name)
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  if (domains.length === 0 && prof?.domain) domains.push(String(prof.domain));

  const sectors = rawSectors
    .map((ps) => (ps.sectors as Record<string, unknown> | null)?.name)
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  if (sectors.length === 0 && prof?.sector) sectors.push(String(prof.sector));

  const intentions = rawIntentions
    .map((pi) => (pi.intentions as Record<string, unknown> | null)?.name)
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);

  const interests = rawInterests
    .map((pi) => (pi.interests as Record<string, unknown> | null)?.name)
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);

  const userAccount: UserAccount = {
    id: userId,
    profileId,
    isAuthenticated: true,
    accountStatus: (acct?.account_status as UserAccount['accountStatus']) ?? 'active',
    email,
    pseudonym,
    initials: makeInitials(pseudonym || email),
    avatarUrl: prof?.avatar_url ? String(prof.avatar_url) : undefined,
    tagline: String(prof?.tagline ?? ''),
    bio: String(prof?.bio ?? ''),
    domain: String(prof?.domain ?? ''),
    sector: String(prof?.sector ?? ''),
    category: (prof?.category as UserAccount['category']) ?? 'produit',
    yearsExperience: Number(prof?.years_experience ?? 0),
    visibility: (prof?.visibility as UserAccount['visibility']) ?? 'public',
    roles,
    skills,
    domains,
    sectors,
    intentions,
    experiences,
    interests,
    privateProfile: {
      userId,
      fullName: String(priv?.full_name ?? ''),
      professionalRole: String(priv?.professional_role ?? ''),
      organization: String(priv?.organization ?? ''),
      contactEmail: String(priv?.contact_email ?? email),
      city: String(priv?.city ?? ''),
      country: String(priv?.country ?? 'France'),
    },
    privacy,
    notificationPreferences,
    createdAt: acct?.created_at ? String(acct.created_at) : new Date().toISOString(),
    updatedAt: acct?.updated_at ? String(acct.updated_at) : new Date().toISOString(),
  };

  const notifications: NotificationItem[] = ((notifRes.data ?? []) as Array<Record<string, unknown>>).map((n) => ({
    id: String(n.id),
    userId: String(n.user_id),
    notificationType: (n.notification_type as NotificationItem['notificationType']) ?? 'system',
    title: String(n.title ?? ''),
    titleEn: String(n.title ?? ''),
    body: String(n.body ?? ''),
    bodyEn: String(n.body ?? ''),
    data: (n.data as NotificationItem['data']) ?? {},
    isRead: Boolean(n.is_read),
    createdAt: String(n.created_at ?? ''),
  }));

  let bookmarkedIds: string[] = [];
  let followedQuestionIds: string[] = [];
  let discussionRequests: DiscussionRequest[] = [];
  let revealRequests: RevealRequest[] = [];
  let conversations: Conversation[] = [];
  let blockedMemberIds: string[] = [];
  let reports: ReportItem[] = [];

  if (profileId) {
    const [bmRes, flRes, drRes, rrRes, cpRes, blkRes, repRes] = await Promise.all([
      supabase.from('bookmarks').select('contribution_id').eq('profile_id', profileId),
      supabase.from('followed_discussions').select('question_id').eq('profile_id', profileId),
      supabase
        .from('discussion_requests')
        .select('id, sender_profile_id, receiver_profile_id, intro_message, status, created_at, responded_at')
        .or(`sender_profile_id.eq.${profileId},receiver_profile_id.eq.${profileId}`)
        .order('created_at', { ascending: false }),
      supabase
        .from('reveal_requests')
        .select(`
          id, conversation_id, requester_profile_id, recipient_profile_id, status, created_at, responded_at,
          reveal_consents ( id, reveal_request_id, profile_id, shared_fields, consented_at, revoked_at )
        `)
        .or(`requester_profile_id.eq.${profileId},recipient_profile_id.eq.${profileId}`),
      supabase
        .from('conversation_participants')
        .select(`
          conversation_id,
          conversations (
            id, conversation_type, created_at, updated_at,
            conversation_participants ( id, conversation_id, profile_id, participant_role, joined_at, last_read_at ),
            messages ( id, conversation_id, sender_profile_id, content, created_at, edited_at, deleted_at )
          )
        `)
        .eq('profile_id', profileId),
      supabase.from('blocks').select('blocked_profile_id').eq('blocker_profile_id', profileId),
      supabase
        .from('reports')
        .select('id, reporter_profile_id, target_type, target_id, reason, description, status, created_at, reviewed_at')
        .order('created_at', { ascending: false }),
    ]);

    bookmarkedIds = ((bmRes.data ?? []) as Array<Record<string, unknown>>).map((b) => String(b.contribution_id));
    followedQuestionIds = ((flRes.data ?? []) as Array<Record<string, unknown>>).map((f) => String(f.question_id));
    blockedMemberIds = ((blkRes.data ?? []) as Array<Record<string, unknown>>).map((b) => String(b.blocked_profile_id));

    discussionRequests = ((drRes.data ?? []) as Array<Record<string, unknown>>).map((r) => ({
      id: String(r.id),
      senderProfileId: String(r.sender_profile_id),
      receiverProfileId: String(r.receiver_profile_id),
      introMessage: String(r.intro_message ?? ''),
      status: (r.status as DiscussionRequest['status']) ?? 'pending',
      createdAt: String(r.created_at ?? ''),
      respondedAt: r.responded_at ? String(r.responded_at) : undefined,
    }));

    revealRequests = ((rrRes.data ?? []) as Array<Record<string, unknown>>).map((r) => {
      const consents = ((r.reveal_consents as Array<Record<string, unknown>> | null) ?? []).map((c) => ({
        id: String(c.id),
        revealRequestId: String(c.reveal_request_id),
        profileId: String(c.profile_id),
        sharedFields: (c.shared_fields as RevealSharedFields) ?? {
          fullName: true,
          role: true,
          organization: true,
          email: false,
        },
        consentedAt: String(c.consented_at ?? ''),
        revokedAt: c.revoked_at ? String(c.revoked_at) : undefined,
      }));
      return {
        id: String(r.id),
        conversationId: String(r.conversation_id ?? ''),
        requesterProfileId: String(r.requester_profile_id),
        recipientProfileId: String(r.recipient_profile_id),
        status: (r.status as RevealRequest['status']) ?? 'pending',
        consents,
        createdAt: String(r.created_at ?? ''),
        respondedAt: r.responded_at ? String(r.responded_at) : undefined,
      };
    });

    conversations = ((cpRes.data ?? []) as Array<Record<string, unknown>>)
      .map((row) => row.conversations as Record<string, unknown> | null)
      .filter((c): c is Record<string, unknown> => Boolean(c))
      .map((c) => {
        const parts = ((c.conversation_participants as Array<Record<string, unknown>> | null) ?? []).map((p) => ({
          id: String(p.id),
          conversationId: String(p.conversation_id),
          profileId: String(p.profile_id),
          participantRole: (p.participant_role as 'member' | 'admin') ?? 'member',
          joinedAt: String(p.joined_at ?? ''),
          lastReadAt: p.last_read_at ? String(p.last_read_at) : undefined,
        }));
        const peer = parts.find((p) => p.profileId !== profileId);
        const myPart = parts.find((p) => p.profileId === profileId);
        const msgs = ((c.messages as Array<Record<string, unknown>> | null) ?? [])
          .filter((m) => !m.deleted_at)
          .sort((a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')))
          .map((m) => ({
            id: String(m.id),
            conversationId: String(m.conversation_id),
            senderProfileId: String(m.sender_profile_id),
            content: String(m.content ?? ''),
            createdAt: String(m.created_at ?? ''),
          }));
        const unreadCount = msgs.filter(
          (m) =>
            m.senderProfileId !== profileId &&
            (!myPart?.lastReadAt || m.createdAt > myPart.lastReadAt)
        ).length;
        return {
          id: String(c.id),
          conversationType: (c.conversation_type as 'direct' | 'group') ?? 'direct',
          participants: parts,
          memberId: peer?.profileId ?? '',
          unreadCount,
          lastTimestamp: msgs[msgs.length - 1]?.createdAt ?? String(c.updated_at ?? ''),
          messages: msgs,
        };
      });

    reports = ((repRes.data ?? []) as Array<Record<string, unknown>>).map((r) => ({
      id: String(r.id),
      reporterProfileId: String(r.reporter_profile_id),
      targetType: (r.target_type as ReportTargetType) ?? 'profile',
      targetId: String(r.target_id),
      targetLabel: String(r.target_id),
      reason: String(r.reason ?? ''),
      description: r.description ? String(r.description) : undefined,
      status: (r.status as ReportItem['status']) ?? 'pending',
      createdAt: String(r.created_at ?? ''),
      reviewedAt: r.reviewed_at ? String(r.reviewed_at) : undefined,
    }));
  }

  let moderationActions: ModerationAction[] = [];
  let adminSkillQueue: AdminSkillReviewItem[] = [];
  if (roles.includes('admin') || roles.includes('moderator')) {
    const [modRes, queueRes] = await Promise.all([
      supabase
        .from('moderation_actions')
        .select('id, report_id, moderator_user_id, target_type, target_id, action_type, reason, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('profile_skills')
        .select(`
          id, profile_id, skill_id, verification_level, created_at, updated_at,
          anonymous_profiles ( id, user_id, pseudonym ),
          skills ( id, category_id, name, name_en, description, description_en, skill_type ),
          skill_evidences ( id, profile_skill_id, evidence_type, storage_path, description, review_status, reviewed_by, reviewed_at, review_comment, created_at )
        `)
        .order('updated_at', { ascending: false }),
    ]);

    moderationActions = ((modRes.data ?? []) as Array<Record<string, unknown>>).map((m) => ({
      id: String(m.id),
      reportId: m.report_id ? String(m.report_id) : undefined,
      moderatorUserId: String(m.moderator_user_id ?? ''),
      targetType: (m.target_type as ReportTargetType) ?? 'profile',
      targetId: String(m.target_id ?? ''),
      actionType: (m.action_type as ModerationActionType) ?? 'no_action',
      reason: m.reason ? String(m.reason) : undefined,
      createdAt: String(m.created_at ?? ''),
    }));

    adminSkillQueue = ((queueRes.data ?? []) as Array<Record<string, unknown>>).map((ps) => {
      const profRow = (ps.anonymous_profiles as Record<string, unknown> | null) ?? {};
      const sk = (ps.skills as Record<string, unknown> | null) ?? {};
      const rawEvidences = (ps.skill_evidences as Array<Record<string, unknown>> | null) ?? [];
      const psId = String(ps.id);
      const pId = String(ps.profile_id ?? profRow.id ?? '');
      return {
        profileSkillId: psId,
        profileId: pId,
        memberUserId: profRow.user_id ? String(profRow.user_id) : undefined,
        memberPseudonym: String(profRow.pseudonym ?? 'Membre'),
        skill: {
          id: psId,
          profileId: pId,
          skillId: typeof ps.skill_id === 'number' ? ps.skill_id : undefined,
          categoryId: typeof sk.category_id === 'number' ? sk.category_id : undefined,
          name: String(sk.name ?? 'Compétence'),
          nameEn: sk.name_en ? String(sk.name_en) : undefined,
          skillType: (sk.skill_type as ProfileSkill['skillType']) ?? 'functional',
          description: sk.description ? String(sk.description) : '',
          descriptionEn: sk.description_en ? String(sk.description_en) : undefined,
          verificationLevel: (ps.verification_level as VerificationLevel) ?? 'declared',
          evidences: rawEvidences.map((ev) => {
            const rawComment = ev.review_comment ? String(ev.review_comment) : undefined;
            const parsed = parseEvidenceReviewComment(rawComment);
            return {
              id: String(ev.id),
              profileSkillId: String(ev.profile_skill_id),
              evidenceType: (ev.evidence_type as EvidenceType) ?? 'other',
              storagePath: String(ev.storage_path ?? ''),
              description: String(ev.description ?? ''),
              reviewStatus: (ev.review_status as 'pending' | 'approved' | 'rejected') ?? 'pending',
              reviewedBy: ev.reviewed_by ? String(ev.reviewed_by) : undefined,
              reviewedAt: ev.reviewed_at ? String(ev.reviewed_at) : undefined,
              reviewComment: rawComment,
              humanNote: parsed.humanNote,
              correctionProposal: parsed.proposal,
              createdAt: String(ev.created_at ?? ''),
            };
          }),
          createdAt: ps.created_at ? String(ps.created_at) : undefined,
          updatedAt: ps.updated_at ? String(ps.updated_at) : undefined,
        },
      };
    });
  }

  return {
    userAccount,
    hasAnonymousProfile: Boolean(profileId && pseudonym.trim().length >= 3),
    bookmarkedIds,
    followedQuestionIds,
    discussionRequests,
    revealRequests,
    conversations,
    blockedMemberIds,
    reports,
    moderationActions,
    adminSkillQueue,
    notifications,
  };
}

const ALLOWED_PROOF_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export async function uploadSkillEvidenceFileToSupabase(
  userId: string,
  profileSkillId: string,
  file: File
): Promise<{ ok: true; path: string } | { ok: false; bucketUnavailable: boolean; error: unknown }> {
  if (!supabase || !isUuid(userId) || !isUuid(profileSkillId)) {
    return { ok: false, bucketUnavailable: true, error: new Error('Session or skill ID not persisted') };
  }
  if (!ALLOWED_PROOF_MIME_TYPES.has(file.type) || file.size > 5 * 1024 * 1024) {
    return { ok: false, bucketUnavailable: false, error: new Error('Invalid proof file type or size') };
  }
  const safeBase = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'justificatif';
  const objectPath = `${userId}/${profileSkillId}/${Date.now()}-${safeBase}`;
  const { data, error } = await supabase.storage
    .from('skill-evidences')
    .upload(objectPath, file, { contentType: file.type, upsert: false });

  if (error || !data?.path) {
    const msg = String((error as { message?: string } | null)?.message ?? '').toLowerCase();
    const bucketUnavailable =
      msg.includes('bucket') || msg.includes('not found') || msg.includes('row-level security');
    return { ok: false, bucketUnavailable, error };
  }
  return { ok: true, path: `skill-evidences/${data.path}` };
}

export async function createSkillEvidenceRecord(
  profileSkillId: string,
  evidenceType: EvidenceType,
  storagePath: string,
  description: string
): Promise<{ data: Record<string, unknown> | null; error: unknown }> {
  if (!supabase || !isUuid(profileSkillId)) {
    return { data: null, error: new Error('Invalid profile skill identifier') };
  }
  const { data, error } = await supabase
    .from('skill_evidences')
    .insert({
      profile_skill_id: profileSkillId,
      evidence_type: evidenceType,
      storage_path: storagePath,
      description,
      review_status: 'pending',
    })
    .select()
    .single();
  return { data: (data as Record<string, unknown> | null) ?? null, error };
}

function isUuid(value?: string | null): boolean {
  return Boolean(
    value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export async function insertRevealRequestAndConsent(
  conversationId: string,
  requesterProfileId: string,
  recipientProfileId: string,
  sharedFields: RevealSharedFields
) {
  if (!supabase || !isUuid(requesterProfileId) || !isUuid(recipientProfileId)) return null;
  const { data: reqData, error } = await supabase
    .from('reveal_requests')
    .insert({
      conversation_id: isUuid(conversationId) ? conversationId : null,
      requester_profile_id: requesterProfileId,
      recipient_profile_id: recipientProfileId,
      status: 'pending',
    })
    .select()
    .single();

  if (error || !reqData) return null;

  await supabase.from('reveal_consents').insert({
    reveal_request_id: reqData.id,
    profile_id: requesterProfileId,
    shared_fields: sharedFields,
  });

  return reqData;
}

export async function respondRevealInSupabase(
  revealRequestId: string,
  responderProfileId: string,
  accept: boolean,
  sharedFields: RevealSharedFields
) {
  if (!supabase || !isUuid(revealRequestId) || !isUuid(responderProfileId)) return;
  const now = new Date().toISOString();
  await supabase
    .from('reveal_requests')
    .update({
      status: accept ? 'accepted' : 'rejected',
      responded_at: now,
    })
    .eq('id', revealRequestId);

  if (accept) {
    await supabase.from('reveal_consents').insert({
      reveal_request_id: revealRequestId,
      profile_id: responderProfileId,
      shared_fields: sharedFields,
      consented_at: now,
    });
  }
}

export async function revokeRevealInSupabase(revealRequestId: string, profileId: string) {
  if (!supabase || !isUuid(revealRequestId) || !isUuid(profileId)) return;
  const now = new Date().toISOString();
  await supabase
    .from('reveal_requests')
    .update({ status: 'revoked', responded_at: now })
    .eq('id', revealRequestId);

  await supabase
    .from('reveal_consents')
    .update({ revoked_at: now })
    .eq('reveal_request_id', revealRequestId)
    .eq('profile_id', profileId);
}

export async function createContributionInSupabase(
  questionId: string,
  profileId: string,
  content: string
): Promise<string | null> {
  if (!supabase || !isUuid(questionId) || !isUuid(profileId)) return null;
  const { data } = await supabase
    .from('contributions')
    .insert({
      question_id: questionId,
      profile_id: profileId,
      content,
      moderation_status: 'visible',
    })
    .select('id')
    .single();
  return data?.id ? String(data.id) : null;
}

export async function createCommentInSupabase(
  contributionId: string,
  profileId: string,
  content: string,
  parentCommentId?: string | null
): Promise<string | null> {
  if (!supabase || !isUuid(contributionId) || !isUuid(profileId)) return null;
  const { data } = await supabase
    .from('contribution_comments')
    .insert({
      contribution_id: contributionId,
      profile_id: profileId,
      parent_comment_id: isUuid(parentCommentId) ? parentCommentId : null,
      content,
      moderation_status: 'visible',
    })
    .select('id')
    .single();
  return data?.id ? String(data.id) : null;
}

export async function toggleReactionInSupabase(
  contributionId: string,
  profileId: string,
  shouldAdd: boolean
) {
  if (!supabase || !isUuid(contributionId) || !isUuid(profileId)) return;
  if (shouldAdd) {
    await supabase
      .from('contribution_reactions')
      .upsert(
        { contribution_id: contributionId, profile_id: profileId },
        { onConflict: 'contribution_id,profile_id' }
      );
  } else {
    await supabase
      .from('contribution_reactions')
      .delete()
      .eq('contribution_id', contributionId)
      .eq('profile_id', profileId);
  }
}

export async function toggleBookmarkInSupabase(
  contributionId: string,
  profileId: string,
  shouldAdd: boolean
) {
  if (!supabase || !isUuid(contributionId) || !isUuid(profileId)) return;
  if (shouldAdd) {
    await supabase
      .from('bookmarks')
      .upsert(
        { profile_id: profileId, contribution_id: contributionId },
        { onConflict: 'profile_id,contribution_id' }
      );
  } else {
    await supabase
      .from('bookmarks')
      .delete()
      .eq('profile_id', profileId)
      .eq('contribution_id', contributionId);
  }
}

export async function toggleFollowQuestionInSupabase(
  questionId: string,
  profileId: string,
  shouldFollow: boolean
) {
  if (!supabase || !isUuid(questionId) || !isUuid(profileId)) return;
  if (shouldFollow) {
    await supabase
      .from('followed_discussions')
      .upsert(
        { profile_id: profileId, question_id: questionId },
        { onConflict: 'profile_id,question_id' }
      );
  } else {
    await supabase
      .from('followed_discussions')
      .delete()
      .eq('profile_id', profileId)
      .eq('question_id', questionId);
  }
}

export async function createDiscussionRequestInSupabase(
  senderProfileId: string,
  receiverProfileId: string,
  introMessage: string
): Promise<string | null> {
  if (!supabase || !isUuid(senderProfileId) || !isUuid(receiverProfileId)) return null;
  const { data } = await supabase
    .from('discussion_requests')
    .insert({
      sender_profile_id: senderProfileId,
      receiver_profile_id: receiverProfileId,
      intro_message: introMessage,
      status: 'pending',
    })
    .select('id')
    .single();
  return data?.id ? String(data.id) : null;
}

export async function acceptDiscussionRequestInSupabase(requestId: string): Promise<string | null> {
  if (!supabase || !isUuid(requestId)) return null;
  const { data, error } = await supabase.rpc('accept_discussion_request', {
    p_request_id: requestId,
  });
  if (error) return null;
  return data ? String(data) : null;
}

export async function updateDiscussionRequestStatusInSupabase(
  requestId: string,
  status: 'rejected' | 'cancelled'
) {
  if (!supabase || !isUuid(requestId)) return;
  await supabase
    .from('discussion_requests')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', requestId);
}

export async function sendMessageInSupabase(
  conversationId: string,
  senderProfileId: string,
  content: string
): Promise<string | null> {
  if (!supabase || !isUuid(conversationId) || !isUuid(senderProfileId)) return null;
  const { data } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_profile_id: senderProfileId,
      content,
    })
    .select('id')
    .single();
  return data?.id ? String(data.id) : null;
}

export async function markConversationReadInSupabase(conversationId: string, profileId: string) {
  if (!supabase || !isUuid(conversationId) || !isUuid(profileId)) return;
  await supabase
    .from('conversation_participants')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('profile_id', profileId);
}

export async function toggleBlockInSupabase(
  blockerProfileId: string,
  blockedProfileId: string,
  shouldBlock: boolean
) {
  if (!supabase || !isUuid(blockerProfileId) || !isUuid(blockedProfileId)) return;
  if (shouldBlock) {
    await supabase
      .from('blocks')
      .upsert(
        { blocker_profile_id: blockerProfileId, blocked_profile_id: blockedProfileId },
        { onConflict: 'blocker_profile_id,blocked_profile_id' }
      );
  } else {
    await supabase
      .from('blocks')
      .delete()
      .eq('blocker_profile_id', blockerProfileId)
      .eq('blocked_profile_id', blockedProfileId);
  }
}

export async function createReportInSupabase(
  reporterProfileId: string,
  targetType: ReportTargetType,
  targetId: string,
  reason: string,
  description?: string
): Promise<string | null> {
  if (!supabase || !isUuid(reporterProfileId) || !isUuid(targetId)) return null;
  const { data } = await supabase
    .from('reports')
    .insert({
      reporter_profile_id: reporterProfileId,
      target_type: targetType,
      target_id: targetId,
      reason,
      description: description ?? null,
      status: 'pending',
    })
    .select('id')
    .single();
  return data?.id ? String(data.id) : null;
}

export async function insertProfileSkillWithResult(
  profileId: string,
  skillName: string,
  fallbackSkillId: number | undefined,
  verificationLevel: ProfileSkill['verificationLevel'],
  skillType: ProfileSkill['skillType'] = 'functional',
  categoryId = 2
): Promise<{ id: string | null; skillId?: number; error?: unknown }> {
  if (!supabase || !isUuid(profileId)) {
    return { id: null, error: new Error('Invalid profile identifier') };
  }
  let resolvedSkillId = fallbackSkillId;
  const cleanName = skillName.trim();
  if (!resolvedSkillId && cleanName) {
    const escaped = cleanName.replace(/[%_,()]/g, ' ').trim();
    if (escaped) {
      const { data: sk } = await supabase
        .from('skills')
        .select('id')
        .or(`name.ilike.${escaped},name_en.ilike.${escaped}`)
        .limit(1)
        .maybeSingle();
      if (sk?.id) resolvedSkillId = Number(sk.id);
    }
  }
  if (!resolvedSkillId && cleanName) {
    try {
      const { data: insertedSkill } = await supabase
        .from('skills')
        .insert({
          category_id: categoryId,
          name: cleanName,
          name_en: cleanName,
          skill_type: skillType,
        })
        .select('id')
        .maybeSingle();
      if (insertedSkill?.id) {
        resolvedSkillId = Number(insertedSkill.id);
      }
    } catch {
      // Catalog may be read-only for standard members under RLS
    }
  }
  if (!resolvedSkillId) {
    return { id: null, error: new Error('UNLINKED_CUSTOM_SKILL') };
  }

  const { data: existing } = await supabase
    .from('profile_skills')
    .select('id')
    .eq('profile_id', profileId)
    .eq('skill_id', resolvedSkillId)
    .maybeSingle();
  if (existing?.id) return { id: String(existing.id), skillId: resolvedSkillId };

  const { data, error } = await supabase
    .from('profile_skills')
    .insert({
      profile_id: profileId,
      skill_id: resolvedSkillId,
      verification_level: verificationLevel,
    })
    .select('id')
    .single();
  return {
    id: data?.id ? String(data.id) : null,
    skillId: resolvedSkillId,
    error,
  };
}

export async function insertProfileSkillInSupabase(
  profileId: string,
  skillName: string,
  fallbackSkillId: number | undefined,
  verificationLevel: ProfileSkill['verificationLevel'],
  skillType: ProfileSkill['skillType'] = 'functional',
  categoryId = 2
): Promise<string | null> {
  const res = await insertProfileSkillWithResult(
    profileId,
    skillName,
    fallbackSkillId,
    verificationLevel,
    skillType,
    categoryId
  );
  return res.id;
}

export async function insertExperienceInSupabase(
  profileId: string,
  exp: Omit<AnonymousExperience, 'id'>
): Promise<string | null> {
  if (!supabase || !isUuid(profileId)) return null;
  const { data } = await supabase
    .from('anonymous_experiences')
    .insert({
      profile_id: profileId,
      title: exp.title,
      organization_label: exp.organizationLabel ?? null,
      description: exp.description,
      start_date: exp.startDate ?? null,
      end_date: exp.isCurrent ? null : exp.endDate ?? null,
      is_current: exp.isCurrent,
    })
    .select('id')
    .single();
  return data?.id ? String(data.id) : null;
}

export async function updateDailyQuestionInSupabase(question: DailyQuestion): Promise<void> {
  if (!supabase || !isUuid(question.id)) return;
  await supabase
    .from('daily_questions')
    .update({
      domain: question.domain,
      domain_en: question.domainEn,
      question: question.question,
      question_en: question.questionEn,
      prompt: question.prompt,
      prompt_en: question.promptEn,
      status: question.status,
      published_at: question.status === 'published' ? new Date().toISOString() : question.publishedAt,
    })
    .eq('id', question.id);
}

export async function toggleContributionHighlightInSupabase(
  contributionId: string,
  isHighlighted: boolean
): Promise<void> {
  if (!supabase || !isUuid(contributionId)) return;
  await supabase
    .from('contributions')
    .update({ is_highlighted: isHighlighted, updated_at: new Date().toISOString() })
    .eq('id', contributionId);
}

export async function resolveReportInSupabase(
  reportId: string,
  moderatorUserId: string,
  targetType: ReportTargetType,
  targetId: string,
  actionType: ModerationActionType,
  reason?: string
): Promise<void> {
  if (!supabase || !isUuid(reportId) || !isUuid(moderatorUserId)) return;
  const now = new Date().toISOString();
  const nextStatus = actionType === 'no_action' ? 'dismissed' : 'resolved';
  await supabase
    .from('reports')
    .update({ status: nextStatus, reviewed_at: now })
    .eq('id', reportId);

  await supabase.from('moderation_actions').insert({
    report_id: reportId,
    moderator_user_id: moderatorUserId,
    target_type: targetType,
    target_id: targetId,
    action_type: actionType,
    reason: reason ?? null,
  });

  if ((actionType === 'content_hidden' || actionType === 'content_removed') && targetType === 'contribution' && isUuid(targetId)) {
    await supabase
      .from('contributions')
      .update({
        moderation_status: actionType === 'content_hidden' ? 'hidden' : 'removed',
        updated_at: now,
      })
      .eq('id', targetId);
  }
}

export async function reviewSkillEvidenceInSupabase(
  profileSkillId: string,
  evidenceId: string | null,
  reviewerUserId: string,
  decision: EvidenceReviewStatus,
  reviewComment?: string
): Promise<void> {
  if (!supabase || !isUuid(profileSkillId)) return;
  const now = new Date().toISOString();
  if (evidenceId && isUuid(evidenceId)) {
    await supabase
      .from('skill_evidences')
      .update({
        review_status: decision,
        reviewed_by: isUuid(reviewerUserId) ? reviewerUserId : null,
        reviewed_at: now,
        review_comment: reviewComment ?? null,
      })
      .eq('id', evidenceId);
  } else {
    await supabase
      .from('skill_evidences')
      .update({
        review_status: decision,
        reviewed_by: isUuid(reviewerUserId) ? reviewerUserId : null,
        reviewed_at: now,
        review_comment: reviewComment ?? null,
      })
      .eq('profile_skill_id', profileSkillId);
  }

  if (decision === 'approved') {
    await supabase
      .from('profile_skills')
      .update({ verification_level: 'justified', updated_at: now })
      .eq('id', profileSkillId);
  }
}

export async function updateSkillVerificationInSupabase(
  profileSkillId: string,
  level: VerificationLevel
): Promise<void> {
  if (!supabase || !isUuid(profileSkillId)) return;
  const now = new Date().toISOString();
  await supabase
    .from('profile_skills')
    .update({ verification_level: level, updated_at: now })
    .eq('id', profileSkillId);
}

export async function updateProfileSkillDetailsInSupabase(
  profileSkillId: string,
  updates: { skillId?: number; verificationLevel?: VerificationLevel }
): Promise<void> {
  if (!supabase || !isUuid(profileSkillId)) return;
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof updates.skillId === 'number') payload.skill_id = updates.skillId;
  if (updates.verificationLevel) payload.verification_level = updates.verificationLevel;
  await supabase.from('profile_skills').update(payload).eq('id', profileSkillId);
}

export async function updateEvidenceReviewCommentInSupabase(
  evidenceId: string,
  reviewComment: string | null
): Promise<void> {
  if (!supabase || !isUuid(evidenceId)) return;
  await supabase
    .from('skill_evidences')
    .update({ review_comment: reviewComment })
    .eq('id', evidenceId);
}

export async function createNotificationInSupabase(
  userId: string,
  notificationType: NotificationItem['notificationType'],
  title: string,
  body: string,
  data: NotificationItem['data']
): Promise<string | null> {
  if (!supabase || !isUuid(userId)) return null;
  const { data: row } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      notification_type: notificationType,
      title,
      body,
      data,
    })
    .select('id')
    .single();
  return row?.id ? String(row.id) : null;
}

export async function deactivateOwnAccountInSupabase(userId: string, profileId?: string): Promise<void> {
  if (!supabase || !isUuid(userId)) return;
  const now = new Date().toISOString();
  if (profileId && isUuid(profileId)) {
    await supabase
      .from('anonymous_profiles')
      .update({ visibility: 'private', tagline: '', bio: '', updated_at: now })
      .eq('id', profileId);
  }
  await supabase
    .from('private_profiles')
    .update({
      full_name: null,
      professional_role: null,
      organization: null,
      contact_email: null,
      city: null,
      country: null,
      updated_at: now,
    })
    .eq('user_id', userId);
  await supabase
    .from('user_accounts')
    .update({ account_status: 'disabled', updated_at: now })
    .eq('id', userId);
  await supabase.auth.signOut();
}

