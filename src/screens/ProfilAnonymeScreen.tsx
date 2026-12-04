import React, { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Avatar, ModalSheet, VerificationBadge } from '../components/UI';
import { useApp } from '../context/AppContext';

export const ProfilAnonymeScreen: React.FC = () => {
  const {
    lang,
    t,
    user,
    members,
    selectedMemberId,
    goBack,
    navigate,
    conversations,
    discussionRequests,
    revealRequests,
    sendDiscussionRequest,
    sendRevealRequest,
    isRevealedWith,
    loadRevealedProfileForMember,
    blockMember,
    reportContent,
    contributions,
  } = useApp();

  const member = members.find((m) => m.id === selectedMemberId) ?? members[0];
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [introText, setIntroText] = useState('');
  const [introError, setIntroError] = useState<string | null>(null);
  const [revealModalOpen, setRevealModalOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [verificationInfoOpen, setVerificationInfoOpen] = useState(false);
  const [checkedRevealForId, setCheckedRevealForId] = useState<string | null>(null);

  const revealed = member ? isRevealedWith(member.id) : false;

  useEffect(() => {
    if (
      member &&
      revealed &&
      checkedRevealForId !== member.id &&
      !member.privateProfile.fullName &&
      !member.privateProfile.professionalRole &&
      !member.privateProfile.contactEmail
    ) {
      setCheckedRevealForId(member.id);
      void loadRevealedProfileForMember(member.id);
    }
  }, [checkedRevealForId, loadRevealedProfileForMember, member, revealed]);

  if (!member) return null;

  const existingConv = conversations.find((c) => c.memberId === member.id);
  const pendingOutgoingReq = discussionRequests.find(
    (r) => r.senderProfileId === user.profileId && r.receiverProfileId === member.id && r.status === 'pending'
  );
  const pendingReveal = revealRequests.find(
    (r) =>
      r.status === 'pending' &&
      ((r.requesterProfileId === user.profileId && r.recipientProfileId === member.id) ||
        (r.requesterProfileId === member.id && r.recipientProfileId === user.profileId))
  );
  const memberContribs = contributions.filter((c) => c.profileId === member.id);

  const handleChatAction = () => {
    if (existingConv) {
      navigate('conversation', { conversationId: existingConv.id });
    } else {
      setChatModalOpen(true);
    }
  };

  const handleSendChatRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (introText.trim().length < 5) {
      setIntroError(
        lang === 'fr'
          ? 'Veuillez rédiger un court message d’introduction (5 caractères minimum).'
          : 'Please write a brief introduction message (at least 5 characters).'
      );
      return;
    }
    setIntroError(null);
    sendDiscussionRequest(member.id, introText.trim());
    setIntroText('');
    setChatModalOpen(false);
  };

  return (
    <AppShell
      activeTab="cercle"
      hideMobileHeader
      pageTitle={member.pseudonym}
      pageSubtitle={t('anonymousProfile')}
    >
      {/* Contextual Detail Header (Sticky on mobile, clean inline toolbar on desktop) */}
      <div className="sticky top-0 z-30 lg:static -mt-5 lg:mt-0 -mx-4 sm:-mx-5 lg:mx-0 bg-background/85 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none border-b border-border lg:border-none px-4 sm:px-5 lg:px-0 py-3 lg:py-0 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goBack}
          aria-label={lang === 'fr' ? 'Retour au Cercle' : 'Back to Circle'}
          className="inline-flex items-center justify-center gap-2 min-w-11 h-11 lg:px-4 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
          <span className="hidden lg:inline font-label text-[13px] font-semibold">
            {lang === 'fr' ? 'Retour' : 'Back'}
          </span>
        </button>
        <span className="lg:hidden font-title text-[16px] font-semibold text-on-surface">
          {t('anonymousProfile')}
        </span>
        <button
          type="button"
          onClick={() => setOptionsOpen(true)}
          aria-label={lang === 'fr' ? 'Options du profil' : 'Profile options'}
          className="inline-flex items-center justify-center gap-1.5 min-w-11 h-11 lg:px-4 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            more_horiz
          </span>
          <span className="hidden lg:inline font-label text-[13px] font-semibold">
            {lang === 'fr' ? 'Options' : 'Options'}
          </span>
        </button>
      </div>

      {/* Main Profile Content */}
      <div className="flex flex-col gap-8">
        {/* Identity Header (Anonymous) */}
        <section className="bg-surface border border-border rounded-[16px] p-6 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Avatar
              src={member.avatarUrl}
              initials={member.initials}
              alt={`Avatar de ${member.pseudonym}`}
              size="xl"
            />
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[20px] leading-[28px] font-semibold text-on-surface">
                {member.pseudonym}
              </h1>
              <span className="font-mono text-[12px] text-on-surface-variant">
                {t('protectedIdentity')} · {t('memberSince')} {member.memberSince}
              </span>
              <span className="font-label text-[12px] font-medium text-primary">
                {lang === 'fr' ? `${member.domain} · ${member.sector}` : `${member.domainEn} · ${member.sectorEn}`}
              </span>
            </div>
          </div>

          <p className="font-body text-[14px] leading-[22px] text-on-surface text-pretty">
            {lang === 'fr' ? member.bio : member.bioEn}
          </p>

          {/* Mutual Reveal Real Identity Banner if accepted */}
          {revealed && (
            <div className="bg-success-tint border border-success/20 rounded-[12px] p-4 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-on-success-tint">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  verified_user
                </span>
                <span className="font-label text-[12px] font-semibold">{t('revealActive')}</span>
              </div>
              {member.privateProfile.fullName && (
                <p className="font-title text-[15px] font-semibold text-on-surface mt-1">
                  {member.privateProfile.fullName}
                </p>
              )}
              {(member.privateProfile.professionalRole ||
                member.privateProfile.organization ||
                member.privateProfile.city ||
                member.privateProfile.country) && (
                <p className="font-body text-[13px] text-on-surface-variant">
                  {[
                    member.privateProfile.professionalRole,
                    member.privateProfile.organization,
                    [member.privateProfile.city, member.privateProfile.country].filter(Boolean).join(', '),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {member.privateProfile.contactEmail && (
                <p className="font-mono text-[12px] text-on-surface-variant">
                  {member.privateProfile.contactEmail}
                </p>
              )}
            </div>
          )}

          {/* Two Distinct Actions: Discuss freely vs Optional Reveal */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={handleChatAction}
              disabled={Boolean(pendingOutgoingReq)}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-primary-dark disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                chat_bubble_outline
              </span>
              <span>
                {existingConv
                  ? lang === 'fr'
                    ? 'Ouvrir la conversation'
                    : 'Open conversation'
                  : pendingOutgoingReq
                    ? lang === 'fr'
                      ? 'Demande de discussion envoyée'
                      : 'Discussion request sent'
                    : t('requestChat')}
              </span>
            </button>

            {!revealed && (
              <button
                type="button"
                onClick={() => setRevealModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[12px] bg-surface text-on-surface border border-border font-label text-[14px] font-semibold transition-colors hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  visibility
                </span>
                <span>
                  {pendingReveal
                    ? pendingReveal.recipientProfileId === user.profileId
                      ? lang === 'fr'
                        ? 'Accepter sa demande de Reveal'
                        : 'Accept their Reveal request'
                      : lang === 'fr'
                        ? 'Demande de Reveal en attente'
                        : 'Reveal request pending'
                    : t('requestReveal')}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Expertises & Validation Status */}
        <section aria-labelledby="profil-expertises" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="profil-expertises" className="font-headline text-[20px] font-semibold text-on-surface">
              {t('expertises')}
            </h2>
            <button
              type="button"
              onClick={() => setVerificationInfoOpen(true)}
              className="font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
            >
              {lang === 'fr' ? 'Niveaux de preuve' : 'Verification levels'}
            </button>
          </div>

          <div className="bg-surface border border-border rounded-[16px] divide-y divide-border">
            {member.skills.map((skill) => {
              const hasPending = skill.evidences.some((ev) => ev.reviewStatus === 'pending');
              return (
                <div key={skill.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-title text-[14px] font-semibold text-on-surface">
                      {lang === 'fr' ? skill.name : skill.nameEn || skill.name}
                    </span>
                    <span className="font-body text-[13px] text-on-surface-variant">
                      {lang === 'fr' ? skill.description : skill.descriptionEn || skill.description}
                    </span>
                  </div>
                  <VerificationBadge
                    level={skill.verificationLevel}
                    hasPendingEvidence={hasPending}
                    onClick={() => setVerificationInfoOpen(true)}
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Anonymous Experiences */}
        <section aria-labelledby="profil-experiences" className="flex flex-col gap-3">
          <h2 id="profil-experiences" className="font-headline text-[20px] font-semibold text-on-surface">
            {t('anonymizedExperiences')}
          </h2>
          <div className="flex flex-col gap-3">
            {member.experiences.map((exp) => (
              <div
                key={exp.id}
                className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-1"
              >
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  {lang === 'fr' ? exp.title : exp.titleEn || exp.title}
                </span>
                {(exp.organizationLabel || exp.durationLabel) && (
                  <span className="font-mono text-[12px] text-on-surface-variant">
                    {[
                      lang === 'fr' ? exp.organizationLabel : exp.organizationLabelEn || exp.organizationLabel,
                      lang === 'fr' ? exp.durationLabel : exp.durationLabelEn || exp.durationLabel,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                )}
                <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty pt-1">
                  {lang === 'fr' ? exp.description : exp.descriptionEn || exp.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Interests */}
        <section aria-labelledby="profil-interets" className="flex flex-col gap-3">
          <h2 id="profil-interets" className="font-headline text-[20px] font-semibold text-on-surface">
            {t('interests')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {(lang === 'fr' ? member.interests : member.interestsEn).map((interest) => (
              <span
                key={interest}
                className="font-label text-[12px] font-semibold bg-surface border border-border text-on-surface px-3 py-1.5 rounded-full"
              >
                {interest}
              </span>
            ))}
          </div>
        </section>

        {/* Recent Contributions */}
        {memberContribs.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-headline text-[20px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Contributions récentes' : 'Recent contributions'}
            </h2>
            {memberContribs.map((c) => (
              <article
                key={c.id}
                className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-2"
              >
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {c.questionDomain} · {c.createdAt}
                </span>
                <p className="font-body text-[14px] leading-[22px] text-on-surface">
                  {c.content}
                </p>
              </article>
            ))}
          </section>
        )}
      </div>

      {/* Modal: Send Discussion Request */}
      <ModalSheet
        open={chatModalOpen}
        onClose={() => {
          setChatModalOpen(false);
          setIntroError(null);
        }}
        title={lang === 'fr' ? `Discuter avec ${member.pseudonym}` : `Chat with ${member.pseudonym}`}
      >
        <form noValidate onSubmit={handleSendChatRequest} className="flex flex-col gap-4">
          <p className="font-body text-[14px] text-on-surface-variant">
            {lang === 'fr'
              ? 'Votre identité réelle reste masquée. Rédigez un court message d’introduction.'
              : 'Your real identity remains hidden. Write a brief introduction message.'}
          </p>
          <textarea
            rows={4}
            value={introText}
            onChange={(e) => {
              setIntroText(e.target.value);
              setIntroError(null);
            }}
            placeholder={
              lang === 'fr'
                ? `Bonjour ${member.pseudonym}, votre retour d'expérience m'intéresse...`
                : `Hello ${member.pseudonym}, I found your perspective insightful...`
            }
            className="w-full p-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
          {introError && (
            <p className="rounded-[10px] bg-error-tint text-on-error-tint px-3 py-2 font-label text-[12px]" role="alert">
              {introError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setChatModalOpen(false)}
              className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[14px] font-semibold"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
            >
              {lang === 'fr' ? 'Envoyer la demande' : 'Send request'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Modal: Reveal Consent */}
      <ModalSheet
        open={revealModalOpen}
        onClose={() => setRevealModalOpen(false)}
        title={lang === 'fr' ? 'Demander un Reveal mutuel' : 'Request a mutual Reveal'}
      >
        <div className="flex flex-col gap-4">
          <div className="bg-surface-container-low rounded-[12px] p-4 flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-primary">
              {lang === 'fr' ? 'Règle de confidentialité Fluckero' : 'Fluckero Privacy Rule'}
            </span>
            <p className="font-body text-[13px] leading-[20px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Le Reveal est strictement facultatif et exige un accord réciproque. En cas de refus, aucune donnée personnelle n’est partagée.'
                : 'Reveal is strictly optional and requires mutual consent. If declined, zero personal data is ever exposed.'}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRevealModalOpen(false)}
              className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[14px] font-semibold"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={() => {
                sendRevealRequest(member.id);
                setRevealModalOpen(false);
              }}
              className="min-h-[44px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
            >
              {pendingReveal && pendingReveal.recipientProfileId === user.profileId
                ? lang === 'fr'
                  ? 'Accepter le Reveal'
                  : 'Accept Reveal'
                : lang === 'fr'
                  ? 'Envoyer la demande'
                  : 'Send Reveal request'}
            </button>
          </div>
        </div>
      </ModalSheet>

      {/* Modal: Verification Levels Explanation */}
      <ModalSheet
        open={verificationInfoOpen}
        onClose={() => setVerificationInfoOpen(false)}
        title={lang === 'fr' ? 'Niveaux de vérification' : 'Verification levels'}
      >
        <div className="flex flex-col gap-3">
          <div className="p-3.5 rounded-[12px] border border-border flex flex-col gap-1">
            <VerificationBadge level="evaluated" />
            <p className="font-body text-[13px] text-on-surface-variant mt-1">
              {lang === 'fr'
                ? 'Niveau 3 — La compétence a fait l’objet d’une évaluation pratique ou étude de cas.'
                : 'Level 3 — Skill validated through a practical test or case study.'}
            </p>
          </div>
          <div className="p-3.5 rounded-[12px] border border-border flex flex-col gap-1">
            <VerificationBadge level="justified" />
            <p className="font-body text-[13px] text-on-surface-variant mt-1">
              {lang === 'fr'
                ? 'Niveau 2 — Des justificatifs confidentiels (diplôme, portfolio) ont été examinés par Fluckero sans être publiés.'
                : 'Level 2 — Confidential proofs (diploma, portfolio) reviewed by Fluckero without public exposure.'}
            </p>
          </div>
          <div className="p-3.5 rounded-[12px] border border-border flex flex-col gap-1">
            <VerificationBadge level="declared" />
            <p className="font-body text-[13px] text-on-surface-variant mt-1">
              {lang === 'fr'
                ? 'Niveau 1 — Compétence déclarée par le membre sans vérification documentaire.'
                : 'Level 1 — Self-declared skill without documentary verification.'}
            </p>
          </div>
          <div className="p-3.5 rounded-[12px] bg-primary-tint/45 border border-border flex flex-col gap-2">
            <p className="font-body text-[12.5px] leading-[18px] text-on-surface">
              {lang === 'fr'
                ? 'Vous souhaitez faire vérifier vos propres compétences ? Ouvrez votre espace Mon Compte et cliquez sur « Vérifier » face à chaque compétence.'
                : 'Want to verify your own skills? Open My Account and click “Verify” next to any skill.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setVerificationInfoOpen(false);
                navigate('mon-compte');
              }}
              className="self-start min-h-[36px] px-3.5 rounded-[10px] bg-primary text-on-primary font-label text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                verified_user
              </span>
              <span>
                {lang === 'fr' ? 'Vérifier mes compétences' : 'Verify my skills'}
              </span>
            </button>
          </div>
        </div>
      </ModalSheet>

      {/* Modal: Profile Options (Block / Report) */}
      <ModalSheet
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        title={lang === 'fr' ? 'Options' : 'Options'}
      >
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              reportContent(lang === 'fr' ? 'Profil signalé' : 'Profile reported', {
                type: 'profile',
                id: member.id,
                label: member.pseudonym,
              });
              setOptionsOpen(false);
            }}
            className="w-full text-left px-4 py-3 rounded-[12px] border border-border font-label text-[14px] font-semibold text-on-surface hover:bg-surface-container-low"
          >
            {lang === 'fr' ? 'Signaler ce profil' : 'Report this profile'}
          </button>
          <button
            type="button"
            onClick={() => {
              setOptionsOpen(false);
              blockMember(member.id);
            }}
            className="w-full text-left px-4 py-3 rounded-[12px] bg-error-tint text-on-error-tint font-label text-[14px] font-semibold hover:opacity-90"
          >
            {lang === 'fr' ? `Bloquer ${member.pseudonym}` : `Block ${member.pseudonym}`}
          </button>
        </div>
      </ModalSheet>
    </AppShell>
  );
};
