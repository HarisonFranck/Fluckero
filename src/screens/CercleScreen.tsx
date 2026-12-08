import React, { useMemo, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { AppShell } from '../components/AppShell';
import { CircleConnectionsGraph } from '../components/CircleConnectionsGraph';
import {
  Avatar,
  EditorialCardSkeleton,
  EmptyStateCard,
  ModalSheet,
  VerificationBadge,
} from '../components/UI';
import { useApp } from '../context/AppContext';
import { VerificationLevel } from '../types';

export const CercleScreen: React.FC = () => {
  const {
    lang,
    theme,
    t,
    user,
    members,
    contributions,
    conversations,
    discussionRequests,
    publicDataLoading,
    navigate,
  } = useApp();
  const shouldReduceMotion = useReducedMotion();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [verificationFilter, setVerificationFilter] = useState<VerificationLevel | 'all'>('all');
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const categories = [
    { id: 'all', label: t('filterAll') },
    { id: 'produit', label: t('filterProduct') },
    { id: 'ia', label: t('filterAI') },
    { id: 'architecture', label: t('filterArch') },
    { id: 'strategie', label: t('filterStrategy') },
  ];

  const sectors = useMemo(() => {
    const set = new Set<string>();
    members.forEach((m) => set.add(lang === 'fr' ? m.sector : m.sectorEn));
    return Array.from(set);
  }, [lang, members]);

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      const memberSector = lang === 'fr' ? m.sector : m.sectorEn;
      if (sectorFilter !== 'all' && memberSector !== sectorFilter) return false;
      if (
        verificationFilter !== 'all' &&
        !m.skills.some((s) => s.verificationLevel === verificationFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        m.pseudonym,
        m.domain,
        m.domainEn,
        m.sector,
        m.sectorEn,
        m.tagline,
        m.taglineEn,
        ...m.skills.map((s) => s.name),
        ...m.interests,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [categoryFilter, lang, members, query, sectorFilter, verificationFilter]);

  const hasActiveAdvanced = verificationFilter !== 'all' || sectorFilter !== 'all';

  return (
    <AppShell activeTab="cercle" contentWidth="wide">
      {/* Section Heading & Search */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[24px] leading-[32px] font-semibold text-on-surface">
            {t('cercleTitle')}
          </h1>
          <p className="font-body text-[14px] leading-[22px] text-on-surface-variant">
            {t('cercleSubtitle')}
          </p>
        </div>

        {/* Search Input + Filter Button */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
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
              placeholder={t('cercleSearchPlaceholder')}
              aria-label={t('cercleTitle')}
              className="w-full min-h-[44px] pl-10 pr-3 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px] placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setAdvancedOpen(true)}
            aria-label={lang === 'fr' ? 'Filtres avancés' : 'Advanced filters'}
            className={`inline-flex items-center justify-center w-11 h-11 rounded-[12px] border shrink-0 transition-colors ${
              hasActiveAdvanced
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface border-border text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              tune
            </span>
          </button>
        </div>

        {/* Filter Chips */}
        <LayoutGroup id="cercle-categories">
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label={lang === 'fr' ? 'Filtrer par domaine' : 'Filter by domain'}
          >
            {categories.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`relative shrink-0 min-h-[36px] px-3.5 py-1 rounded-full font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'text-on-primary'
                      : 'bg-surface border border-border text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cercle-active-category-pill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 440, damping: 32, mass: 0.8 }
                      }
                      className="absolute inset-0 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </section>

      {/* D3.js Interactive Circle Connections & Interaction Density */}
      <CircleConnectionsGraph
        members={members}
        contributions={contributions}
        conversations={conversations}
        discussionRequests={discussionRequests}
        currentUser={user}
        selectedCategory={categoryFilter}
        onSelectCategory={setCategoryFilter}
        sectorFilter={sectorFilter}
        verificationFilter={verificationFilter}
        query={query}
        lang={lang}
        theme={theme}
        loading={publicDataLoading}
      />

      {/* Member Directory List */}
      <section aria-labelledby="cercle-suggestions" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="cercle-suggestions" className="font-title text-[16px] font-semibold text-on-surface">
            {t('membersToDiscover')}
          </h2>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            {filteredMembers.length}{' '}
            {lang === 'fr'
              ? filteredMembers.length <= 1
                ? 'profil'
                : 'profils'
              : filteredMembers.length <= 1
                ? 'profile'
                : 'profiles'}
          </span>
        </div>

        {publicDataLoading && members.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <EditorialCardSkeleton />
            <EditorialCardSkeleton />
          </div>
        ) : filteredMembers.length === 0 ? (
          <EmptyStateCard
            icon="person_search"
            title={
              lang === 'fr'
                ? 'Aucun profil ne correspond à ces critères'
                : 'No profiles match these criteria'
            }
            description={
              lang === 'fr'
                ? 'Essayez d’élargir votre recherche ou de réinitialiser les filtres.'
                : 'Try broadening your search or resetting active filters.'
            }
            actionLabel={lang === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}
            onAction={() => {
              setQuery('');
              setCategoryFilter('all');
              setSectorFilter('all');
              setVerificationFilter('all');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredMembers.map((member) => {
              const topSkill = member.skills[0];
              const topLevel = topSkill?.verificationLevel ?? 'declared';
              const hasPending = Boolean(topSkill?.evidences.some((ev) => ev.reviewStatus === 'pending'));
              return (
                <motion.button
                  key={member.id}
                  type="button"
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.988 }}
                  onClick={() => navigate('profil', { memberId: member.id })}
                  className="text-left bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-3 transition-colors hover:bg-surface-container-low hover:border-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <header className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={member.avatarUrl}
                        initials={member.initials}
                        alt={`Avatar de ${member.pseudonym}`}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h3 className="font-title text-[16px] font-semibold text-on-surface truncate">
                          {member.pseudonym}
                        </h3>
                        <p className="font-label text-[11px] font-medium text-on-surface-variant truncate">
                          {lang === 'fr'
                            ? `${member.domain} · ${member.sector}`
                            : `${member.domainEn} · ${member.sectorEn}`}
                        </p>
                      </div>
                    </div>
                    <VerificationBadge level={topLevel} hasPendingEvidence={hasPending} />
                  </header>

                  <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
                    {lang === 'fr' ? member.tagline : member.taglineEn}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border w-full">
                    <div className="flex flex-wrap gap-1.5">
                      {member.skills.slice(0, 2).map((sk) => (
                        <span
                          key={sk.id}
                          className="font-label text-[11px] font-medium bg-surface-container-low text-on-surface px-2.5 py-1 rounded-full"
                        >
                          {lang === 'fr' ? sk.name : sk.nameEn || sk.name}
                        </span>
                      ))}
                    </div>
                    <span className="font-label text-[12px] font-semibold text-primary shrink-0">
                      {t('viewProfile')}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* Advanced Filters Modal: Sector & Verification Level (CDC §5.3) */}
      <ModalSheet
        open={advancedOpen}
        onClose={() => setAdvancedOpen(false)}
        title={lang === 'fr' ? 'Filtres avancés' : 'Advanced filters'}
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? "Secteur d'activité" : 'Industry sector'}
            </span>
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border font-body text-[14px] text-on-surface"
            >
              <option value="all">{lang === 'fr' ? 'Tous les secteurs' : 'All sectors'}</option>
              {sectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Niveau de vérification des compétences' : 'Skill verification level'}
            </span>
            <div className="flex flex-col gap-2">
              {(
                [
                  { id: 'all', label: lang === 'fr' ? 'Tous les niveaux' : 'All levels' },
                  { id: 'evaluated', label: lang === 'fr' ? 'Niveau 3 — Évaluée (test / cas pratique)' : 'Level 3 — Evaluated' },
                  { id: 'justified', label: lang === 'fr' ? 'Niveau 2 — Justifiée (preuve vérifiée)' : 'Level 2 — Verified proof' },
                  { id: 'declared', label: lang === 'fr' ? 'Niveau 1 — Déclarée' : 'Level 1 — Declared' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVerificationFilter(opt.id)}
                  className={`w-full text-left px-4 py-3 rounded-[12px] font-label text-[13px] font-semibold border transition-colors ${
                    verificationFilter === opt.id
                      ? 'bg-primary-tint border-primary text-primary'
                      : 'bg-surface border-border text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSectorFilter('all');
                setVerificationFilter('all');
              }}
              className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[14px] font-semibold"
            >
              {lang === 'fr' ? 'Réinitialiser' : 'Reset'}
            </button>
            <button
              type="button"
              onClick={() => setAdvancedOpen(false)}
              className="flex-1 min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
            >
              {lang === 'fr' ? 'Appliquer' : 'Apply'}
            </button>
          </div>
        </div>
      </ModalSheet>
    </AppShell>
  );
};
