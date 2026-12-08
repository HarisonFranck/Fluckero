import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MessagePushBanner } from '../components/PermissionPrompts';
import {
  Avatar,
  EditorialCardSkeleton,
  EmptyStateCard,
  ModalSheet,
} from '../components/UI';
import { useApp } from '../context/AppContext';

export const MessagerieScreen: React.FC = () => {
  const {
    lang,
    t,
    navigate,
    allMembers,
    conversations,
    pendingDiscussionRequestsCount,
    publicDataLoading,
    isRevealedWith,
    markConversationRead,
  } = useApp();

  const [query, setQuery] = useState('');

  const filteredConvs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((conv) => {
      const member = allMembers.find((m) => m.id === conv.memberId);
      if (!member) return false;
      if (!q) return true;
      const lastMsg = conv.messages[conv.messages.length - 1]?.content ?? '';
      return (
        member.pseudonym.toLowerCase().includes(q) ||
        lastMsg.toLowerCase().includes(q)
      );
    });
  }, [allMembers, conversations, query]);

  return (
    <AppShell
      activeTab="messagerie"
      hideMobileHeader
      pageTitle={t('messages')}
      pageSubtitle={
        lang === 'fr'
          ? 'Discussions anonymes et demandes en cours'
          : 'Anonymous chats and pending requests'
      }
    >
      {/* Contextual Header */}
      <div className="sticky top-0 z-30 lg:static -mt-5 lg:mt-0 -mx-4 sm:-mx-5 lg:mx-0 bg-background/85 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none border-b border-border lg:border-none px-4 sm:px-5 lg:px-0 py-3 lg:py-0 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label={lang === 'fr' ? 'Retour à Home' : 'Back to Home'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-[20px] lg:text-[24px] leading-[28px] lg:leading-[32px] font-semibold text-on-surface">
            {t('messages')}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => navigate('demande-discussion')}
          className="inline-flex items-center gap-1.5 min-h-10 px-3.5 py-1.5 rounded-full bg-primary-tint text-on-primary-tint font-label text-[12px] font-semibold hover:bg-surface-container transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t('requests')}</span>
          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-primary text-on-primary font-mono text-[11px] tabular-nums">
            {pendingDiscussionRequestsCount}
          </span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex flex-col gap-4">
        <MessagePushBanner />

        {/* Search Conversations */}
        <div className="relative">
          <span
            className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchConversation')}
            aria-label={t('searchConversation')}
            className="w-full min-h-[44px] pl-10 pr-3 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        {/* Conversations List */}
        <section aria-label={lang === 'fr' ? 'Liste des conversations' : 'Conversation list'} className="flex flex-col gap-2">
          {publicDataLoading && conversations.length === 0 ? (
            <>
              <EditorialCardSkeleton />
              <EditorialCardSkeleton />
            </>
          ) : filteredConvs.length === 0 ? (
            <EmptyStateCard
              icon="chat_bubble_outline"
              title={
                lang === 'fr'
                  ? 'Aucune conversation active'
                  : 'No active conversations'
              }
              description={
                lang === 'fr'
                  ? 'Découvrez des membres dans Le Cercle et envoyez une demande de discussion sous pseudonyme.'
                  : 'Discover peers in The Circle and send a pseudonymous discussion request.'
              }
              actionLabel={lang === 'fr' ? 'Explorer Le Cercle' : 'Explore The Circle'}
              onAction={() => navigate('cercle')}
            />
          ) : (
            filteredConvs.map((conv) => {
              const member = allMembers.find((m) => m.id === conv.memberId);
              if (!member) return null;
              const lastMsg = conv.messages[conv.messages.length - 1]?.content ?? '';
              const revealed = isRevealedWith(member.id);

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    markConversationRead(conv.id);
                    navigate('conversation', { conversationId: conv.id });
                  }}
                  className="text-left bg-surface border border-border rounded-[16px] p-4 flex items-center gap-3 hover:bg-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="relative shrink-0">
                    <Avatar
                      src={member.avatarUrl}
                      initials={member.initials}
                      alt={`Avatar de ${member.pseudonym}`}
                      size="md"
                    />
                    {conv.unreadCount > 0 && (
                      <span
                        className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-primary ring-2 ring-surface"
                        aria-label={lang === 'fr' ? 'Message non lu' : 'Unread message'}
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 min-w-0">
                        <h2 className="font-title text-[16px] font-semibold text-on-surface truncate">
                          {member.pseudonym}
                        </h2>
                        {revealed && (
                          <span
                            className="material-symbols-outlined text-[16px] text-success shrink-0"
                            aria-label={t('revealActive')}
                          >
                            verified_user
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-mono text-[12px] tabular-nums shrink-0 ${
                          conv.unreadCount > 0 ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        {conv.lastTimestamp}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`font-body text-[14px] truncate ${
                          conv.unreadCount > 0
                            ? 'text-on-surface font-medium'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {lastMsg}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-primary text-on-primary font-mono text-[11px] tabular-nums shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </section>
      </div>
    </AppShell>
  );
};

export const DemandeDiscussionScreen: React.FC = () => {
  const {
    lang,
    t,
    user,
    allMembers,
    navigate,
    discussionRequests,
    respondToDiscussionRequest,
    cancelDiscussionRequest,
    conversations,
  } = useApp();

  const incomingPending = discussionRequests.filter(
    (r) => r.receiverProfileId === user.profileId && r.status === 'pending'
  );
  const outgoingPending = discussionRequests.filter(
    (r) => r.senderProfileId === user.profileId && r.status === 'pending'
  );
  const resolved = discussionRequests.filter(
    (r) =>
      (r.receiverProfileId === user.profileId || r.senderProfileId === user.profileId) &&
      r.status !== 'pending'
  );

  const primaryReq = incomingPending[0];
  const primaryMember = primaryReq
    ? allMembers.find((m) => m.id === primaryReq.senderProfileId)
    : null;

  return (
    <AppShell
      activeTab="messagerie"
      hideMobileHeader
      hideMobileDock
      pageTitle={t('discussionRequestTitle')}
      pageSubtitle={
        lang === 'fr'
          ? 'Accepter ou refuser les demandes entrantes'
          : 'Accept or decline incoming requests'
      }
    >
      {/* Contextual Header */}
      <div className="sticky top-0 z-30 lg:static -mt-5 lg:mt-0 -mx-4 sm:-mx-5 lg:mx-0 bg-background/85 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none border-b border-border lg:border-none px-4 sm:px-5 lg:px-0 py-3 lg:py-0 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('messagerie')}
          aria-label={lang === 'fr' ? 'Retour aux messages' : 'Back to messages'}
          className="inline-flex items-center justify-center gap-2 min-w-11 h-11 lg:px-4 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
          <span className="hidden lg:inline font-label text-[13px] font-semibold">
            {t('messages')}
          </span>
        </button>
        <h1 className="font-title text-[16px] lg:text-[20px] font-semibold text-on-surface">
          {t('discussionRequestTitle')}
        </h1>
        <div className="w-11 lg:w-20" />
      </div>

      {/* Request Content */}
      <div className="flex flex-col gap-6">
        {incomingPending.length === 0 ? (
          <div className="bg-surface border border-border rounded-[16px] p-6 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[32px] text-primary">
              mark_chat_read
            </span>
            <p className="font-body text-[14px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Aucune nouvelle demande de discussion en attente.'
                : 'No pending discussion requests right now.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('messagerie')}
              className="min-h-[44px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold"
            >
              {lang === 'fr' ? 'Voir mes conversations' : 'View conversations'}
            </button>
          </div>
        ) : (
          incomingPending.map((req) => {
            const member = allMembers.find((m) => m.id === req.senderProfileId);
            if (!member) return null;
            const topSkill = member.skills[0];
            return (
              <div
                key={req.id}
                className="bg-surface border border-border rounded-[16px] p-6 flex flex-col gap-4"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    src={member.avatarUrl}
                    initials={member.initials}
                    alt={`Avatar de ${member.pseudonym}`}
                    size="lg"
                  />
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-[20px] font-semibold text-on-surface">
                      {member.pseudonym}
                    </h2>
                    <span className="font-label text-[11px] font-medium text-on-primary-tint bg-primary-tint px-2.5 py-1 rounded-full self-start">
                      {lang === 'fr' ? member.domain : member.domainEn}
                      {topSkill
                        ? ` · ${
                            topSkill.verificationLevel === 'evaluated'
                              ? t('evaluated')
                              : topSkill.verificationLevel === 'justified'
                                ? t('justified')
                                : t('declared')
                          }`
                        : ''}
                    </span>
                  </div>
                </div>

                <div className="bg-surface-container-low rounded-[12px] p-4 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-medium text-on-surface-variant">
                    {t('introMessageLabel')}
                  </span>
                  <p className="font-body text-[14px] leading-[22px] text-on-surface text-pretty">
                    « {req.introMessage} »
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('profil', { memberId: member.id })}
                    className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
                  >
                    <span>{t('viewAnonymousProfile')}</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    {req.createdAt}
                  </span>
                </div>

                {incomingPending.length > 1 && (
                  <div className="pt-2 border-t border-border flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => respondToDiscussionRequest(req.id, true)}
                      className="flex-1 min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-dark"
                    >
                      {t('acceptDiscussion')}
                    </button>
                    <button
                      type="button"
                      onClick={() => respondToDiscussionRequest(req.id, false)}
                      className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[13px] font-semibold text-on-surface hover:bg-surface-container-low"
                    >
                      {t('decline')}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}

        {outgoingPending.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Demandes envoyées en attente' : 'Sent pending requests'}
            </span>
            {outgoingPending.map((req) => {
              const member = allMembers.find((m) => m.id === req.receiverProfileId);
              if (!member) return null;
              return (
                <div
                  key={req.id}
                  className="bg-surface border border-border rounded-[12px] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold text-on-surface">
                      {member.pseudonym}
                    </p>
                    <p className="font-body text-[12px] text-on-surface-variant truncate">
                      « {req.introMessage} »
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => cancelDiscussionRequest(req.id)}
                    className="min-h-[34px] px-3 rounded-[10px] border border-border font-label text-[12px] font-semibold text-on-surface-variant hover:text-on-surface shrink-0"
                  >
                    {lang === 'fr' ? 'Annuler' : 'Cancel'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {resolved.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Demandes traitées' : 'Handled requests'}
            </span>
            {resolved.map((req) => {
              const peerId =
                req.senderProfileId === user.profileId
                  ? req.receiverProfileId
                  : req.senderProfileId;
              const member = allMembers.find((m) => m.id === peerId);
              const conv = conversations.find((c) => c.memberId === peerId);
              if (!member) return null;
              return (
                <div
                  key={req.id}
                  className="bg-surface border border-border rounded-[12px] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-title text-[14px] font-semibold text-on-surface">
                      {member.pseudonym}
                    </p>
                    <p className="font-label text-[12px] text-on-surface-variant">
                      {req.status === 'accepted'
                        ? lang === 'fr'
                          ? 'Conversation ouverte sous pseudonyme'
                          : 'Conversation opened pseudonymously'
                        : req.status === 'cancelled'
                          ? lang === 'fr'
                            ? 'Demande annulée'
                            : 'Request cancelled'
                          : lang === 'fr'
                            ? 'Demande refusée'
                            : 'Request rejected'}
                    </p>
                  </div>
                  {req.status === 'accepted' && conv && (
                    <button
                      type="button"
                      onClick={() => navigate('conversation', { conversationId: conv.id })}
                      className="font-label text-[12px] font-semibold text-primary shrink-0"
                    >
                      {lang === 'fr' ? 'Ouvrir' : 'Open'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Accept / Decline Footer for Primary Pending Request */}
      {primaryReq && primaryMember && (
        <footer className="sticky bottom-0 lg:static -mx-4 sm:-mx-5 lg:mx-0 px-4 sm:px-5 lg:px-0 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:py-0 border-t border-border lg:border-t-0 bg-surface/90 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => respondToDiscussionRequest(primaryReq.id, true)}
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark transition-colors"
          >
            <span>{t('acceptDiscussion')}</span>
          </button>

          <button
            type="button"
            onClick={() => respondToDiscussionRequest(primaryReq.id, false)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[12px] bg-surface text-on-surface border border-border font-label text-[14px] font-semibold hover:bg-surface-container-low transition-colors"
          >
            <span>{t('decline')}</span>
          </button>
        </footer>
      )}
    </AppShell>
  );
};

export const ConversationScreen: React.FC = () => {
  const {
    lang,
    t,
    user,
    allMembers,
    navigate,
    conversations,
    selectedConversationId,
    sendMessage,
    markConversationRead,
    revealRequests,
    sendRevealRequest,
    respondToRevealRequest,
    revokeRevealRequest,
    loadRevealedProfileForMember,
    isRevealedWith,
    blockMember,
    reportContent,
  } = useApp();

  const conv =
    conversations.find((c) => c.id === selectedConversationId) ?? conversations[0];
  const member = conv ? allMembers.find((m) => m.id === conv.memberId) : null;

  const [draft, setDraft] = useState('');
  const [revealOpen, setRevealOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [shareFields, setShareFields] = useState(user.privacy.revealFields);
  const [checkedRevealForId, setCheckedRevealForId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (conv && conv.unreadCount > 0) {
      markConversationRead(conv.id);
    }
  }, [conv, markConversationRead]);

  useEffect(() => {
    if (
      member &&
      isRevealedWith(member.id) &&
      checkedRevealForId !== member.id &&
      !member.privateProfile.fullName &&
      !member.privateProfile.professionalRole &&
      !member.privateProfile.contactEmail
    ) {
      setCheckedRevealForId(member.id);
      void loadRevealedProfileForMember(member.id);
    }
  }, [checkedRevealForId, isRevealedWith, loadRevealedProfileForMember, member]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conv?.messages.length]);

  if (!conv || !member) {
    return (
      <AppShell
        activeTab="messagerie"
        hideMobileHeader
        hideMobileDock
        pageTitle={t('messages')}
      >
        <div className="min-h-[50vh] flex flex-col items-center justify-center p-6 bg-surface border border-border rounded-[16px] gap-4">
          <p className="font-body text-[15px] text-on-surface-variant">
            {lang === 'fr' ? 'Conversation introuvable.' : 'Conversation not found.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('messagerie')}
            className="min-h-[44px] px-5 rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold"
          >
            {t('messages')}
          </button>
        </div>
      </AppShell>
    );
  }

  const revealed = isRevealedWith(member.id);
  const activeRevealReq = revealRequests.find(
    (r) =>
      r.status !== 'revoked' &&
      r.status !== 'cancelled' &&
      r.status !== 'rejected' &&
      ((r.requesterProfileId === user.profileId && r.recipientProfileId === member.id) ||
        (r.requesterProfileId === member.id && r.recipientProfileId === user.profileId))
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(conv.id, draft);
    setDraft('');
  };

  return (
    <AppShell
      activeTab="messagerie"
      hideMobileHeader
      hideMobileDock
      pageTitle={member.pseudonym}
      pageSubtitle={revealed ? t('revealActive') : t('anonymousExchange')}
    >
      <div className="flex flex-col lg:bg-surface lg:border lg:border-border lg:rounded-[16px] lg:overflow-hidden lg:min-h-[calc(100vh-9rem)]">
        {/* Chat Header */}
        <div className="sticky top-0 lg:static z-30 -mt-5 lg:mt-0 -mx-4 sm:-mx-5 lg:mx-0 bg-background/90 lg:bg-surface backdrop-blur-xl lg:backdrop-blur-none border-b border-border px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => navigate('messagerie')}
              aria-label={lang === 'fr' ? 'Retour aux messages' : 'Back to messages'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('profil', { memberId: member.id })}
              className="flex items-center gap-2 min-w-0 text-left group"
            >
              <Avatar
                src={member.avatarUrl}
                initials={member.initials}
                alt={`Avatar de ${member.pseudonym}`}
                size="md"
              />
              <div className="min-w-0">
                <h1 className="font-title text-[16px] font-semibold text-on-surface truncate group-hover:text-primary">
                  {member.pseudonym}
                </h1>
                <span className="font-label text-[11px] font-medium text-on-surface-variant">
                  {revealed
                    ? member.privateProfile.fullName ||
                      member.privateProfile.professionalRole ||
                      t('revealActive')
                    : t('anonymousExchange')}
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setRevealOpen(true)}
              className={`inline-flex items-center gap-1 min-h-10 px-3 py-1 rounded-full font-label text-[12px] font-semibold transition-colors ${
                revealed
                  ? 'bg-success-tint text-on-success-tint'
                  : 'bg-primary-tint text-on-primary-tint hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {revealed ? 'verified_user' : 'visibility'}
              </span>
              <span>{revealed ? (lang === 'fr' ? 'Révélé' : 'Revealed') : 'Reveal'}</span>
            </button>

            <button
              type="button"
              onClick={() => setOptionsOpen(true)}
              aria-label={lang === 'fr' ? 'Options de conversation' : 'Conversation options'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                more_vert
              </span>
            </button>
          </div>
        </div>

        {/* Optional Reveal Reminder Banner */}
        {!revealed && (
          <div className="-mx-4 sm:-mx-5 lg:mx-0 bg-surface-container-low border-b border-border px-4 sm:px-5 py-2 flex items-center justify-between gap-2">
            <p className="font-body text-[11px] text-on-surface-variant">
              {t('revealReminder')}
            </p>
            <button
              type="button"
              onClick={() => setRevealOpen(true)}
              className="font-label text-[11px] font-semibold text-primary shrink-0"
            >
              {t('learnMore')}
            </button>
          </div>
        )}

        <MessagePushBanner compact />

        {/* Conversation Messages */}
        <div className="flex-1 px-1 sm:px-2 lg:px-5 py-5 pb-24 lg:pb-6 flex flex-col gap-4">
        <div className="self-center">
          <span className="font-mono text-[12px] text-on-surface-variant bg-surface-container-low px-3 py-1 rounded-full">
            {lang === 'fr' ? "Aujourd'hui" : 'Today'}
          </span>
        </div>

        {conv.messages.map((msg) => {
          const isMe = msg.senderProfileId === user.profileId;
          return (
            <React.Fragment key={msg.id}>
              {msg.isNewDivider && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-border" />
                  <span className="font-label text-[11px] font-medium text-primary">
                    {t('newMessageDivider')}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                </div>
              )}
              <div
                className={`flex flex-col gap-1 max-w-[82%] ${
                  isMe ? 'self-end items-end' : 'items-start'
                }`}
              >
                <div
                  className={`px-4 py-3 rounded-[20px] ${
                    isMe
                      ? 'bg-primary text-on-primary rounded-tr-[6px]'
                      : 'bg-surface border border-border text-on-surface rounded-tl-[6px]'
                  }`}
                >
                  <p
                    className={`font-body text-[14px] leading-[22px] text-pretty ${
                      isMe ? 'text-on-primary' : 'text-on-surface'
                    }`}
                  >
                    {msg.content}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-on-surface-variant tabular-nums px-1">
                  {msg.createdAt}
                </span>
              </div>
            </React.Fragment>
          );
        })}
          <div ref={bottomRef} />
        </div>

        {/* Composer Bar */}
        <footer className="fixed bottom-0 inset-x-0 lg:sticky lg:bottom-0 z-30 bg-surface/90 lg:bg-surface backdrop-blur-xl lg:backdrop-blur-none border-t border-border px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:py-3.5">
          <form noValidate onSubmit={handleSend} className="max-w-[680px] lg:max-w-none mx-auto flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t('writeMessagePlaceholder')}
              aria-label={t('writeMessagePlaceholder')}
              className="flex-1 min-h-[44px] px-4 rounded-full bg-background border border-border text-on-surface font-body text-[14px] placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label={lang === 'fr' ? 'Envoyer le message' : 'Send message'}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary text-on-primary hover:bg-primary-dark disabled:opacity-50 transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                send
              </span>
            </button>
          </form>
        </footer>
      </div>

      {/* Modal: Reveal Flow */}
      <ModalSheet
        open={revealOpen}
        onClose={() => setRevealOpen(false)}
        title={
          revealed
            ? lang === 'fr'
              ? 'Identité révélée'
              : 'Revealed identity'
            : lang === 'fr'
              ? 'Mécanisme de Reveal mutuel'
              : 'Mutual Reveal flow'
        }
      >
        {revealed ? (
          <div className="flex flex-col gap-4">
            <div className="bg-success-tint rounded-[12px] p-4 flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-success-tint">
                {t('revealActive')}
              </span>
              {member.privateProfile.fullName && (
                <p className="font-headline text-[20px] font-semibold text-on-surface mt-1">
                  {member.privateProfile.fullName}
                </p>
              )}
              {member.privateProfile.professionalRole && (
                <p className="font-body text-[14px] text-on-surface">
                  {member.privateProfile.professionalRole}
                </p>
              )}
              {(member.privateProfile.organization ||
                member.privateProfile.city ||
                member.privateProfile.country) && (
                <p className="font-body text-[13px] text-on-surface-variant">
                  {[
                    member.privateProfile.organization,
                    [member.privateProfile.city, member.privateProfile.country]
                      .filter(Boolean)
                      .join(', '),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {member.privateProfile.contactEmail && (
                <p className="font-mono text-[12px] text-on-surface-variant mt-1">
                  {member.privateProfile.contactEmail}
                </p>
              )}
            </div>
            <p className="font-body text-[13px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Vos informations autorisées ont également été partagées avec ' + member.pseudonym + '.'
                : 'Your authorized details have also been shared with ' + member.pseudonym + '.'}
            </p>
            {activeRevealReq && (
              <button
                type="button"
                onClick={() => {
                  revokeRevealRequest(activeRevealReq.id);
                  setRevealOpen(false);
                }}
                className="w-full min-h-[42px] rounded-[12px] border border-error/40 bg-error-tint text-on-error-tint font-label text-[13px] font-semibold"
              >
                {lang === 'fr' ? 'Révoquer le Reveal' : 'Revoke Reveal'}
              </button>
            )}
          </div>
        ) : activeRevealReq?.status === 'pending' && activeRevealReq.recipientProfileId === user.profileId ? (
          <div className="flex flex-col gap-4">
            <p className="font-body text-[14px] text-on-surface">
              {lang === 'fr'
                ? `${member.pseudonym} souhaite découvrir votre identité réelle et partager la sienne.`
                : `${member.pseudonym} wants to mutually reveal real identities.`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  respondToRevealRequest(activeRevealReq.id, true, shareFields);
                  setRevealOpen(false);
                }}
                className="flex-1 min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold"
              >
                {lang === 'fr' ? 'Accepter le Reveal' : 'Accept Reveal'}
              </button>
              <button
                type="button"
                onClick={() => {
                  respondToRevealRequest(activeRevealReq.id, false);
                  setRevealOpen(false);
                }}
                className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[14px] font-semibold"
              >
                {t('decline')}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="font-body text-[14px] leading-[22px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Choisissez les informations à partager uniquement si ' +
                  member.pseudonym +
                  ' accepte également le Reveal.'
                : 'Select the details to share only if ' +
                  member.pseudonym +
                  ' also accepts the Reveal.'}
            </p>

            <div className="flex flex-col gap-2">
              {(
                [
                  { key: 'fullName', label: lang === 'fr' ? 'Nom complet' : 'Full name', val: user.privateProfile.fullName },
                  { key: 'role', label: lang === 'fr' ? 'Poste actuel' : 'Current role', val: user.privateProfile.professionalRole },
                  { key: 'organization', label: lang === 'fr' ? 'Organisation' : 'Organization', val: user.privateProfile.organization },
                  { key: 'email', label: lang === 'fr' ? 'Email professionnel' : 'Work email', val: user.privateProfile.contactEmail },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 p-3 rounded-[12px] border border-border cursor-pointer hover:bg-surface-container-low"
                >
                  <div>
                    <span className="font-label text-[13px] font-semibold text-on-surface block">
                      {item.label}
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {item.val}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={shareFields[item.key]}
                    onChange={(e) =>
                      setShareFields((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="w-5 h-5 rounded-sm border-border accent-primary"
                  />
                </label>
              ))}
            </div>

            <button
              type="button"
              disabled={activeRevealReq?.status === 'pending'}
              onClick={() => {
                sendRevealRequest(member.id, shareFields);
                setRevealOpen(false);
              }}
              className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark disabled:opacity-50"
            >
              {activeRevealReq?.status === 'pending'
                ? lang === 'fr'
                  ? 'Demande envoyée (en attente)'
                  : 'Request sent (pending)'
                : lang === 'fr'
                  ? 'Proposer un Reveal mutuel'
                  : 'Send Reveal request'}
            </button>
          </div>
        )}
      </ModalSheet>

      {/* Modal: Options (Block / Report) */}
      <ModalSheet
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        title={lang === 'fr' ? 'Sécurité & modération' : 'Safety & moderation'}
      >
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              reportContent(
                lang === 'fr' ? 'Conversation ou message signalé' : 'Conversation or message reported',
                {
                  type: 'conversation',
                  id: member.id,
                  label: `${lang === 'fr' ? 'Échange avec' : 'Chat with'} ${member.pseudonym}`,
                }
              );
              setOptionsOpen(false);
            }}
            className="w-full text-left px-4 py-3 rounded-[12px] border border-border font-label text-[14px] font-semibold text-on-surface hover:bg-surface-container-low"
          >
            {lang === 'fr' ? 'Signaler un message ou comportement' : 'Report a message or behavior'}
          </button>
          <button
            type="button"
            onClick={() => {
              setOptionsOpen(false);
              blockMember(member.id);
            }}
            className="w-full text-left px-4 py-3 rounded-[12px] bg-error-tint text-on-error-tint font-label text-[14px] font-semibold"
          >
            {lang === 'fr' ? `Bloquer ${member.pseudonym}` : `Block ${member.pseudonym}`}
          </button>
        </div>
      </ModalSheet>
    </AppShell>
  );
};
