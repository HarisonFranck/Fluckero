import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { VerificationLevel } from '../types';

export const FluckeroLogo: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'sm' }) => {
  const boxClass = size === 'md' ? 'w-9 h-9' : 'w-8 h-8';
  return (
    <img
      src="/icons/favicon-96x96.png"
      alt=""
      aria-hidden="true"
      className={`${boxClass} object-contain shrink-0 select-none`}
    />
  );
};

export const Avatar: React.FC<{
  src?: string;
  initials: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}> = ({ src, initials, alt, size = 'md' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-[12px]'
      : size === 'lg'
        ? 'w-14 h-14 text-[16px]'
        : size === 'xl'
          ? 'w-16 h-16 text-[18px]'
          : 'w-10 h-10 text-[13px]';

  if (src && !failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${sizeClass} rounded-full overflow-hidden border border-border bg-primary-tint shrink-0`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={`${sizeClass} rounded-full bg-primary-tint text-on-primary-tint border border-border flex items-center justify-center shrink-0 font-label font-semibold`}
    >
      {initials}
    </div>
  );
};

export const VerificationBadge: React.FC<{
  level: VerificationLevel;
  hasPendingEvidence?: boolean;
  prefix?: string;
  onClick?: (e: React.MouseEvent) => void;
}> = ({ level, hasPendingEvidence = false, prefix, onClick }) => {
  const { t } = useApp();

  const config: Record<
    VerificationLevel | 'pending',
    { bg: string; text: string; icon: string; label: string }
  > = {
    evaluated: {
      bg: 'bg-success-tint',
      text: 'text-on-success-tint',
      icon: 'verified',
      label: t('evaluated'),
    },
    justified: {
      bg: 'bg-primary-tint',
      text: 'text-on-primary-tint',
      icon: 'task_alt',
      label: t('justified'),
    },
    pending: {
      bg: 'bg-warning-tint',
      text: 'text-on-warning-tint',
      icon: 'schedule',
      label: t('pendingVerification'),
    },
    declared: {
      bg: 'bg-surface-container-low border border-border',
      text: 'text-on-surface-variant',
      icon: 'radio_button_unchecked',
      label: t('declared'),
    },
  };

  const displayKey = level === 'declared' && hasPendingEvidence ? 'pending' : level;
  const c = config[displayKey];

  return (
    <span
      role="status"
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-[11px] font-medium leading-[14px] tracking-[0.2px] shrink-0 whitespace-nowrap ${c.bg} ${c.text} ${onClick ? 'cursor-pointer hover:opacity-90' : ''}`}
    >
      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
        {c.icon}
      </span>
      <span>{prefix ? `${prefix} · ${c.label}` : c.label}</span>
    </span>
  );
};

export const ModalSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[3px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={onClose}
        >
          <motion.div
            key="modal-sheet"
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 28, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 20, scale: 0.985 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.12 }
                : { type: 'spring', stiffness: 420, damping: 34, mass: 0.85 }
            }
            className="w-full max-w-[540px] max-h-[88vh] bg-surface border border-border rounded-t-[24px] sm:rounded-[18px] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 bg-border rounded-full mx-auto mt-2.5 shrink-0" />
            <header className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 shrink-0">
              <h2 className="font-headline text-[18px] font-semibold text-on-surface truncate">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <div className="p-5 overflow-y-auto flex-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-[10px] bg-surface-container-low/90 border border-border/40 ${className}`}
  />
);

export const EditorialCardSkeleton: React.FC = () => (
  <div
    aria-hidden="true"
    className="bg-surface border border-border rounded-[16px] p-4 flex flex-col gap-3"
  >
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-surface-container-low border border-border/40 shrink-0" />
        <div className="flex flex-col gap-1.5">
          <SkeletonBlock className="h-3.5 w-28" />
          <SkeletonBlock className="h-3 w-20" />
        </div>
      </div>
      <SkeletonBlock className="h-6 w-20 rounded-full" />
    </div>
    <SkeletonBlock className="h-4 w-full" />
    <SkeletonBlock className="h-4 w-4/5" />
    <div className="pt-2 border-t border-border flex items-center justify-between">
      <SkeletonBlock className="h-6 w-24 rounded-full" />
      <SkeletonBlock className="h-6 w-24" />
    </div>
  </div>
);

export const EmptyStateCard: React.FC<{
  icon: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="bg-surface border border-border rounded-[16px] p-7 text-center flex flex-col items-center gap-3">
    <span
      className="w-11 h-11 rounded-[12px] bg-surface-container-low border border-border text-primary inline-flex items-center justify-center"
      aria-hidden="true"
    >
      <span className="material-symbols-outlined text-[22px]">{icon}</span>
    </span>
    <div className="flex flex-col gap-1 max-w-[380px]">
      <h3 className="font-title text-[15px] font-semibold text-on-surface">
        {title}
      </h3>
      {description && (
        <p className="font-body text-[13px] leading-[20px] text-on-surface-variant text-pretty">
          {description}
        </p>
      )}
    </div>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-1 min-h-[40px] px-4 rounded-[12px] bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-dark transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
