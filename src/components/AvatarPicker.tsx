import React, { useMemo, useState } from 'react';
import {
  AVATAR_CATEGORIES,
  AvatarCategory,
  filterPresetAvatars,
  getPresetAvatarBySrc,
  pickRandomPresetAvatar,
} from '../data/avatars';
import { Language } from '../types';
import { Avatar } from './UI';

interface AvatarPickerProps {
  lang: Language;
  value?: string;
  initials: string;
  pseudonym?: string;
  onChange: (nextAvatarUrl: string | undefined) => void;
  compact?: boolean;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  lang,
  value,
  initials,
  pseudonym,
  onChange,
  compact = false,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | AvatarCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAvatars = useMemo(
    () => filterPresetAvatars(activeCategory, searchQuery),
    [activeCategory, searchQuery]
  );

  const selectedMeta = useMemo(() => getPresetAvatarBySrc(value), [value]);

  const handleRandom = () => {
    const next = pickRandomPresetAvatar(value, activeCategory);
    onChange(next.src);
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Live Selection Banner */}
      <div className="flex items-center justify-between gap-3 p-3.5 rounded-[14px] bg-surface-container-low border border-border">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            src={value}
            initials={initials}
            alt={pseudonym || (lang === 'fr' ? 'Aperçu de votre avatar' : 'Your avatar preview')}
            size="lg"
          />
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-label text-[11px] font-semibold uppercase tracking-wide text-primary">
              {selectedMeta
                ? lang === 'fr'
                  ? `Avatar #${String(selectedMeta.index).padStart(2, '0')} · ${selectedMeta.nameFr}`
                  : `Avatar #${String(selectedMeta.index).padStart(2, '0')} · ${selectedMeta.nameEn}`
                : value
                  ? lang === 'fr'
                    ? 'Avatar personnalisé'
                    : 'Custom avatar'
                  : lang === 'fr'
                    ? 'Initiales par défaut'
                    : 'Default initials'}
            </span>
            <p className="font-body text-[12.5px] leading-[18px] text-on-surface-variant truncate">
              {lang === 'fr'
                ? '70 avatars anonymes inclus · Aucun visage réel'
                : '70 built-in anonymous avatars · No real faces'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRandom}
            aria-label={lang === 'fr' ? 'Choisir un avatar aléatoire' : 'Pick random avatar'}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[10px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-primary-dark transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              shuffle
            </span>
            <span>{lang === 'fr' ? 'Aléatoire' : 'Random'}</span>
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              title={lang === 'fr' ? 'Revenir aux initiales' : 'Use initials'}
              aria-label={lang === 'fr' ? 'Utiliser mes initiales' : 'Use my initials'}
              className="inline-flex items-center justify-center min-h-[36px] px-2.5 rounded-[10px] bg-surface border border-border text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label text-[11.5px] font-semibold transition-colors"
            >
              {initials}
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label={lang === 'fr' ? 'Catégories d’avatars' : 'Avatar categories'}
        className="flex flex-wrap items-center gap-1.5"
      >
        {AVATAR_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[34px] px-3 py-1 rounded-full font-label text-[12px] font-semibold whitespace-nowrap transition-colors shrink-0 ${
                isSelected
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-border text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {lang === 'fr' ? cat.labelFr : cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Optional Quick Filter */}
      {!compact && (
        <div className="relative">
          <span
            className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={lang === 'fr' ? 'Rechercher un avatar' : 'Search avatar'}
            placeholder={
              lang === 'fr'
                ? 'Filtrer par style (ex. Circuit, Neural, Éclipse...)'
                : 'Filter by style (e.g. Circuit, Neural, Eclipse...)'
            }
            className="w-full min-h-[40px] pl-9 pr-3 rounded-[10px] bg-surface border border-border text-on-surface font-body text-[13px] placeholder:text-outline focus:border-primary focus:outline-none"
          />
        </div>
      )}

      {/* 50-Avatar Scrollable Grid */}
      {filteredAvatars.length === 0 ? (
        <div className="py-8 text-center rounded-[14px] border border-dashed border-border bg-surface-container-low/50">
          <p className="font-body text-[13px] text-on-surface-variant">
            {lang === 'fr'
              ? 'Aucun avatar ne correspond à cette recherche.'
              : 'No avatar matches that search.'}
          </p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-5 sm:grid-cols-6 gap-3 overflow-y-auto p-3 rounded-[14px] bg-surface border border-border ${
            compact ? 'max-h-[248px]' : 'max-h-[300px]'
          }`}
          data-testid="avatar-preset-grid"
        >
          {filteredAvatars.map((avatar) => {
            const selected = value === avatar.src;
            const title = lang === 'fr' ? avatar.nameFr : avatar.nameEn;
            return (
              <button
                key={avatar.id}
                type="button"
                aria-pressed={selected}
                aria-label={`${title} (#${avatar.index})`}
                title={`${title} (#${avatar.index})`}
                onClick={() => onChange(avatar.src)}
                className={`group relative aspect-square rounded-full p-0.5 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  selected
                    ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface scale-[1.03]'
                    : 'hover:scale-105 opacity-95 hover:opacity-100'
                }`}
              >
                <img
                  src={avatar.src}
                  alt={title}
                  loading="lazy"
                  className="w-full h-full rounded-full object-cover border border-border/70 bg-surface-container-low"
                />
                {selected && (
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center ring-2 ring-surface shadow-xs"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-[13px]">check</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
