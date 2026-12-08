import React, { useMemo, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { AppShell } from '../components/AppShell';
import { VerificationBadge } from '../components/UI';
import { useApp } from '../context/AppContext';
import {
  extractSafeHttpsUrls,
  formatEvidenceDate,
  formatEvidenceStatusLabel,
  formatEvidenceTypeLabel,
  formatProposalStatusLabel,
  formatSkillTypeLabel,
} from '../lib/skillVerification';
import { EditorialStatus, ModerationActionType, SkillType, VerificationLevel } from '../types';

type AdminTab = 'reports' | 'verifications' | 'editorial';

export const AdminScreen: React.FC = () => {
  const {
    lang,
    navigate,
    reports,
    moderationActions,
    resolveReport,
    user,
    catalogs,
    adminSkillQueue,
    adminReviewSkillEvidence,
    adminProposeSkillCorrection,
    adminUpdateSkillStatus,
    dailyQuestion,
    updateDailyQuestion,
    contributions,
    toggleContributionHighlight,
  } = useApp();

  const shouldReduceMotion = useReducedMotion();
  const [tab, setTab] = useState<AdminTab>('reports');
  const [questionDraft, setQuestionDraft] = useState(dailyQuestion.question);
  const [domainDraft, setDomainDraft] = useState(dailyQuestion.domain);
  const [promptDraft, setPromptDraft] = useState(dailyQuestion.prompt);
  const [statusDraft, setStatusDraft] = useState<EditorialStatus>(dailyQuestion.status);
  const [editorialError, setEditorialError] = useState('');

  // Skill review & correction proposal form state
  const [proposalSkillId, setProposalSkillId] = useState<string | null>(null);
  const [proposalEvidenceId, setProposalEvidenceId] = useState<string | null>(null);
  const [proposalTargetUserId, setProposalTargetUserId] = useState<string | undefined>(undefined);
  const [suggestedCatalogId, setSuggestedCatalogId] = useState<string>('');
  const [suggestedCustomName, setSuggestedCustomName] = useState('');
  const [suggestedType, setSuggestedType] = useState<SkillType>('technical');
  const [suggestedLevel, setSuggestedLevel] = useState<VerificationLevel | ''>('');
  const [proposalReason, setProposalReason] = useState('');
  const [proposalError, setProposalError] = useState('');

  const [rejectingTarget, setRejectingTarget] = useState<{
    skillId: string;
    evidenceId: string;
    targetUserId?: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const verificationItems = useMemo(() => {
    const map = new Map<string, (typeof adminSkillQueue)[number]>();
    for (const item of adminSkillQueue) {
      map.set(item.profileSkillId, item);
    }
    for (const sk of user.skills) {
      if (!map.has(sk.id)) {
        map.set(sk.id, {
          profileSkillId: sk.id,
          profileId: user.profileId,
          memberUserId: user.id,
          memberPseudonym: user.pseudonym,
          skill: sk,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const aPending = a.skill.evidences.some((ev) => ev.reviewStatus === 'pending') ? 1 : 0;
      const bPending = b.skill.evidences.some((ev) => ev.reviewStatus === 'pending') ? 1 : 0;
      return bPending - aPending;
    });
  }, [adminSkillQueue, user.id, user.profileId, user.pseudonym, user.skills]);

  const pendingReportsCount = reports.filter(
    (r) => r.status === 'pending' || r.status === 'reviewed'
  ).length;

  const actionLabel = (actionType: ModerationActionType) => {
    switch (actionType) {
      case 'content_hidden':
        return lang === 'fr' ? 'Contenu masqué' : 'Content hidden';
      case 'content_removed':
        return lang === 'fr' ? 'Contenu supprimé' : 'Content removed';
      case 'warning':
        return lang === 'fr' ? 'Avertissement émis' : 'Warning issued';
      case 'account_suspended':
        return lang === 'fr' ? 'Compte suspendu' : 'Account suspended';
      case 'account_banned':
        return lang === 'fr' ? 'Compte banni' : 'Account banned';
      default:
        return lang === 'fr' ? 'Classé sans suite' : 'No action';
    }
  };

  const handlePublishQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    setEditorialError('');
    if (questionDraft.trim().length < 6) {
      setEditorialError(
        lang === 'fr'
          ? 'Veuillez saisir l’énoncé de la question (6 caractères minimum).'
          : 'Please enter the question prompt (at least 6 characters).'
      );
      return;
    }
    updateDailyQuestion({
      question: questionDraft.trim(),
      domain: domainDraft.trim() || dailyQuestion.domain,
      prompt: promptDraft.trim() || dailyQuestion.prompt,
      status: statusDraft,
    });
  };

  const openProposalEditor = (item: (typeof verificationItems)[number]) => {
    const matched = catalogs.skills.find(
      (c) => c.id === item.skill.skillId || c.fr.toLowerCase() === item.skill.name.toLowerCase()
    );
    setProposalSkillId(item.profileSkillId);
    setProposalEvidenceId(item.skill.evidences[0]?.id ?? null);
    setProposalTargetUserId(item.memberUserId);
    setSuggestedCatalogId(matched ? String(matched.id) : '');
    setSuggestedCustomName(item.skill.name);
    setSuggestedType(item.skill.skillType ?? 'functional');
    setSuggestedLevel('');
    setProposalReason('');
    setProposalError('');
    setRejectingTarget(null);
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    setProposalError('');
    if (!proposalSkillId) return;
    const catItem = catalogs.skills.find((c) => String(c.id) === suggestedCatalogId);
    const finalName = catItem
      ? lang === 'fr'
        ? catItem.fr
        : catItem.en
      : suggestedCustomName.trim();
    if (finalName.length < 2) {
      setProposalError(
        lang === 'fr'
          ? 'Sélectionnez une compétence ou saisissez un intitulé proposé (2 caractères minimum).'
          : 'Select a skill or enter a suggested name (at least 2 characters).'
      );
      return;
    }
    if (proposalReason.trim().length < 8) {
      setProposalError(
        lang === 'fr'
          ? 'Expliquez brièvement pourquoi vous proposez cet ajustement au membre (8 caractères min.).'
          : 'Briefly explain why you are suggesting this adjustment (min. 8 characters).'
      );
      return;
    }

    adminProposeSkillCorrection(
      proposalSkillId,
      proposalEvidenceId,
      {
        suggestedName: finalName,
        suggestedSkillId: catItem?.id,
        suggestedCategoryId: catItem?.categoryId,
        suggestedSkillType: catItem?.skillType ?? suggestedType,
        suggestedVerificationLevel: suggestedLevel || undefined,
        reason: proposalReason.trim(),
      },
      proposalTargetUserId
    );
    setProposalSkillId(null);
    setProposalReason('');
  };

  const handleConfirmRejection = (e: React.FormEvent) => {
    e.preventDefault();
    setRejectError('');
    if (!rejectingTarget) return;
    if (rejectReason.trim().length < 6) {
      setRejectError(
        lang === 'fr'
          ? 'Indiquez un motif clair au membre (6 caractères minimum).'
          : 'Please give the member a clear reason (at least 6 characters).'
      );
      return;
    }
    adminReviewSkillEvidence(
      rejectingTarget.skillId,
      rejectingTarget.evidenceId,
      'rejected',
      rejectReason.trim(),
      rejectingTarget.targetUserId
    );
    setRejectingTarget(null);
    setRejectReason('');
  };

  return (
    <AppShell
      activeTab="admin"
      hideMobileHeader
      hideMobileDock
      contentWidth="wide"
      pageTitle={lang === 'fr' ? 'Modération & Administration' : 'Moderation & Administration'}
      pageSubtitle={
        lang === 'fr'
          ? 'Console de pilotage éditorial, vérifications & sécurité'
          : 'Editorial, skill verification & moderation console'
      }
    >
      {/* Mobile Header + Desktop Inline Status */}
      <div className="sticky top-0 z-30 lg:static -mt-5 lg:mt-0 -mx-4 sm:-mx-5 lg:mx-0 bg-background/85 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none border-b border-border lg:border-none px-4 sm:px-5 lg:px-0 py-3 lg:py-0 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate('mon-compte')}
            aria-label={lang === 'fr' ? 'Retour' : 'Back'}
            className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-surface border border-border hover:bg-surface-container-low text-on-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="min-w-0">
            <h1 className="font-headline text-[18px] lg:text-[22px] leading-[24px] lg:leading-[28px] font-semibold text-on-surface truncate">
              {lang === 'fr' ? 'Modération & Administration' : 'Moderation & Administration'}
            </h1>
            <p className="font-mono text-[11px] text-on-surface-variant truncate">
              {lang === 'fr'
                ? 'Console de pilotage éditorial, vérifications & sécurité'
                : 'Editorial, skill verification & moderation console'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-tint text-on-primary-tint font-mono text-[11px] shrink-0">
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            verified_user
          </span>
          Admin
        </span>
      </div>

      <div className="flex flex-col gap-5">
        {/* Tabs */}
        <LayoutGroup id="admin-tabs">
          <div
            role="tablist"
            aria-label={lang === 'fr' ? 'Sections administration' : 'Admin sections'}
            className="flex gap-2 border-b border-border pb-3 overflow-x-auto"
          >
            {(
              [
                {
                  id: 'reports' as const,
                  label: lang === 'fr' ? 'Signalements' : 'Reports',
                  badge: pendingReportsCount,
                },
                {
                  id: 'verifications' as const,
                  label: lang === 'fr' ? 'Vérification des compétences' : 'Skill verification',
                },
                {
                  id: 'editorial' as const,
                  label: lang === 'fr' ? 'Éditorial & Question du jour' : 'Editorial & Daily question',
                },
              ] satisfies Array<{ id: AdminTab; label: string; badge?: number }>
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`relative px-3.5 py-2 rounded-full font-label text-[13px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'text-on-primary'
                      : 'bg-surface border border-border text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-active-pill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 440, damping: 32, mass: 0.8 }
                      }
                      className="absolute inset-0 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`relative z-10 px-1.5 py-0.5 rounded-full font-mono text-[11px] tabular-nums ${
                        active ? 'bg-black/20 text-on-primary' : 'bg-surface-container text-on-surface'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        {/* Tab 1: Signalements & Actions de modération */}
        {tab === 'reports' && (
          <section className="flex flex-col gap-5">
            {reports.length === 0 ? (
              <div className="bg-surface border border-border rounded-[16px] p-6 text-center font-body text-[14px] text-on-surface-variant">
                {lang === 'fr' ? 'Aucun signalement enregistré.' : 'No reports submitted.'}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {reports.map((report) => (
                  <article
                    key={report.id}
                    className="bg-surface border border-border rounded-[16px] p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] uppercase tracking-[0.4px] text-primary block">
                          {report.targetType} · {report.createdAt}
                        </span>
                        <h2 className="font-title text-[15px] font-semibold text-on-surface mt-0.5">
                          {report.targetLabel}
                        </h2>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-[11px] font-semibold shrink-0 ${
                          report.status === 'pending' || report.status === 'reviewed'
                            ? 'bg-warning-tint text-on-warning-tint'
                            : report.status === 'dismissed'
                              ? 'bg-surface-container text-on-surface-variant'
                              : 'bg-success-tint text-on-success-tint'
                        }`}
                      >
                        {report.status === 'pending'
                          ? lang === 'fr'
                            ? 'À traiter'
                            : 'Pending'
                          : report.status === 'reviewed'
                            ? lang === 'fr'
                              ? 'En cours'
                              : 'Reviewed'
                            : report.status === 'resolved'
                              ? lang === 'fr'
                                ? 'Résolu'
                                : 'Resolved'
                              : lang === 'fr'
                                ? 'Classé'
                                : 'Dismissed'}
                      </span>
                    </div>

                    <p className="font-body text-[13px] text-on-surface-variant">
                      <strong className="text-on-surface">
                        {lang === 'fr' ? 'Motif :' : 'Reason:'}
                      </strong>{' '}
                      {report.reason}
                    </p>
                    {report.description && (
                      <p className="font-body text-[12px] text-on-surface-variant">
                        {report.description}
                      </p>
                    )}

                    {(report.status === 'pending' || report.status === 'reviewed') && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                        <button
                          type="button"
                          onClick={() => resolveReport(report.id, 'content_hidden')}
                          className="min-h-[38px] px-3.5 rounded-[10px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-primary-dark"
                        >
                          {lang === 'fr' ? 'Masquer le contenu' : 'Hide content'}
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveReport(report.id, 'warning')}
                          className="min-h-[38px] px-3.5 rounded-[10px] bg-warning-tint text-on-warning-tint font-label text-[12px] font-semibold"
                        >
                          {lang === 'fr' ? 'Avertissement' : 'Warning'}
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveReport(report.id, 'account_suspended')}
                          className="min-h-[38px] px-3.5 rounded-[10px] bg-error-tint text-on-error-tint font-label text-[12px] font-semibold"
                        >
                          {lang === 'fr' ? 'Suspendre le membre' : 'Suspend member'}
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveReport(report.id, 'no_action')}
                          className="min-h-[38px] px-3.5 rounded-[10px] border border-border font-label text-[12px] font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          {lang === 'fr' ? 'Classer sans suite' : 'No action'}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            {moderationActions.length > 0 && (
              <div className="flex flex-col gap-2.5 pt-2 border-t border-border">
                <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Journal des actions de modération' : 'Moderation actions log'}
                </h2>
                <div className="bg-surface border border-border rounded-[16px] divide-y divide-border">
                  {moderationActions.map((act) => (
                    <div key={act.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-label text-[13px] font-semibold text-on-surface">
                          {actionLabel(act.actionType)}
                        </p>
                        <p className="font-mono text-[11px] text-on-surface-variant truncate">
                          {act.targetType} · {act.targetId}
                          {act.reason ? ` · ${act.reason}` : ''}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-on-surface-variant shrink-0">
                        {act.createdAt}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Skill Verification Queue */}
        {tab === 'verifications' && (
          <section className="flex flex-col gap-4">
            <div className="bg-primary-tint/50 border border-border rounded-[12px] p-3.5 flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5" aria-hidden="true">
                lock
              </span>
              <p className="font-body text-[12px] leading-[18px] text-on-surface">
                {lang === 'fr'
                  ? 'Les justificatifs soumis restent strictement confidentiels et ne sont jamais exposés publiquement. La mise à jour d’un statut notifie automatiquement le membre.'
                  : 'Submitted proofs remain strictly confidential and are never exposed publicly. Updating a status automatically notifies the member.'}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {verificationItems.map((item) => {
                const { skill, memberPseudonym, memberUserId, profileSkillId } = item;
                const hasPendingEvidence = skill.evidences.some((ev) => ev.reviewStatus === 'pending');
                const isProposingHere = proposalSkillId === profileSkillId;
                return (
                  <article
                    key={profileSkillId}
                    className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] text-on-surface-variant">
                          {memberPseudonym} · {formatSkillTypeLabel(skill.skillType, lang)}
                        </span>
                        <h2 className="font-title text-[15px] font-semibold text-on-surface">
                          {skill.name}
                        </h2>
                        <p className="font-body text-[12px] text-on-surface-variant">
                          {skill.evidences.length === 0
                            ? lang === 'fr'
                              ? 'Aucun justificatif transmis'
                              : 'No proof submitted'
                            : `${skill.evidences.length} ${lang === 'fr' ? 'justificatif(s) enregistré(s)' : 'evidence(s) recorded'}`}
                        </p>
                      </div>
                      <VerificationBadge
                        level={skill.verificationLevel}
                        hasPendingEvidence={hasPendingEvidence}
                      />
                    </div>

                    {skill.evidences.length > 0 && (
                      <div className="flex flex-col gap-2 bg-surface-container-low rounded-[12px] p-3">
                        {skill.evidences.map((ev) => {
                          const safeUrls = extractSafeHttpsUrls(ev.description);
                          return (
                          <div key={ev.id} className="flex flex-col gap-2 text-[12px]">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-mono text-[11px] uppercase text-primary font-semibold">
                                  {formatEvidenceTypeLabel(ev.evidenceType, lang)}
                                </span>{' '}
                                <span className="font-body text-on-surface">· {ev.description}</span>
                                {safeUrls.length > 0 && (
                                  <div className="flex flex-wrap gap-2 mt-1">
                                    {safeUrls.map((safeUrl) => (
                                      <a
                                        key={safeUrl}
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-primary hover:underline"
                                      >
                                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                          open_in_new
                                        </span>
                                        <span>{new URL(safeUrl).hostname}</span>
                                      </a>
                                    ))}
                                  </div>
                                )}
                                <span className="font-label text-[11px] text-on-surface-variant block mt-0.5">
                                  {formatEvidenceStatusLabel(
                                    ev.reviewStatus,
                                    ev.correctionProposal?.status === 'pending',
                                    lang
                                  )}
                                  {ev.createdAt ? ` · ${formatEvidenceDate(ev.createdAt, lang)}` : ''}
                                  {ev.correctionProposal
                                    ? ` · ${lang === 'fr' ? 'Proposition :' : 'Suggested:'} ${ev.correctionProposal.suggestedName} (${formatProposalStatusLabel(ev.correctionProposal.status, lang)})`
                                    : ''}
                                </span>
                              </div>
                              {ev.reviewStatus === 'pending' && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      adminReviewSkillEvidence(
                                        profileSkillId,
                                        ev.id,
                                        'approved',
                                        undefined,
                                        memberUserId
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-[8px] bg-primary text-on-primary font-label text-[11px] font-semibold"
                                  >
                                    {lang === 'fr' ? 'Approuver' : 'Approve'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingTarget({
                                        skillId: profileSkillId,
                                        evidenceId: ev.id,
                                        targetUserId: memberUserId,
                                      });
                                      setRejectReason('');
                                      setRejectError('');
                                      setProposalSkillId(null);
                                    }}
                                    className="px-2.5 py-1 rounded-[8px] border border-border font-label text-[11px] font-semibold text-error"
                                  >
                                    {lang === 'fr' ? 'Refuser' : 'Reject'}
                                  </button>
                                </div>
                              )}
                            </div>

                            {rejectingTarget?.skillId === profileSkillId &&
                              rejectingTarget.evidenceId === ev.id && (
                                <form
                                  noValidate
                                  onSubmit={handleConfirmRejection}
                                  className="bg-surface rounded-[10px] border border-border p-2.5 flex flex-col gap-2"
                                >
                                  <input
                                    type="text"
                                    value={rejectReason}
                                    onChange={(e) => {
                                      setRejectReason(e.target.value);
                                      setRejectError('');
                                    }}
                                    placeholder={
                                      lang === 'fr'
                                        ? 'Motif clair pour le membre (ex. lien privé ou document incomplet)'
                                        : 'Clear reason for member (e.g. private link or incomplete document)'
                                    }
                                    className="w-full min-h-[38px] px-3 rounded-[8px] bg-background border border-border text-[12px]"
                                  />
                                  {rejectError && (
                                    <p className="font-label text-[11px] text-error" role="alert">
                                      {rejectError}
                                    </p>
                                  )}
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setRejectingTarget(null)}
                                      className="px-3 py-1 rounded-[8px] border border-border font-label text-[11px] font-semibold"
                                    >
                                      {lang === 'fr' ? 'Annuler' : 'Cancel'}
                                    </button>
                                    <button
                                      type="submit"
                                      className="px-3 py-1 rounded-[8px] bg-error text-on-error font-label text-[11px] font-semibold"
                                    >
                                      {lang === 'fr' ? 'Confirmer le refus' : 'Confirm rejection'}
                                    </button>
                                  </div>
                                </form>
                              )}
                          </div>
                          );
                        })}
                      </div>
                    )}

                    {isProposingHere && (
                      <form
                        noValidate
                        onSubmit={handleSubmitProposal}
                        className="bg-warning-tint/45 border border-border rounded-[12px] p-3.5 flex flex-col gap-2.5"
                      >
                        <span className="font-label text-[12px] font-semibold text-on-surface">
                          {lang === 'fr'
                            ? 'Proposer une correction (la décision finale reste au membre)'
                            : 'Suggest an adjustment (member keeps final decision)'}
                        </span>
                        <select
                          value={suggestedCatalogId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSuggestedCatalogId(val);
                            const match = catalogs.skills.find((c) => String(c.id) === val);
                            if (match) {
                              setSuggestedCustomName(lang === 'fr' ? match.fr : match.en);
                              setSuggestedType(match.skillType);
                            }
                          }}
                          className="w-full min-h-[38px] px-3 rounded-[8px] bg-surface border border-border text-[12px]"
                        >
                          <option value="">
                            {lang === 'fr' ? '— Choisir dans le catalogue ou saisir ci-dessous —' : '— Pick from catalog or enter below —'}
                          </option>
                          {catalogs.skills.map((sk) => (
                            <option key={sk.id} value={String(sk.id)}>
                              {lang === 'fr' ? sk.fr : sk.en}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={suggestedCustomName}
                          onChange={(e) => {
                            setSuggestedCustomName(e.target.value);
                            setSuggestedCatalogId('');
                            setProposalError('');
                          }}
                          placeholder={lang === 'fr' ? 'Intitulé suggéré' : 'Suggested skill name'}
                          className="w-full min-h-[38px] px-3 rounded-[8px] bg-surface border border-border text-[12px]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={suggestedType}
                            onChange={(e) => setSuggestedType(e.target.value as SkillType)}
                            className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-surface border border-border text-[12px]"
                          >
                            <option value="technical">{lang === 'fr' ? 'Technique' : 'Technical'}</option>
                            <option value="functional">{lang === 'fr' ? 'Fonctionnelle' : 'Functional'}</option>
                            <option value="domain">{lang === 'fr' ? 'Domaine' : 'Domain'}</option>
                          </select>
                          <select
                            value={suggestedLevel}
                            onChange={(e) => setSuggestedLevel(e.target.value as VerificationLevel | '')}
                            className="w-full min-h-[38px] px-2.5 rounded-[8px] bg-surface border border-border text-[12px]"
                          >
                            <option value="">{lang === 'fr' ? 'Niveau inchangé' : 'Keep current tier'}</option>
                            <option value="justified">{lang === 'fr' ? 'Justifiée' : 'Verified'}</option>
                            <option value="evaluated">{lang === 'fr' ? 'Évaluée' : 'Evaluated'}</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={proposalReason}
                          onChange={(e) => {
                            setProposalReason(e.target.value);
                            setProposalError('');
                          }}
                          placeholder={
                            lang === 'fr'
                              ? 'Explication claire pour le membre (ex. le certificat concerne plutôt « Architecture Cloud & DevOps »)'
                              : 'Clear explanation for member (e.g. certificate matches "Cloud Architecture & DevOps" better)'
                          }
                          className="w-full p-2.5 rounded-[8px] bg-surface border border-border text-[12px]"
                        />
                        {proposalError && (
                          <p className="font-label text-[11px] text-error" role="alert">
                            {proposalError}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setProposalSkillId(null)}
                            className="min-h-[34px] px-3 rounded-[8px] border border-border font-label text-[11px] font-semibold"
                          >
                            {lang === 'fr' ? 'Annuler' : 'Cancel'}
                          </button>
                          <button
                            type="submit"
                            className="flex-1 min-h-[34px] rounded-[8px] bg-primary text-on-primary font-label text-[11px] font-semibold"
                          >
                            {lang === 'fr' ? 'Envoyer la proposition au membre' : 'Send suggestion to member'}
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                      <button
                        type="button"
                        onClick={() => adminUpdateSkillStatus(profileSkillId, 'justified', memberUserId)}
                        className="min-h-[36px] px-3 rounded-[10px] bg-primary-tint text-on-primary-tint font-label text-[12px] font-semibold hover:opacity-90"
                      >
                        {lang === 'fr' ? 'Valider (Justifiée)' : 'Approve (Verified)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => adminUpdateSkillStatus(profileSkillId, 'evaluated', memberUserId)}
                        className="min-h-[36px] px-3 rounded-[10px] bg-success-tint text-on-success-tint font-label text-[12px] font-semibold hover:opacity-90"
                      >
                        {lang === 'fr' ? 'Certifier (Évaluée)' : 'Certify (Evaluated)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openProposalEditor(item)}
                        className="min-h-[36px] px-3 rounded-[10px] bg-warning-tint text-on-warning-tint font-label text-[12px] font-semibold hover:opacity-90"
                      >
                        {lang === 'fr' ? 'Proposer un ajustement' : 'Suggest adjustment'}
                      </button>
                      <button
                        type="button"
                        onClick={() => adminUpdateSkillStatus(profileSkillId, 'declared', memberUserId)}
                        className="min-h-[36px] px-3 rounded-[10px] border border-border font-label text-[12px] font-semibold text-on-surface-variant hover:text-on-surface"
                      >
                        {lang === 'fr' ? 'Revenir à Déclarée' : 'Reset to Declared'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Tab 3: Editorial Management */}
        {tab === 'editorial' && (
          <div className="flex flex-col gap-6">
            <form
              noValidate
              onSubmit={handlePublishQuestion}
              className="bg-surface border border-border rounded-[16px] p-5 flex flex-col gap-3.5"
            >
              <h2 className="font-headline text-[18px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Question du jour active' : 'Active daily question'}
              </h2>

              <div className="flex flex-col gap-1">
                <label htmlFor="admin-q-domain" className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Domaine' : 'Domain'}
                </label>
                <input
                  id="admin-q-domain"
                  type="text"
                  value={domainDraft}
                  onChange={(e) => setDomainDraft(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="admin-q-title" className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Énoncé de la question' : 'Question prompt'}
                </label>
                <textarea
                  id="admin-q-title"
                  rows={2}
                  value={questionDraft}
                  onChange={(e) => {
                    setQuestionDraft(e.target.value);
                    setEditorialError('');
                  }}
                  className="w-full p-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="admin-q-sub" className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Note éditoriale' : 'Editorial guidance'}
                </label>
                <input
                  id="admin-q-sub"
                  type="text"
                  value={promptDraft}
                  onChange={(e) => setPromptDraft(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="admin-q-status" className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Statut éditorial' : 'Editorial status'}
                </label>
                <select
                  id="admin-q-status"
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value as EditorialStatus)}
                  className="w-full min-h-[42px] px-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
                >
                  <option value="published">{lang === 'fr' ? 'Publiée (published)' : 'Published'}</option>
                  <option value="draft">{lang === 'fr' ? 'Brouillon (draft)' : 'Draft'}</option>
                  <option value="archived">{lang === 'fr' ? 'Archivée (archived)' : 'Archived'}</option>
                </select>
              </div>

              {editorialError && (
                <p className="rounded-[10px] bg-error-tint text-on-error-tint px-3.5 py-2.5 font-label text-[12px]" role="alert">
                  {editorialError}
                </p>
              )}

              <button
                type="submit"
                className="self-start min-h-[42px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-dark"
              >
                {lang === 'fr' ? 'Publier la question du jour' : 'Publish daily question'}
              </button>
            </form>

            <section className="flex flex-col gap-3">
              <h2 className="font-headline text-[18px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Sélection de contributions à découvrir' : 'Featured contributions curation'}
              </h2>
              {contributions.map((c) => (
                <article
                  key={c.id}
                  className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-title text-[14px] font-semibold text-on-surface truncate">
                        {c.authorPseudonym}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {c.createdAt}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleContributionHighlight(c.id)}
                      className={`min-h-[34px] px-3 rounded-full font-label text-[12px] font-semibold shrink-0 transition-colors ${
                        c.isHighlighted
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-low border border-border text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {c.isHighlighted
                        ? lang === 'fr'
                          ? 'Mise en avant ✓'
                          : 'Featured ✓'
                        : lang === 'fr'
                          ? 'Mettre en avant'
                          : 'Feature on Home'}
                    </button>
                  </div>
                  <p className="font-body text-[13px] text-on-surface-variant line-clamp-2">
                    {c.content}
                  </p>
                </article>
              ))}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
};
