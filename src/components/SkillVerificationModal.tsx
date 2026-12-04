import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  computeFileSha256,
  evaluateProofReadiness,
  extractSafeHttpsUrls,
  findCatalogSkillMatch,
  formatEvidenceDate,
  formatEvidenceStatusLabel,
  formatEvidenceTypeLabel,
  formatSkillTypeLabel,
  formatVerificationLevelLabel,
  getEvidenceGuide,
  inspectProofLinkInput,
} from '../lib/skillVerification';
import { EvidenceType, ProfileSkill, VerificationLevel } from '../types';
import { ModalSheet, VerificationBadge } from './UI';

const EVIDENCE_TYPES: EvidenceType[] = [
  'certificate',
  'diploma',
  'portfolio',
  'experience',
  'other',
];

const ALLOWED_EXTENSIONS = /\.(pdf|png|jpe?g|webp)$/i;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

function isPersistedUuid(value?: string): boolean {
  return Boolean(
    value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

interface SkillVerificationModalProps {
  open: boolean;
  onClose: () => void;
  initialSkillId?: string | null;
}

export const SkillVerificationModal: React.FC<SkillVerificationModalProps> = ({
  open,
  onClose,
  initialSkillId = null,
}) => {
  const { user, catalogs, lang, isRealSession, submitSkillProof } = useApp();

  const [selectedSkillId, setSelectedSkillId] = useState<string>('');
  const [evidenceType, setEvidenceType] = useState<EvidenceType>('certificate');
  const [referenceOrUrl, setReferenceOrUrl] = useState('');
  const [details, setDetails] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState<{
    name: string;
    size: number;
    sha256: string;
  } | null>(null);
  const [fileError, setFileError] = useState('');
  const [confirmedAccurate, setConfirmedAccurate] = useState(false);
  const [overrideCatalogId, setOverrideCatalogId] = useState<string>('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showExamples, setShowExamples] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const preferred =
      (initialSkillId && user.skills.find((s) => s.id === initialSkillId)) ||
      user.skills.find(
        (s) =>
          s.verificationLevel === 'declared' &&
          !s.evidences.some((ev) => ev.reviewStatus === 'pending')
      ) ||
      user.skills.find((s) => s.evidences.some((ev) => ev.reviewStatus === 'rejected')) ||
      user.skills[0];

    setSelectedSkillId(preferred?.id ?? '');
    setEvidenceType(
      preferred?.skillType === 'technical' ? 'portfolio' : 'certificate'
    );
    setReferenceOrUrl('');
    setDetails('');
    setSelectedFile(null);
    setFileMeta(null);
    setFileError('');
    setConfirmedAccurate(false);
    setOverrideCatalogId('');
    setFormError('');
    setSubmitting(false);
  }, [open, initialSkillId, user.skills]);

  const activeSkill: ProfileSkill | undefined = useMemo(
    () => user.skills.find((s) => s.id === selectedSkillId) ?? user.skills[0],
    [selectedSkillId, user.skills]
  );

  const guide = useMemo(
    () => getEvidenceGuide(evidenceType, lang),
    [evidenceType, lang]
  );

  const linkInspection = useMemo(
    () => inspectProofLinkInput(referenceOrUrl, lang),
    [referenceOrUrl, lang]
  );

  const readiness = useMemo(
    () =>
      evaluateProofReadiness({
        evidenceType,
        referenceOrUrl,
        details,
        fileMeta,
        confirmedAccurate,
        lang,
      }),
    [evidenceType, referenceOrUrl, details, fileMeta, confirmedAccurate, lang]
  );

  const suggestedCatalogMatch = useMemo(() => {
    if (!activeSkill) return null;
    if (activeSkill.skillId || isPersistedUuid(activeSkill.id)) return null;
    return findCatalogSkillMatch(activeSkill.name, catalogs.skills);
  }, [activeSkill, catalogs.skills]);

  const needsCatalogLink = Boolean(
    isRealSession &&
      activeSkill &&
      !activeSkill.skillId &&
      !isPersistedUuid(activeSkill.id)
  );

  const handleSelectSkill = (skill: ProfileSkill) => {
    setSelectedSkillId(skill.id);
    setFormError('');
    setOverrideCatalogId('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    setFormError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setFileMeta(null);
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(file.type) && !ALLOWED_EXTENSIONS.test(file.name)) {
      setFileError(
        lang === 'fr'
          ? 'Format non pris en charge. Sélectionnez un fichier PDF, PNG, JPG ou WEBP.'
          : 'Unsupported format. Please select a PDF, PNG, JPG, or WEBP file.'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError(
        lang === 'fr'
          ? 'Ce fichier dépasse la limite de 5 Mo.'
          : 'This file exceeds the 5 MB limit.'
      );
      return;
    }
    const sha256 = await computeFileSha256(file);
    setSelectedFile(file);
    setFileMeta({ name: file.name, size: file.size, sha256 });
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFileMeta(null);
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!activeSkill) return;

    const chosenCatalogItem = overrideCatalogId
      ? catalogs.skills.find((item) => String(item.id) === overrideCatalogId)
      : undefined;

    if (needsCatalogLink && !chosenCatalogItem && !suggestedCatalogMatch) {
      setFormError(
        lang === 'fr'
          ? 'Veuillez d’abord sélectionner la compétence du catalogue la plus proche pour enregistrer votre preuve de manière fiable.'
          : 'Please select the closest catalog skill above first so your proof can be saved reliably.'
      );
      return;
    }

    if (!readiness.ready) {
      setFormError(
        readiness.blockingError ??
          (lang === 'fr'
            ? 'Complétez les informations requises ci-dessus avant d’envoyer.'
            : 'Please complete the required verification details above.')
      );
      return;
    }

    setSubmitting(true);
    try {
      const effectiveMatch = chosenCatalogItem ?? (needsCatalogLink ? suggestedCatalogMatch : null);
      const res = await submitSkillProof(
        activeSkill.id,
        evidenceType,
        readiness.formattedDescription,
        {
          file: selectedFile,
          overrideCatalogSkillId: effectiveMatch?.id,
          overrideCategoryId: effectiveMatch?.categoryId,
          overrideName: effectiveMatch
            ? lang === 'fr'
              ? effectiveMatch.fr
              : effectiveMatch.en
            : undefined,
          overrideSkillType: effectiveMatch?.skillType,
        }
      );
      if (!res.ok) {
        setFormError(
          res.error ??
            (lang === 'fr'
              ? 'L’enregistrement a échoué. Vérifiez vos informations et réessayez.'
              : 'Submission failed. Please check your details and try again.')
        );
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const levelSteps: VerificationLevel[] = ['declared', 'justified', 'evaluated'];

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={
        lang === 'fr'
          ? 'Vérifier une compétence de façon confidentielle'
          : 'Verify a skill confidentially'
      }
    >
      {user.skills.length === 0 ? (
        <div className="flex flex-col gap-3 py-2">
          <p className="font-body text-[14px] text-on-surface-variant">
            {lang === 'fr'
              ? 'Ajoutez d’abord au moins une compétence dans votre profil avant de demander une vérification.'
              : 'Add at least one skill to your profile before requesting verification.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Confidentiality Assurance Banner */}
          <div className="rounded-[12px] bg-primary-tint/45 border border-border px-3.5 py-3 flex items-start gap-2.5">
            <span
              className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            >
              shield_lock
            </span>
            <p className="font-body text-[12px] leading-[18px] text-on-surface">
              {lang === 'fr'
                ? 'Confidentialité garantie : seuls les modérateurs habilités consultent vos justificatifs. Aucun document, lien ou numéro n’apparaît sur votre profil anonyme ni lors d’un Reveal.'
                : 'Guaranteed confidentiality: only authorized reviewers inspect your proofs. No document, link, or certificate ID is ever shown on your anonymous profile or during a Reveal.'}
            </p>
          </div>

          {/* Skill Switcher */}
          {user.skills.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                {lang === 'fr'
                  ? 'Compétence à vérifier'
                  : 'Skill to verify'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {user.skills.map((sk) => {
                  const selected = activeSkill?.id === sk.id;
                  const pending = sk.evidences.some((ev) => ev.reviewStatus === 'pending');
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => handleSelectSkill(sk)}
                      className={`min-h-[36px] px-3 py-1 rounded-[10px] font-label text-[12px] font-semibold border transition-colors flex items-center gap-1.5 ${
                        selected
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface border-border text-on-surface hover:bg-surface-container-low'
                      }`}
                    >
                      <span>{sk.name}</span>
                      {sk.verificationLevel === 'evaluated' ? (
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          verified
                        </span>
                      ) : sk.verificationLevel === 'justified' ? (
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          task_alt
                        </span>
                      ) : pending ? (
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          schedule
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeSkill && (
            <>
              {/* Active Skill Status & 3-Step Trust Track */}
              <div className="rounded-[12px] bg-surface-container-low border border-border p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-title text-[15px] font-semibold text-on-surface truncate">
                      {activeSkill.name}
                    </h3>
                    <span className="font-body text-[12px] text-on-surface-variant">
                      {formatSkillTypeLabel(activeSkill.skillType, lang)}
                    </span>
                  </div>
                  <VerificationBadge
                    level={activeSkill.verificationLevel}
                    hasPendingEvidence={activeSkill.evidences.some(
                      (ev) => ev.reviewStatus === 'pending'
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {levelSteps.map((lvl, idx) => {
                    const currentIdx = levelSteps.indexOf(activeSkill.verificationLevel);
                    const reached = idx <= currentIdx;
                    const isNextTarget = idx === currentIdx + 1;
                    return (
                      <div
                        key={lvl}
                        className={`rounded-[8px] px-2.5 py-2 border text-left ${
                          reached
                            ? 'bg-success-tint/55 border-border text-on-surface'
                            : isNextTarget
                              ? 'bg-primary-tint/55 border-primary/40 text-on-surface'
                              : 'bg-surface border-border text-on-surface-variant'
                        }`}
                      >
                        <span className="font-label text-[11px] font-semibold block">
                          {idx + 1}. {formatVerificationLevelLabel(lvl, lang)}
                        </span>
                        <span className="font-body text-[10.5px] text-on-surface-variant block">
                          {reached
                            ? lang === 'fr'
                              ? 'Acquis'
                              : 'Achieved'
                            : isNextTarget
                              ? lang === 'fr'
                                ? 'Prochain palier'
                                : 'Next target'
                              : lang === 'fr'
                                ? 'Sur dossier'
                                : 'Peer review'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Custom Skill Catalog Link Guard (only if custom & unpersisted in Supabase) */}
              {needsCatalogLink && (
                <div className="rounded-[12px] bg-warning-tint/50 border border-border p-3.5 flex flex-col gap-2">
                  <span className="font-label text-[12px] font-semibold text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                      link
                    </span>
                    {lang === 'fr'
                      ? 'Rattachement requis au référentiel Fluckero'
                      : 'Catalog alignment required for database persistence'}
                  </span>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {lang === 'fr'
                      ? 'Cette compétence personnalisée n’est pas encore associée à une entrée officielle du catalogue. Sélectionnez le domaine le plus proche pour sécuriser votre envoi :'
                      : 'This custom skill is not linked to an official catalog entry yet. Pick the closest catalog entry to store your proof reliably:'}
                  </p>
                  {suggestedCatalogMatch && !overrideCatalogId && (
                    <div className="flex items-center justify-between gap-2 rounded-[8px] bg-surface border border-border px-3 py-2">
                      <span className="font-body text-[12px] text-on-surface">
                        {lang === 'fr' ? 'Suggestion :' : 'Suggested:'}{' '}
                        <strong>
                          {lang === 'fr' ? suggestedCatalogMatch.fr : suggestedCatalogMatch.en}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOverrideCatalogId(String(suggestedCatalogMatch.id))}
                        className="font-label text-[11px] font-semibold text-primary hover:underline"
                      >
                        {lang === 'fr' ? 'Sélectionner' : 'Select'}
                      </button>
                    </div>
                  )}
                  <select
                    value={overrideCatalogId}
                    onChange={(e) => {
                      setOverrideCatalogId(e.target.value);
                      setFormError('');
                    }}
                    className="w-full min-h-[40px] px-3 rounded-[10px] bg-surface border border-border text-[13px]"
                  >
                    <option value="">
                      {suggestedCatalogMatch
                        ? lang === 'fr'
                          ? `Utiliser « ${suggestedCatalogMatch.fr} » ou choisir un autre...`
                          : `Use "${suggestedCatalogMatch.en}" or pick another...`
                        : lang === 'fr'
                          ? '— Choisir une compétence du catalogue —'
                          : '— Select a catalog skill —'}
                    </option>
                    {catalogs.skills.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {lang === 'fr' ? item.fr : item.en}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Existing Submitted Evidences & Reviewer Feedback */}
              {activeSkill.evidences.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-[12px] font-semibold text-on-surface">
                    {lang === 'fr'
                      ? 'Historique des justificatifs transmis'
                      : 'Submitted proofs history'}
                  </span>
                  <div className="flex flex-col gap-2">
                    {activeSkill.evidences.map((ev) => {
                      const urls = extractSafeHttpsUrls(ev.description);
                      const isRejected = ev.reviewStatus === 'rejected';
                      const isPending = ev.reviewStatus === 'pending';
                      return (
                        <div
                          key={ev.id}
                          className={`rounded-[10px] border p-3 flex flex-col gap-1.5 ${
                            isRejected
                              ? 'bg-error-tint/45 border-error/30'
                              : isPending
                                ? 'bg-warning-tint/40 border-border'
                                : 'bg-success-tint/40 border-border'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-[12px] font-semibold text-on-surface">
                              {formatEvidenceTypeLabel(ev.evidenceType, lang)}
                            </span>
                            <span className="font-mono text-[11px] text-on-surface-variant">
                              {formatEvidenceStatusLabel(
                                ev.reviewStatus,
                                ev.correctionProposal?.status === 'pending',
                                lang
                              )}
                              {ev.createdAt ? ` · ${formatEvidenceDate(ev.createdAt, lang)}` : ''}
                            </span>
                          </div>
                          <p className="font-body text-[12px] text-on-surface break-words">
                            {ev.description}
                          </p>
                          {urls.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-0.5">
                              {urls.map((safeUrl) => (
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
                          {ev.humanNote && (
                            <p className="font-label text-[11.5px] text-on-surface pt-1 border-t border-border/60">
                              {lang === 'fr' ? 'Retour du vérificateur :' : 'Reviewer note:'}{' '}
                              {ev.humanNote}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeSkill.verificationLevel === 'evaluated' ? (
                <div className="rounded-[12px] bg-success-tint/50 border border-border p-4 flex flex-col gap-1.5">
                  <span className="font-title text-[14px] font-semibold text-on-success-tint">
                    {lang === 'fr'
                      ? 'Niveau maximum atteint (Évaluée)'
                      : 'Highest verification tier reached (Evaluated)'}
                  </span>
                  <p className="font-body text-[12.5px] text-on-surface-variant">
                    {lang === 'fr'
                      ? 'Cette compétence est déjà certifiée au niveau maximal sur votre profil.'
                      : 'This skill is already verified at the highest level on your profile.'}
                  </p>
                </div>
              ) : (
                <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
                  {activeSkill.evidences.some((ev) => ev.reviewStatus === 'pending') && (
                    <div className="rounded-[10px] bg-warning-tint/45 border border-border px-3 py-2.5 flex items-start gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5" aria-hidden="true">
                        schedule
                      </span>
                      <p className="font-body text-[12px] text-on-surface">
                        {lang === 'fr'
                          ? 'Un justificatif est déjà en cours d’examen ci-dessus. Vous pouvez ajouter ci-dessous un élément complémentaire pour renforcer votre dossier.'
                          : 'A proof is already under review above. You may submit an additional supporting proof below if helpful.'}
                      </p>
                    </div>
                  )}
                  {/* Step 1: Interactive Proof Type Selector */}
                  <div className="flex flex-col gap-2">
                    <span className="font-label text-[12px] font-semibold text-on-surface">
                      {lang === 'fr'
                        ? '1. Choisissez le type de justificatif'
                        : '1. Choose proof type'}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {EVIDENCE_TYPES.map((type) => {
                        const info = getEvidenceGuide(type, lang);
                        const selected = evidenceType === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setEvidenceType(type);
                              setFormError('');
                            }}
                            className={`text-left rounded-[12px] p-3 border transition-colors flex items-start gap-2.5 min-h-[54px] ${
                              selected
                                ? 'bg-primary-tint/70 border-primary text-on-surface'
                                : 'bg-surface border-border text-on-surface hover:bg-surface-container-low'
                            }`}
                          >
                            <span
                              className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${
                                selected ? 'text-primary' : 'text-on-surface-variant'
                              }`}
                              aria-hidden="true"
                            >
                              {info.icon}
                            </span>
                            <div className="min-w-0">
                              <span className="font-label text-[12.5px] font-semibold block">
                                {info.label}
                              </span>
                              <span className="font-body text-[11px] text-on-surface-variant block leading-[15px]">
                                {info.shortDesc}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interactive Clues & Examples for Selected Type */}
                  <div className="rounded-[12px] bg-surface-container-low border border-border p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-[12px] font-semibold text-on-surface flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                          lightbulb
                        </span>
                        {lang === 'fr'
                          ? `Indices pour « ${guide.label} »`
                          : `Clues for "${guide.label}"`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowExamples((prev) => !prev)}
                        className="font-label text-[11px] font-semibold text-primary hover:underline"
                      >
                        {showExamples
                          ? lang === 'fr'
                            ? 'Masquer les exemples'
                            : 'Hide examples'
                          : lang === 'fr'
                            ? 'Voir des exemples'
                            : 'Show examples'}
                      </button>
                    </div>
                    <p className="font-body text-[12px] leading-[18px] text-on-surface">
                      {guide.clue}
                    </p>
                    {showExamples && (
                      <div className="flex flex-col gap-1.5 pt-1 border-t border-border/70">
                        <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                          {lang === 'fr' ? 'Exemples fiables acceptés :' : 'Accepted reliable examples:'}
                        </span>
                        {guide.examples.map((ex) => (
                          <p
                            key={ex}
                            className="font-mono text-[11px] text-on-surface bg-surface px-2.5 py-1.5 rounded-[8px] border border-border break-all"
                          >
                            {ex}
                          </p>
                        ))}
                        <p className="font-body text-[11px] text-on-surface-variant">
                          <strong>{lang === 'fr' ? 'À éviter :' : 'Avoid:'}</strong> {guide.avoid}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Verifiable Link or Official ID */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="proof-ref-input"
                      className="font-label text-[12px] font-semibold text-on-surface"
                    >
                      {lang === 'fr'
                        ? '2. Lien vérifiable (HTTPS) ou numéro d’attestation'
                        : '2. Verifiable HTTPS link or official credential ID'}
                    </label>
                    <input
                      id="proof-ref-input"
                      type="text"
                      value={referenceOrUrl}
                      onChange={(e) => {
                        setReferenceOrUrl(e.target.value);
                        setFormError('');
                      }}
                      placeholder={
                        evidenceType === 'portfolio'
                          ? 'https://github.com/... ou https://figma.com/...'
                          : evidenceType === 'diploma'
                            ? 'https://... ou n° RNCP / attestation'
                            : evidenceType === 'certificate'
                              ? 'https://www.credly.com/badges/... ou ID certificat'
                              : lang === 'fr'
                                ? 'Lien https:// ou référence (optionnel pour expérience)'
                                : 'https:// link or reference ID (optional for experience)'
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-[13px] focus:border-primary focus:outline-none"
                    />
                    {linkInspection.message && (
                      <p
                        className={`font-label text-[11.5px] flex items-center gap-1 ${
                          linkInspection.valid ? 'text-on-success-tint' : 'text-error'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          {linkInspection.valid ? 'check_circle' : 'error'}
                        </span>
                        <span>{linkInspection.message}</span>
                      </p>
                    )}
                  </div>

                  {/* Step 3: Context & Verifiable Details */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="proof-details-input"
                        className="font-label text-[12px] font-semibold text-on-surface"
                      >
                        {lang === 'fr'
                          ? '3. Contexte précis pour la vérification'
                          : '3. Specific context for verification'}
                      </label>
                      <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                        {details.trim().length}/500
                      </span>
                    </div>
                    <textarea
                      id="proof-details-input"
                      rows={3}
                      value={details}
                      onChange={(e) => {
                        setDetails(e.target.value);
                        setFormError('');
                      }}
                      placeholder={
                        lang === 'fr'
                          ? 'Précisez l’organisme, l’année, votre rôle exact ou l’impact mesurable...'
                          : 'Specify issuing organization, year, your exact role, or measurable outcome...'
                      }
                      className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-border text-[13px] focus:border-primary focus:outline-none resize-y"
                    />
                  </div>

                  {/* Optional Confidential File Attachment with Real SHA-256 Check */}
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-[12px] font-semibold text-on-surface">
                      {lang === 'fr'
                        ? 'Pièce jointe (optionnel · PDF, PNG, JPG · max 5 Mo)'
                        : 'Attachment (optional · PDF, PNG, JPG · max 5 MB)'}
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    {fileMeta ? (
                      <div className="rounded-[12px] bg-surface-container-low border border-border px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-label text-[12px] font-semibold text-on-surface block truncate">
                            {fileMeta.name} ({Math.max(1, Math.round(fileMeta.size / 1024))} Ko)
                          </span>
                          <span className="font-mono text-[10.5px] text-on-surface-variant block truncate">
                            SHA-256 : {fileMeta.sha256.slice(0, 20)}...
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={clearSelectedFile}
                          aria-label={lang === 'fr' ? 'Retirer le fichier' : 'Remove file'}
                          className="p-1.5 text-on-surface-variant hover:text-error"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[42px] px-3.5 rounded-[12px] border border-dashed border-border bg-surface hover:bg-surface-container-low font-label text-[12px] font-semibold text-on-surface-variant flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                          attach_file
                        </span>
                        <span>
                          {lang === 'fr'
                            ? 'Joindre une attestation ou un certificat (empreinte vérifiée)'
                            : 'Attach a certificate or attestation (verified digest)'}
                        </span>
                      </button>
                    )}
                    {fileError && (
                      <p className="font-label text-[11.5px] text-error" role="alert">
                        {fileError}
                      </p>
                    )}
                  </div>

                  {/* Deterministic Live Readiness Checklist */}
                  <div className="rounded-[12px] bg-surface border border-border p-3 flex flex-col gap-1.5">
                    <span className="font-label text-[11.5px] font-semibold text-on-surface">
                      {lang === 'fr'
                        ? 'Contrôle de fiabilité avant envoi'
                        : 'Pre-submission reliability check'}
                    </span>
                    <div className="flex flex-col gap-1 font-body text-[12px]">
                      <div className="flex items-center gap-2 text-on-surface">
                        <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                          check_circle
                        </span>
                        <span>
                          {lang === 'fr' ? 'Type sélectionné :' : 'Selected type:'} {guide.label}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-2 ${
                          readiness.hasVerifiableSource ? 'text-on-surface' : 'text-on-surface-variant'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[16px] ${
                            readiness.hasVerifiableSource ? 'text-primary' : 'text-outline'
                          }`}
                          aria-hidden="true"
                        >
                          {readiness.hasVerifiableSource ? 'check_circle' : 'radio_button_unchecked'}
                        </span>
                        <span>
                          {lang === 'fr'
                            ? 'Source vérifiable (lien HTTPS, identifiant officiel, fichier ou contexte >= 20 car.)'
                            : 'Verifiable source (HTTPS link, official ID, file, or >= 20 char context)'}
                        </span>
                      </div>
                      <div
                        className={`flex items-center gap-2 ${
                          readiness.isSecurityCompliant ? 'text-on-surface' : 'text-error'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[16px] ${
                            readiness.isSecurityCompliant ? 'text-primary' : 'text-error'
                          }`}
                          aria-hidden="true"
                        >
                          {readiness.isSecurityCompliant ? 'verified_user' : 'gpp_bad'}
                        </span>
                        <span>
                          {lang === 'fr'
                            ? 'Sécurité : aucun lien non chiffré ni schéma dangereux détecté'
                            : 'Security: no unencrypted links or unsafe schemes detected'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Confirmation Checkbox */}
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={confirmedAccurate}
                      onChange={(e) => {
                        setConfirmedAccurate(e.target.checked);
                        setFormError('');
                      }}
                      className="mt-1 h-4 w-4 accent-primary rounded"
                    />
                    <span className="font-body text-[12px] leading-[18px] text-on-surface-variant">
                      {lang === 'fr'
                        ? 'Je confirme que ces justificatifs concernent cette compétence et sont soumis uniquement pour sa vérification confidentielle. En cas d’ajustement proposé, la décision finale me revient.'
                        : 'I confirm these proofs belong to this skill and are submitted strictly for confidential verification. If an adjustment is proposed, the final decision remains mine.'}
                    </span>
                  </label>

                  {formError && (
                    <div
                      className="rounded-[10px] bg-error-tint text-on-error-tint px-3.5 py-2.5 font-label text-[12px] flex items-start gap-2"
                      role="alert"
                    >
                      <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
                        error
                      </span>
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-[44px] px-4 rounded-[12px] border border-border font-label text-[13px] font-semibold text-on-surface hover:bg-surface-container-low"
                    >
                      {lang === 'fr' ? 'Fermer' : 'Close'}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 min-h-[44px] px-4 rounded-[12px] bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-dark disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        verified_user
                      </span>
                      <span>
                        {submitting
                          ? lang === 'fr'
                            ? 'Enregistrement sécurisé...'
                            : 'Saving securely...'
                          : lang === 'fr'
                            ? 'Envoyer pour vérification'
                            : 'Submit for verification'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      )}
    </ModalSheet>
  );
};
