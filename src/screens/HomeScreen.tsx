import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppShell } from '../components/AppShell';
import {
  Avatar,
  EditorialCardSkeleton,
  EmptyStateCard,
  ModalSheet,
  SkeletonBlock,
  VerificationBadge,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import { Contribution, EditorialTopic } from '../types';

export const HomeScreen: React.FC = () => {
  const {
    lang,
    t,
    user,
    members,
    editorialTopics,
    dailyQuestion,
    contributions,
    bookmarkedIds,
    followedQuestionIds,
    publicDataLoading,
    pushPermission,
    softPushDismissed,
    setPushPromptOpen,
    dismissPushPrompt,
    toggleBookmark,
    toggleFollowQuestion,
    toggleReaction,
    publishAnswer,
    addComment,
    reportContent,
    navigate,
    pendingDiscussionRequestsCount,
    pendingRevealRequestsCount,
  } = useApp();

  const shouldReduceMotion = useReducedMotion();
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [activeDiscussion, setActiveDiscussion] = useState<Contribution | null>(null);
  const [activeTopic, setActiveTopic] = useState<EditorialTopic | null>(null);
  const [commentText, setCommentText] = useState('');

  const todayContributions = dailyQuestion.id
    ? contributions.filter((c) => c.questionId === dailyQuestion.id)
    : [];
  const totalResponseCount = dailyQuestion.baseResponseCount + todayContributions.length;

  const featuredMember = members[0];
  const featuredTopSkill = featuredMember?.skills[0];
  const featuredSecondarySkill = featuredMember?.skills[1];

  const handleReplySubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!dailyQuestion.id) return;
    if (replyText.trim().length < 5) {
      setReplyError(
        lang === 'fr'
          ? 'Veuillez rédiger votre réponse (5 caractères minimum) avant de publier.'
          : 'Please write your reply (at least 5 characters) before publishing.'
      );
      return;
    }
    setReplyError(null);
    publishAnswer(replyText.trim());
    setReplyText('');
    setReplyOpen(false);
  };

  const handleCommentSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeDiscussion || !commentText.trim()) return;
    addComment(activeDiscussion.id, commentText.trim());
    setCommentText('');
  };

  const currentDiscussion = activeDiscussion
    ? contributions.find((c) => c.id === activeDiscussion.id) ?? activeDiscussion
    : null;

  const showPushInviteCard =
    user.isAuthenticated &&
    (pushPermission === 'default' || pushPermission === 'ios-needs-install') &&
    !softPushDismissed;

  const desktopAside = (
    <>
      <div className="bg-surface border border-border rounded-[16px] p-5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar
            src={user.avatarUrl}
            initials={user.initials}
            alt={user.pseudonym || 'Fluckero'}
            size="md"
          />
          <div className="min-w-0">
            <p className="font-title text-[15px] font-semibold text-on-surface truncate">
              {user.pseudonym || 'Fluckero'}
            </p>
            <p className="font-mono text-[11px] text-on-surface-variant">
              {t('protectedIdentity')}
            </p>
          </div>
        </div>
        {user.bio && (
          <p className="font-body text-[13px] leading-[20px] text-on-surface-variant">
            {user.bio}
          </p>
        )}
        <div className="pt-3 border-t border-border flex flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('demande-discussion')}
            className="w-full flex items-center justify-between text-left px-3 py-2 rounded-[10px] hover:bg-surface-container-low transition-colors"
          >
            <span className="font-label text-[13px] font-medium text-on-surface">
              {t('discussionRequests')}
            </span>
            <span className="font-mono text-[12px] text-primary tabular-nums">
              {pendingDiscussionRequestsCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('mon-compte')}
            className="w-full flex items-center justify-between text-left px-3 py-2 rounded-[10px] hover:bg-surface-container-low transition-colors"
          >
            <span className="font-label text-[13px] font-medium text-on-surface">
              {t('revealRequests')}
            </span>
            <span className="font-mono text-[12px] text-primary tabular-nums">
              {pendingRevealRequestsCount}
            </span>
          </button>
        </div>
      </div>

      {showPushInviteCard && (
        <div className="bg-surface border border-primary/20 rounded-[16px] p-4 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                notifications_active
              </span>
              <span className="font-title text-[13px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Alertes choisies' : 'Thoughtful alerts'}
              </span>
            </div>
            <button
              type="button"
              onClick={dismissPushPrompt}
              aria-label={lang === 'fr' ? 'Ignorer' : 'Dismiss'}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <p className="font-body text-[12.5px] leading-[18px] text-on-surface-variant">
            {lang === 'fr'
              ? 'Soyez prévenu dès la publication de la question du jour ou d’une demande de discussion.'
              : 'Get notified when the daily question is published or a peer messages you.'}
          </p>
          <button
            type="button"
            onClick={() => setPushPromptOpen(true)}
            className="w-full min-h-[36px] px-3 rounded-[10px] bg-primary-tint text-on-primary-tint font-label text-[12px] font-semibold hover:bg-surface-container transition-colors"
          >
            {lang === 'fr' ? 'Configurer les notifications' : 'Configure notifications'}
          </button>
        </div>
      )}

      <div className="bg-surface-container-low border border-border rounded-[16px] p-5 flex flex-col gap-2">
        <span className="font-mono text-[11px] text-primary uppercase tracking-wider">
          {lang === 'fr' ? 'Philosophie Fluckero' : 'Fluckero Principle'}
        </span>
        <p className="font-body text-[13px] leading-[20px] text-on-surface-variant">
          {lang === 'fr'
            ? 'Pas de fil infini : une question par jour et des échanges choisis pour privilégier la qualité.'
            : 'No infinite feed: one daily question and curated exchanges built for depth.'}
        </p>
      </div>
    </>
  );

  return (
    <AppShell activeTab="home" aside={desktopAside}>
      {/* Section 1: Question du jour */}
      <section aria-labelledby="section-question-jour" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h1
            id="section-question-jour"
            className="font-label text-[12px] leading-[16px] font-semibold text-on-surface-variant uppercase tracking-wider"
          >
            {t('dailyQuestionLabel')}
          </h1>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            {lang === 'fr' ? dailyQuestion.dateLabel : dailyQuestion.dateLabelEn}
          </span>
        </div>

        {publicDataLoading && !dailyQuestion.id ? (
          <div className="bg-surface border border-border rounded-[16px] p-6 flex flex-col gap-4">
            <div className="flex justify-between">
              <SkeletonBlock className="h-6 w-28 rounded-full" />
              <SkeletonBlock className="h-5 w-20" />
            </div>
            <SkeletonBlock className="h-7 w-11/12" />
            <SkeletonBlock className="h-5 w-3/4" />
            <SkeletonBlock className="h-11 w-full rounded-[12px]" />
          </div>
        ) : !dailyQuestion.id ? (
          <EmptyStateCard
            icon="edit_calendar"
            title={
              lang === 'fr'
                ? 'Aucune question publiée pour aujourd’hui'
                : 'No daily question published yet'
            }
            description={
              lang === 'fr'
                ? 'La prochaine question éditoriale apparaîtra ici dès sa publication par l’équipe Fluckero.'
                : 'The next editorial question will appear here once published.'
            }
          />
        ) : (
          <article className="bg-primary text-on-primary rounded-[16px] p-6 flex flex-col gap-4 shadow-sm">
            <header className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold text-on-primary bg-primary-dark px-3 py-1 rounded-full">
                {lang === 'fr' ? dailyQuestion.domain : dailyQuestion.domainEn}
              </span>
              <span className="font-mono text-[12px] text-on-primary tabular-nums">
                {totalResponseCount} {t('responsesCount')}
              </span>
            </header>

            <div className="flex flex-col gap-2">
              <h2 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-semibold text-on-primary text-balance">
                {lang === 'fr' ? dailyQuestion.question : dailyQuestion.questionEn}
              </h2>
              <p className="font-body text-[14px] leading-[22px] text-primary-tint text-pretty">
                {lang === 'fr' ? dailyQuestion.prompt : dailyQuestion.promptEn}
              </p>
            </div>

            <footer className="flex items-center justify-between gap-3 pt-1">
              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                onClick={() => setReplyOpen(true)}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-[12px] bg-surface text-on-surface font-label text-[14px] font-semibold transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-surface focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  edit_note
                </span>
                <span>{t('replyToQuestion')}</span>
              </motion.button>
            </footer>
          </article>
        )}
      </section>

      {showPushInviteCard && (
        <div className="lg:hidden bg-surface border border-primary/20 rounded-[16px] p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-[10px] bg-primary-tint text-primary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                notifications_active
              </span>
            </span>
            <div className="min-w-0">
              <p className="font-title text-[13px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Alertes nouveaux messages' : 'New message alerts'}
              </p>
              <p className="font-body text-[12px] leading-[17px] text-on-surface-variant">
                {pushPermission === 'ios-needs-install'
                  ? lang === 'fr'
                    ? 'Ajoutez à l’écran d’accueil iOS pour activer les alertes.'
                    : 'Add to iOS Home Screen to unlock message alerts.'
                  : lang === 'fr'
                    ? 'Soyez prévenu sur votre mobile à chaque nouveau message.'
                    : 'Get alerted on your device when a new message arrives.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPushPromptOpen(true)}
              className="min-h-[34px] px-3 rounded-[9px] bg-primary text-on-primary font-label text-[11.5px] font-semibold hover:bg-primary-dark"
            >
              {lang === 'fr' ? 'Activer' : 'Enable'}
            </button>
            <button
              type="button"
              onClick={dismissPushPrompt}
              aria-label={lang === 'fr' ? 'Ignorer' : 'Dismiss'}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Section 2: Réponses intéressantes */}
      <section aria-labelledby="section-reponses" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="section-reponses" className="font-headline text-[20px] leading-[28px] font-semibold text-on-surface">
            {t('interestingReplies')}
          </h2>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            {t('dailySelection')}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {publicDataLoading && todayContributions.length === 0 ? (
            <>
              <EditorialCardSkeleton />
              <EditorialCardSkeleton />
            </>
          ) : todayContributions.length === 0 ? (
            <EmptyStateCard
              icon="forum"
              title={
                lang === 'fr'
                  ? 'Soyez le premier à répondre aujourd’hui'
                  : 'Be the first to share a perspective today'
              }
              description={
                lang === 'fr'
                  ? 'Votre réponse est publiée sous pseudonyme, sans révéler votre identité réelle.'
                  : 'Your reply is published pseudonymously without exposing your real identity.'
              }
              actionLabel={dailyQuestion.id ? t('replyToQuestion') : undefined}
              onAction={dailyQuestion.id ? () => setReplyOpen(true) : undefined}
            />
          ) : (
            todayContributions.map((contrib) => {
              const isBookmarked = bookmarkedIds.includes(contrib.id);
              const hasReacted = contrib.reactionProfileIds.includes(user.profileId);
              const canOpenProfile = contrib.profileId !== user.profileId;
              return (
                <article
                  key={contrib.id}
                  className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-3 transition-colors hover:border-primary/25"
                >
                  <header className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        canOpenProfile
                          ? navigate('profil', { memberId: contrib.profileId })
                          : navigate('mon-compte')
                      }
                      className="flex items-center gap-3 min-w-0 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                    >
                      <Avatar
                        src={contrib.authorAvatar}
                        initials={contrib.authorInitials}
                        alt={`Avatar de ${contrib.authorPseudonym}`}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h3 className="font-title text-[14px] font-semibold text-on-surface group-hover:text-primary transition-colors truncate">
                          {contrib.authorPseudonym}
                        </h3>
                        <p className="font-label text-[11px] font-medium text-on-surface-variant truncate">
                          {contrib.authorDomain}
                        </p>
                      </div>
                    </button>

                    <VerificationBadge level={contrib.verificationBadge} />
                  </header>

                  <div>
                    <p className="font-body text-[14px] leading-[22px] text-on-surface text-pretty">
                      {contrib.content}
                    </p>
                  </div>

                  <footer className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <div className="flex items-center gap-1.5">
                      <motion.button
                        type="button"
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.88 }}
                        onClick={() => toggleReaction(contrib.id)}
                        aria-pressed={hasReacted}
                        aria-label={lang === 'fr' ? 'Soutenir cette idée' : 'Endorse this idea'}
                        className={`inline-flex items-center gap-1 font-mono text-[12px] tabular-nums px-2.5 py-1.5 rounded-full transition-colors ${
                          hasReacted
                            ? 'text-primary bg-primary-tint'
                            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[16px] ${
                            hasReacted ? 'material-symbols-filled' : ''
                          }`}
                          aria-hidden="true"
                        >
                          thumb_up
                        </span>
                        <span>{contrib.reactionProfileIds.length}</span>
                      </motion.button>

                      <button
                        type="button"
                        onClick={() => setActiveDiscussion(contrib)}
                        className="inline-flex items-center gap-1.5 font-mono text-[12px] text-on-surface-variant hover:text-primary tabular-nums px-2 py-1.5 rounded-md transition-colors"
                        aria-label={`${contrib.comments.length} ${t('commentsCount')}`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          forum
                        </span>
                        <span>{contrib.comments.length}</span>
                      </button>

                      <motion.button
                        type="button"
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.85 }}
                        aria-label={
                          lang === 'fr'
                            ? 'Enregistrer cette réponse en favori'
                            : 'Bookmark this reply'
                        }
                        aria-pressed={isBookmarked}
                        onClick={() => toggleBookmark(contrib.id)}
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isBookmarked
                            ? 'text-primary bg-primary-tint'
                            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[18px] ${
                            isBookmarked ? 'material-symbols-filled' : ''
                          }`}
                          aria-hidden="true"
                        >
                          {isBookmarked ? 'bookmark' : 'bookmark_border'}
                        </span>
                      </motion.button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveDiscussion(contrib)}
                      className="shrink-0 inline-flex items-center gap-1 min-h-[36px] font-label text-[12px] font-semibold text-primary hover:text-primary-dark transition-colors rounded-sm px-1"
                    >
                      <span>{t('readDiscussion')}</span>
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </footer>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Section 2b: Actualités et sujets à découvrir */}
      {(publicDataLoading || editorialTopics.some((topic) => topic.status === 'published')) && (
        <section aria-labelledby="section-actualites" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="section-actualites" className="font-headline text-[20px] leading-[28px] font-semibold text-on-surface">
              {t('editorialTopics')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {publicDataLoading && editorialTopics.length === 0 ? (
              <>
                <EditorialCardSkeleton />
                <EditorialCardSkeleton />
              </>
            ) : (
              editorialTopics
                .filter((topic) => topic.status === 'published')
                .map((topic) => (
                  <article
                    key={topic.id}
                    className="bg-surface border border-border rounded-[16px] p-4 flex flex-col justify-between gap-3 transition-colors hover:border-primary/25"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveTopic(topic)}
                      className="text-left flex flex-col gap-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                    >
                      <div className="flex items-center gap-2 font-mono text-[11px] text-on-surface-variant">
                        <span className="text-primary font-semibold">
                          {lang === 'fr' ? topic.domain : topic.domainEn}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{topic.readTimeMinutes} min</span>
                      </div>
                      <h3 className="font-title text-[15px] leading-[21px] font-semibold text-on-surface group-hover:text-primary transition-colors text-balance">
                        {lang === 'fr' ? topic.title : topic.titleEn}
                      </h3>
                      <p className="font-body text-[13px] leading-[20px] text-on-surface-variant text-pretty">
                        {lang === 'fr' ? topic.summary : topic.summaryEn}
                      </p>
                    </button>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                      <button
                        type="button"
                        onClick={() => setActiveTopic(topic)}
                        className="font-label text-[12px] font-semibold text-on-surface hover:text-primary"
                      >
                        {lang === 'fr' ? 'Lire le sujet' : 'Read brief'}
                      </button>
                      {topic.discussionContributionId && (
                        <button
                          type="button"
                          onClick={() => {
                            const found = contributions.find(
                              (c) => c.id === topic.discussionContributionId
                            );
                            if (found) setActiveDiscussion(found);
                          }}
                          className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
                        >
                          <span>{lang === 'fr' ? 'Discussion' : 'Discussion'}</span>
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            arrow_forward
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                ))
            )}
          </div>
        </section>
      )}

      {/* Section 3: À découvrir */}
      {featuredMember && (
        <section aria-labelledby="section-decouvrir" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="section-decouvrir" className="font-headline text-[20px] leading-[28px] font-semibold text-on-surface">
              {t('toDiscover')}
            </h2>
            <button
              type="button"
              onClick={() => navigate('cercle')}
              className="font-label text-[12px] font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              {t('exploreCircle')}
            </button>
          </div>

          <motion.button
            type="button"
            whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
            onClick={() => navigate('profil', { memberId: featuredMember.id })}
            className="text-left bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-3 transition-colors hover:bg-surface-container-low hover:border-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <header className="flex items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  src={featuredMember.avatarUrl}
                  initials={featuredMember.initials}
                  alt={`Avatar de ${featuredMember.pseudonym}`}
                  size="md"
                />
                <div className="min-w-0">
                  <h3 className="font-title text-[16px] font-semibold text-on-surface">
                    {featuredMember.pseudonym}
                  </h3>
                  <p className="font-label text-[11px] font-medium text-on-surface-variant">
                    {lang === 'fr'
                      ? `${featuredMember.sector || featuredMember.domain} · ${featuredMember.yearsExperience} ans d'exp.`
                      : `${featuredMember.sectorEn || featuredMember.domainEn} · ${featuredMember.yearsExperience} yrs exp.`}
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </header>

            <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
              {lang === 'fr' ? featuredMember.tagline : featuredMember.taglineEn}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {featuredSecondarySkill && (
                <span className="font-label text-[11px] font-medium bg-surface-container-low text-on-surface px-2.5 py-1 rounded-full border border-border">
                  {lang === 'fr'
                    ? featuredSecondarySkill.name
                    : featuredSecondarySkill.nameEn || featuredSecondarySkill.name}
                </span>
              )}
              {featuredTopSkill && (
                <VerificationBadge
                  level={featuredTopSkill.verificationLevel}
                  hasPendingEvidence={featuredTopSkill.evidences.some(
                    (ev) => ev.reviewStatus === 'pending'
                  )}
                  prefix={
                    lang === 'fr'
                      ? featuredTopSkill.name
                      : featuredTopSkill.nameEn || featuredTopSkill.name
                  }
                />
              )}
              {!featuredTopSkill && featuredMember.domain && (
                <span className="font-label text-[11px] font-medium bg-surface-container-low text-on-surface px-2.5 py-1 rounded-full border border-border">
                  {lang === 'fr' ? featuredMember.domain : featuredMember.domainEn}
                </span>
              )}
            </div>
          </motion.button>
        </section>
      )}

      {/* Modal: Reply to Question du jour */}
      <ModalSheet
        open={replyOpen}
        onClose={() => {
          setReplyOpen(false);
          setReplyError(null);
        }}
        title={t('replyToQuestion')}
      >
        <form noValidate onSubmit={handleReplySubmit} className="flex flex-col gap-4">
          <div className="bg-surface-container-low rounded-[12px] p-3.5 flex flex-col gap-1">
            <span className="font-mono text-[11px] text-primary">
              {lang === 'fr' ? dailyQuestion.domain : dailyQuestion.domainEn}
            </span>
            <p className="font-headline text-[16px] font-semibold text-on-surface">
              {lang === 'fr' ? dailyQuestion.question : dailyQuestion.questionEn}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="reply-textarea" className="font-label text-[12px] font-semibold text-on-surface">
                {lang === 'fr'
                  ? `Votre réponse sous le pseudonyme ${user.pseudonym}`
                  : `Your reply as ${user.pseudonym}`}
              </label>
              <span className="font-mono text-[11px] text-on-surface-variant">
                {lang === 'fr' ? 'Identité masquée' : 'Identity hidden'}
              </span>
            </div>
            <textarea
              id="reply-textarea"
              rows={4}
              maxLength={1200}
              value={replyText}
              onChange={(e) => {
                setReplyText(e.target.value);
                setReplyError(null);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleReplySubmit();
                }
              }}
              placeholder={
                lang === 'fr'
                  ? 'Partagez un exemple concret, une leçon ou une nuance...'
                  : 'Share a concrete example, lesson learned, or nuance...'
              }
              className="w-full p-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] leading-[22px] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant tabular-nums">
              <span>{lang === 'fr' ? '⌘/Ctrl + Entrée pour publier' : '⌘/Ctrl + Enter to publish'}</span>
              <span>{replyText.length}/1200</span>
            </div>
            {replyError && (
              <p className="rounded-[10px] bg-error-tint text-on-error-tint px-3 py-2 font-label text-[12px]" role="alert">
                {replyError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setReplyOpen(false)}
              className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[14px] font-semibold text-on-surface hover:bg-surface-container-low"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={!replyText.trim()}
              className="min-h-[44px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark disabled:opacity-50"
            >
              {lang === 'fr' ? 'Publier la réponse' : 'Publish reply'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Modal: Editorial Topic Reader */}
      <ModalSheet
        open={Boolean(activeTopic)}
        onClose={() => setActiveTopic(null)}
        title={
          activeTopic
            ? lang === 'fr'
              ? activeTopic.domain
              : activeTopic.domainEn
            : ''
        }
      >
        {activeTopic && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 font-mono text-[12px] text-on-surface-variant">
              <span>{lang === 'fr' ? 'Sélection éditoriale' : 'Editorial brief'}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTopic.readTimeMinutes} min</span>
            </div>
            <h3 className="font-headline text-[20px] leading-[28px] font-semibold text-on-surface">
              {lang === 'fr' ? activeTopic.title : activeTopic.titleEn}
            </h3>
            <div className="font-body text-[14px] leading-[23px] text-on-surface-variant whitespace-pre-line">
              {lang === 'fr' ? activeTopic.fullText : activeTopic.fullTextEn}
            </div>
            {activeTopic.discussionContributionId && (
              <button
                type="button"
                onClick={() => {
                  const found = contributions.find((c) => c.id === activeTopic.discussionContributionId);
                  setActiveTopic(null);
                  if (found) setActiveDiscussion(found);
                }}
                className="mt-2 w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
              >
                {lang === 'fr' ? 'Ouvrir la discussion associée' : 'Open related discussion'}
              </button>
            )}
          </div>
        )}
      </ModalSheet>

      {/* Modal: Discussion Thread */}
      <ModalSheet
        open={Boolean(currentDiscussion)}
        onClose={() => setActiveDiscussion(null)}
        title={lang === 'fr' ? 'Discussion' : 'Discussion'}
      >
        {currentDiscussion && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const authorId = currentDiscussion.profileId;
                  setActiveDiscussion(null);
                  if (authorId !== user.profileId) {
                    navigate('profil', { memberId: authorId });
                  } else {
                    navigate('mon-compte');
                  }
                }}
                className="flex items-center gap-3 text-left group"
              >
                <Avatar
                  src={currentDiscussion.authorAvatar}
                  initials={currentDiscussion.authorInitials}
                  alt={currentDiscussion.authorPseudonym}
                />
                <div>
                  <p className="font-title text-[14px] font-semibold text-on-surface group-hover:text-primary">
                    {currentDiscussion.authorPseudonym}
                  </p>
                  <p className="font-label text-[11px] text-on-surface-variant">
                    {currentDiscussion.authorDomain}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFollowQuestion(currentDiscussion.questionId)}
                  className={`min-h-[36px] px-3 rounded-full font-label text-[12px] font-semibold transition-colors ${
                    followedQuestionIds.includes(currentDiscussion.questionId)
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface border border-border hover:bg-surface-container'
                  }`}
                >
                  {followedQuestionIds.includes(currentDiscussion.questionId)
                    ? lang === 'fr'
                      ? 'Question suivie'
                      : 'Following'
                    : lang === 'fr'
                      ? 'Suivre'
                      : 'Follow'}
                </button>
                {currentDiscussion.profileId !== user.profileId && (
                  <button
                    type="button"
                    onClick={() =>
                      reportContent(
                        lang === 'fr' ? 'Contribution signalée' : 'Reported contribution',
                        {
                          type: 'contribution',
                          id: currentDiscussion.id,
                          label: `${currentDiscussion.authorPseudonym} : ${currentDiscussion.content.slice(0, 60)}...`,
                        }
                      )
                    }
                    aria-label={lang === 'fr' ? 'Signaler cette contribution' : 'Report contribution'}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-error-tint hover:text-on-error-tint"
                  >
                    <span className="material-symbols-outlined text-[18px]">flag</span>
                  </button>
                )}
              </div>
            </div>

            <div className="bg-surface-container-low rounded-[12px] p-4 flex flex-col gap-1.5">
              <span className="font-mono text-[11px] text-on-surface-variant">
                {lang === 'fr' ? currentDiscussion.questionTitle : currentDiscussion.questionTitleEn || currentDiscussion.questionTitle}
              </span>
              <p className="font-body text-[14px] leading-[22px] text-on-surface">
                {currentDiscussion.content}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="font-label text-[12px] font-semibold text-on-surface-variant">
                {currentDiscussion.comments.length} {t('commentsCount')}
              </h3>
              {currentDiscussion.comments.length === 0 ? (
                <p className="font-body text-[13px] text-on-surface-variant">
                  {lang === 'fr'
                    ? 'Aucun commentaire pour le moment. Lancez l’échange sous pseudonyme.'
                    : 'No comments yet. Start the discussion pseudonymously.'}
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {currentDiscussion.comments
                    .filter((com) => com.moderationStatus === 'visible')
                    .map((com) => (
                      <div
                        key={com.id}
                        className="bg-surface border border-border rounded-[12px] p-3.5 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (com.profileId !== user.profileId) {
                                setActiveDiscussion(null);
                                navigate('profil', { memberId: com.profileId });
                              }
                            }}
                            className="font-title text-[13px] font-semibold text-on-surface hover:text-primary"
                          >
                            {com.authorPseudonym}
                          </button>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-on-surface-variant">
                              {com.createdAt}
                            </span>
                            {com.profileId !== user.profileId && (
                              <button
                                type="button"
                                onClick={() =>
                                  reportContent(
                                    lang === 'fr' ? 'Commentaire signalé' : 'Reported comment',
                                    {
                                      type: 'comment',
                                      id: com.id,
                                      label: `${com.authorPseudonym} : ${com.content.slice(0, 50)}...`,
                                    }
                                  )
                                }
                                aria-label={lang === 'fr' ? 'Signaler ce commentaire' : 'Report comment'}
                                className="text-on-surface-variant hover:text-error"
                              >
                                <span className="material-symbols-outlined text-[15px]">flag</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="font-body text-[13px] leading-[20px] text-on-surface-variant">
                          {com.content}
                        </p>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <form noValidate onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-2 border-t border-border">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? `Commenter en tant que ${user.pseudonym}...`
                    : `Comment as ${user.pseudonym}...`
                }
                className="flex-1 min-h-[44px] px-4 rounded-full bg-background border border-border text-on-surface font-body text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                aria-label={lang === 'fr' ? 'Envoyer le commentaire' : 'Post comment'}
                className="w-11 h-11 rounded-full bg-primary text-on-primary inline-flex items-center justify-center hover:bg-primary-dark disabled:opacity-50 shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  send
                </span>
              </button>
            </form>
          </div>
        )}
      </ModalSheet>
    </AppShell>
  );
};
