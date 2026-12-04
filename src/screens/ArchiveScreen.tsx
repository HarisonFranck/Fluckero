import React, { useMemo, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { AppShell } from '../components/AppShell';
import {
  EditorialCardSkeleton,
  EmptyStateCard,
  ModalSheet,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import { Contribution, DailyQuestion } from '../types';

type ArchiveTab = 'contributions' | 'suivies' | 'favoris' | 'questions';

export const ArchiveScreen: React.FC = () => {
  const {
    lang,
    t,
    user,
    dailyQuestion,
    pastQuestions,
    contributions,
    bookmarkedIds,
    followedQuestionIds,
    toggleBookmark,
    toggleFollowQuestion,
    publishAnswer,
    publicDataLoading,
    navigate,
  } = useApp();

  const shouldReduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ArchiveTab>('contributions');
  const [selectedContrib, setSelectedContrib] = useState<Contribution | null>(null);
  const [replyPastQuestion, setReplyPastQuestion] = useState<DailyQuestion | null>(null);
  const [pastReplyText, setPastReplyText] = useState('');
  const [pastReplyError, setPastReplyError] = useState<string | null>(null);

  const myContributions = contributions.filter((c) => c.profileId === user.profileId);

  // Include user's own comments on other members' contributions (CDC §4)
  const myComments = useMemo(() => {
    const list: Array<{
      id: string;
      content: string;
      createdAt: string;
      parent: Contribution;
    }> = [];
    contributions.forEach((c) => {
      c.comments.forEach((com) => {
        if (com.profileId === user.profileId) {
          list.push({
            id: com.id,
            content: com.content,
            createdAt: com.createdAt,
            parent: c,
          });
        }
      });
    });
    return list;
  }, [contributions, user.profileId]);

  const allQuestions = useMemo(
    () => (dailyQuestion.id ? [dailyQuestion, ...pastQuestions] : pastQuestions),
    [dailyQuestion, pastQuestions]
  );
  const followedQuestions = allQuestions.filter((q) => followedQuestionIds.includes(q.id));
  const favoriteContributions = contributions.filter((c) => bookmarkedIds.includes(c.id));

  const tabs: Array<{ id: ArchiveTab; label: string; count: number }> = [
    {
      id: 'contributions',
      label: t('tabContributions'),
      count: myContributions.length + myComments.length,
    },
    { id: 'suivies', label: t('tabFollowed'), count: followedQuestions.length },
    { id: 'favoris', label: t('tabFavorites'), count: favoriteContributions.length },
    { id: 'questions', label: t('tabPastQuestions'), count: pastQuestions.length },
  ];

  const handlePastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyPastQuestion) return;
    if (pastReplyText.trim().length < 5) {
      setPastReplyError(
        lang === 'fr'
          ? 'Veuillez rédiger au moins quelques mots pour partager votre réflexion.'
          : 'Please write a brief reflection (at least 5 characters) before publishing.'
      );
      return;
    }
    setPastReplyError(null);
    publishAnswer(pastReplyText, replyPastQuestion.id);
    setPastReplyText('');
    setReplyPastQuestion(null);
    setActiveTab('contributions');
  };

  return (
    <AppShell activeTab="archive">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-[24px] leading-[32px] font-semibold text-on-surface">
          {t('archiveTitle')}
        </h1>
        <p className="font-body text-[14px] leading-[22px] text-on-surface-variant">
          {t('archiveSubtitle')}
        </p>
      </div>

      {/* Internal Tabs */}
      <LayoutGroup id="archive-tabs">
        <div
          role="tablist"
          aria-label={lang === 'fr' ? "Catégories d'archive" : 'Archive categories'}
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative shrink-0 min-h-10 px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'text-on-primary'
                    : 'bg-surface border border-border text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="archive-active-pill"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0.01 }
                        : { type: 'spring', stiffness: 440, damping: 32, mass: 0.8 }
                    }
                    className="absolute inset-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">
                  {tab.label}
                  <span
                    className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                      active ? 'opacity-85' : 'text-on-surface-variant'
                    }`}
                  >
                    {tab.count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Panel 1: Mes contributions (Réponses + Commentaires) */}
      {activeTab === 'contributions' && (
        <section role="tabpanel" className="flex flex-col gap-4">
          {publicDataLoading && myContributions.length === 0 && myComments.length === 0 ? (
            <>
              <EditorialCardSkeleton />
              <EditorialCardSkeleton />
            </>
          ) : myContributions.length === 0 && myComments.length === 0 ? (
            <EmptyStateCard
              icon="edit_note"
              title={
                lang === 'fr'
                  ? 'Aucune contribution publiée'
                  : 'No published contributions yet'
              }
              description={
                lang === 'fr'
                  ? 'Répondez à la question du jour ou commentez un échange pour constituer votre mémoire éditoriale.'
                  : 'Reply to the daily question or join a thread to build your archive.'
              }
              actionLabel={lang === 'fr' ? 'Aller à la question du jour' : 'Go to daily question'}
              onAction={() => navigate('home')}
            />
          ) : (
            <>
              {myContributions.map((item) => (
                <article
                  key={item.id}
                  className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-[11px] font-medium text-primary bg-primary-tint px-2.5 py-1 rounded-full">
                      {item.questionDomain}
                    </span>
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {item.createdAt}
                    </span>
                  </div>
                  <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface text-balance">
                    {lang === 'fr'
                      ? item.questionTitle
                      : item.questionTitleEn || item.questionTitle}
                  </h2>
                  <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
                    {item.content}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {item.comments.length} {t('commentsCount')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedContrib(item)}
                      className="font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
                    >
                      {t('reread')}
                    </button>
                  </div>
                </article>
              ))}

              {myComments.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <h3 className="font-label text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">
                    {lang === 'fr' ? 'Mes commentaires' : 'My comments'}
                  </h3>
                  {myComments.map((mc) => (
                    <article
                      key={mc.id}
                      className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[12px] font-semibold text-on-surface">
                          {lang === 'fr'
                            ? `En réponse à ${mc.parent.authorPseudonym}`
                            : `Reply to ${mc.parent.authorPseudonym}`}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-variant">
                          {mc.createdAt}
                        </span>
                      </div>
                      <p className="font-body text-[14px] text-on-surface-variant">
                        « {mc.content} »
                      </p>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedContrib(mc.parent)}
                          className="font-label text-[12px] font-semibold text-primary"
                        >
                          {t('readDiscussion')}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Panel 2: Discussions suivies (followed_discussions -> question_id) */}
      {activeTab === 'suivies' && (
        <section role="tabpanel" className="flex flex-col gap-3">
          {followedQuestions.length === 0 ? (
            <EmptyStateCard
              icon="bookmark_add"
              title={
                lang === 'fr'
                  ? 'Aucune discussion suivie'
                  : 'No followed discussions'
              }
              description={
                lang === 'fr'
                  ? 'Ouvrez une discussion depuis l’accueil et touchez « Suivre » pour la retrouver ici.'
                  : 'Open any discussion from Home and tap “Follow” to track it here.'
              }
            />
          ) : (
            followedQuestions.map((q) => {
              const qContribs = contributions.filter((c) => c.questionId === q.id);
              const firstContrib = qContribs[0];
              return (
                <article
                  key={q.id}
                  className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-[11px] font-medium text-primary bg-primary-tint px-2.5 py-1 rounded-full">
                      {lang === 'fr' ? q.domain : q.domainEn}
                    </span>
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {lang === 'fr' ? q.dateLabel : q.dateLabelEn}
                    </span>
                  </div>
                  <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                    {lang === 'fr' ? q.question : q.questionEn}
                  </h2>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {qContribs.length}{' '}
                    {lang === 'fr' ? 'contribution(s) actives' : 'active contribution(s)'}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <button
                      type="button"
                      onClick={() => toggleFollowQuestion(q.id)}
                      className="font-label text-[12px] font-semibold text-on-surface-variant hover:text-error"
                    >
                      {lang === 'fr' ? 'Ne plus suivre' : 'Unfollow'}
                    </button>
                    {firstContrib && (
                      <button
                        type="button"
                        onClick={() => setSelectedContrib(firstContrib)}
                        className="font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
                      >
                        {t('readDiscussion')}
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Panel 3: Favoris */}
      {activeTab === 'favoris' && (
        <section role="tabpanel" className="flex flex-col gap-3">
          {favoriteContributions.length === 0 ? (
            <EmptyStateCard
              icon="bookmarks"
              title={
                lang === 'fr'
                  ? 'Aucun favori enregistré'
                  : 'No bookmarked replies'
              }
              description={
                lang === 'fr'
                  ? 'Enregistrez les réponses les plus marquantes depuis l’accueil pour les relire à tête reposée.'
                  : 'Bookmark thoughtful replies from Home to revisit them later.'
              }
            />
          ) : (
            favoriteContributions.map((item) => (
              <article
                key={item.id}
                className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      item.profileId !== user.profileId &&
                      navigate('profil', { memberId: item.profileId })
                    }
                    className="font-title text-[14px] font-semibold text-on-surface hover:text-primary"
                  >
                    {item.authorPseudonym}
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {item.createdAt}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(item.id)}
                      aria-label={lang === 'fr' ? 'Retirer des favoris' : 'Remove bookmark'}
                      className="text-primary hover:opacity-75"
                    >
                      <span className="material-symbols-outlined material-symbols-filled text-[18px]">
                        bookmark
                      </span>
                    </button>
                  </div>
                </div>
                <p className="font-body text-[14px] leading-[22px] text-on-surface-variant">
                  « {item.content} »
                </p>
              </article>
            ))
          )}
        </section>
      )}

      {/* Panel 4: Questions passées */}
      {activeTab === 'questions' && (
        <section role="tabpanel" className="flex flex-col gap-3">
          {pastQuestions.length === 0 ? (
            <EmptyStateCard
              icon="history"
              title={
                lang === 'fr'
                  ? 'Aucune question archivée pour le moment'
                  : 'No archived questions yet'
              }
            />
          ) : (
            pastQuestions.map((q) => (
            <article
              key={q.id}
              className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-2.5"
            >
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                {lang === 'fr' ? q.dateLabel : q.dateLabelEn} · {q.baseResponseCount}{' '}
                {t('responsesCount')}
              </span>
              <h2 className="font-headline text-[20px] leading-[28px] font-semibold text-on-surface text-balance">
                {lang === 'fr' ? q.question : q.questionEn}
              </h2>
              <p className="font-body text-[13px] text-on-surface-variant">
                {lang === 'fr' ? q.prompt : q.promptEn}
              </p>
              <div className="pt-2 border-t border-border flex justify-end">
                <button
                  type="button"
                  onClick={() => setReplyPastQuestion(q)}
                  className="font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
                >
                  {lang === 'fr' ? 'Contribuer à cette question' : 'Add a reflection'}
                </button>
              </div>
            </article>
            ))
          )}
        </section>
      )}

      {/* Modal: Read Archived Contribution */}
      <ModalSheet
        open={Boolean(selectedContrib)}
        onClose={() => setSelectedContrib(null)}
        title={
          selectedContrib
            ? `${selectedContrib.authorPseudonym} · ${selectedContrib.createdAt}`
            : ''
        }
      >
        {selectedContrib && (
          <div className="flex flex-col gap-4">
            <p className="font-mono text-[12px] text-primary">
              {lang === 'fr'
                ? selectedContrib.questionTitle
                : selectedContrib.questionTitleEn || selectedContrib.questionTitle}
            </p>
            <p className="font-body text-[15px] leading-[24px] text-on-surface">
              {selectedContrib.content}
            </p>
            <div className="pt-3 border-t border-border flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-on-surface-variant">
                {selectedContrib.comments.length} {t('commentsCount')}
              </span>
              {selectedContrib.comments.map((com) => (
                <div
                  key={com.id}
                  className="bg-surface-container-low rounded-[12px] p-3 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-title text-[13px] font-semibold text-on-surface">
                      {com.authorPseudonym}
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {com.createdAt}
                    </span>
                  </div>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {com.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Modal: Reply to Past Question */}
      <ModalSheet
        open={Boolean(replyPastQuestion)}
        onClose={() => {
          setReplyPastQuestion(null);
          setPastReplyError(null);
        }}
        title={lang === 'fr' ? 'Contribuer à une question passée' : 'Reply to past question'}
      >
        {replyPastQuestion && (
          <form noValidate onSubmit={handlePastSubmit} className="flex flex-col gap-4">
            <p className="font-headline text-[16px] font-semibold text-on-surface">
              {lang === 'fr' ? replyPastQuestion.question : replyPastQuestion.questionEn}
            </p>
            <textarea
              rows={4}
              value={pastReplyText}
              onChange={(e) => {
                setPastReplyText(e.target.value);
                setPastReplyError(null);
              }}
              placeholder={
                lang === 'fr' ? 'Votre réflexion sous pseudonyme...' : 'Your pseudonymous reflection...'
              }
              className="w-full p-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
            {pastReplyError && (
              <p className="rounded-[10px] bg-error-tint text-on-error-tint px-3 py-2 font-label text-[12px]" role="alert">
                {pastReplyError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyPastQuestion(null)}
                className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[14px] font-semibold"
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
              >
                {lang === 'fr' ? 'Publier' : 'Publish'}
              </button>
            </div>
          </form>
        )}
      </ModalSheet>
    </AppShell>
  );
};
