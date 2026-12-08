import React, { useMemo, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { AvatarPicker } from '../components/AvatarPicker';
import { DeviceCapabilitiesCard } from '../components/PermissionPrompts';
import { SkillVerificationModal } from '../components/SkillVerificationModal';
import { Avatar, ModalSheet, VerificationBadge } from '../components/UI';
import { useApp } from '../context/AppContext';
import {
  evaluatePasswordStrength,
  formatAuthError,
  validateEmailAddress,
  validateNewPassword,
  validatePseudonym,
} from '../lib/formErrors';
import {
  analyzeSkillCoherence,
  findCatalogSkillMatch,
  formatEvidenceDate,
  formatEvidenceStatusLabel,
  formatEvidenceTypeLabel,
  formatSkillTypeLabel,
  formatVerificationLevelLabel,
} from '../lib/skillVerification';
import { ProfileSkill, ProfileVisibility, SkillCorrectionProposal } from '../types';

export const MonCompteScreen: React.FC = () => {
  const {
    lang,
    setLang,
    theme,
    setTheme,
    t,
    user,
    allMembers,
    catalogs,
    updateUser,
    saveAvatarSelection,
    updatePrivacy,
    updateNotificationPreferences,
    addUserSkill,
    updateUserSkill,
    respondToSkillProposal,
    removeUserSkill,
    addUserExperience,
    removeUserExperience,
    changePassword,
    navigate,
    pendingDiscussionRequestsCount,
    pendingRevealRequestsCount,
    revealRequests,
    respondToRevealRequest,
    blockedMemberIds,
    unblockMember,
    signOut,
    deleteAccount,
    refreshAppData,
    rememberMe,
    setRememberMe,
    showToast,
  } = useApp();

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState<string | undefined>(user.avatarUrl);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarSaveError, setAvatarSaveError] = useState('');
  const [privateInfoOpen, setPrivateInfoOpen] = useState(false);
  const [experiencesOpen, setExperiencesOpen] = useState(false);
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const [revealModalOpen, setRevealModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Anonymous profile drafts
  const [pseudoDraft, setPseudoDraft] = useState(user.pseudonym);
  const [taglineDraft, setTaglineDraft] = useState(user.tagline);
  const [domainDraft, setDomainDraft] = useState(user.domain);
  const [yearsExpDraft, setYearsExpDraft] = useState(String(user.yearsExperience ?? 0));
  const [bioDraft, setBioDraft] = useState(user.bio);
  const [sectorsDraftList, setSectorsDraftList] = useState<string[]>(user.sectors);
  const [customSectorDraft, setCustomSectorDraft] = useState('');
  const [interestsDraft, setInterestsDraft] = useState(user.interests.join(', '));
  const [profileFormError, setProfileFormError] = useState('');

  // Private personal identity drafts (public.private_profiles)
  const [fullNameDraft, setFullNameDraft] = useState(user.privateProfile.fullName);
  const [roleDraft, setRoleDraft] = useState(user.privateProfile.professionalRole);
  const [orgDraft, setOrgDraft] = useState(user.privateProfile.organization);
  const [realEmailDraft, setRealEmailDraft] = useState(user.privateProfile.contactEmail);
  const [cityDraft, setCityDraft] = useState(user.privateProfile.city);
  const [countryDraft, setCountryDraft] = useState(user.privateProfile.country);
  const [privateFormError, setPrivateFormError] = useState('');

  // Experiences drafts (public.anonymous_experiences)
  const [expTitle, setExpTitle] = useState('');
  const [expOrgLabel, setExpOrgLabel] = useState('');
  const [expStartDate, setExpStartDate] = useState('');
  const [expEndDate, setExpEndDate] = useState('');
  const [expIsCurrent, setExpIsCurrent] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expError, setExpError] = useState('');

  // Skills drafts
  const [skillCatalogFilter, setSkillCatalogFilter] = useState<'all' | 'tech' | 'produit' | 'rh'>('all');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('');
  const [newSkillType, setNewSkillType] = useState<'technical' | 'functional' | 'domain'>('functional');
  const [skillFormError, setSkillFormError] = useState('');
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [editSkillName, setEditSkillName] = useState('');
  const [editSkillDesc, setEditSkillDesc] = useState('');
  const [editSkillType, setEditSkillType] = useState<'technical' | 'functional' | 'domain'>('functional');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyModalSkillId, setVerifyModalSkillId] = useState<string | null>(null);

  // Password & delete account state
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const newPwdStrength = evaluatePasswordStrength(newPassword, lang);

  const progress = useMemo(() => {
    let score = 25;
    if (user.bio.trim().length > 15) score += 20;
    if (user.skills.length >= 2) score += 20;
    if (
      user.skills.some(
        (s) => s.verificationLevel === 'evaluated' || s.verificationLevel === 'justified'
      )
    ) {
      score += 15;
    }
    if (user.experiences.length > 0) score += 10;
    if (user.sectors.length > 0 && user.interests.length > 0) score += 10;
    return Math.min(100, score);
  }, [user]);

  const skillTypeLabel = (type?: ProfileSkill['skillType']) =>
    formatSkillTypeLabel(type ?? 'functional', lang);

  const getActiveSkillProposal = React.useCallback(
    (skill: ProfileSkill): { proposal: SkillCorrectionProposal; evidenceId: string | null } | null => {
      const modEvidence = skill.evidences.find(
        (ev) => ev.correctionProposal && ev.correctionProposal.status === 'pending'
      );
      if (modEvidence?.correctionProposal) {
        return { proposal: modEvidence.correctionProposal, evidenceId: modEvidence.id };
      }
      const coherence = analyzeSkillCoherence(skill, catalogs.skills, lang);
      if (coherence) {
        return { proposal: coherence, evidenceId: null };
      }
      return null;
    },
    [catalogs.skills, lang]
  );

  const pendingProposalsCount = useMemo(
    () => user.skills.filter((sk) => Boolean(getActiveSkillProposal(sk))).length,
    [user.skills, getActiveSkillProposal]
  );

  const customSkillSuggestion = useMemo(
    () => (newSkillName.trim().length >= 2 ? findCatalogSkillMatch(newSkillName, catalogs.skills) : null),
    [catalogs.skills, newSkillName]
  );

  const availableSectorLabels = catalogs.sectors.map((s) => (lang === 'fr' ? s.fr : s.en));
  const customSelectedSectors = sectorsDraftList.filter((s) => !availableSectorLabels.includes(s));

  const toggleDraftSector = (sector: string) => {
    setSectorsDraftList((prev) =>
      prev.includes(sector) ? prev.filter((item) => item !== sector) : [...prev, sector]
    );
  };

  const handleAddCustomDraftSector = () => {
    const trimmed = customSectorDraft.trim();
    if (trimmed.length < 2) {
      setProfileFormError(
        lang === 'fr'
          ? 'Veuillez saisir au moins 2 caractères pour le secteur.'
          : 'Please enter at least 2 characters for the sector.'
      );
      return;
    }
    if (!sectorsDraftList.includes(trimmed)) {
      setSectorsDraftList((prev) => [...prev, trimmed]);
    }
    setProfileFormError('');
    setCustomSectorDraft('');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFormError('');
    const cleanPseudo = pseudoDraft.trim();
    const pseudoErr = validatePseudonym(cleanPseudo, lang);
    if (pseudoErr) {
      setProfileFormError(pseudoErr);
      return;
    }
    const pseudoTaken = allMembers.some(
      (m) => m.id !== user.profileId && m.pseudonym.toLowerCase() === cleanPseudo.toLowerCase()
    );
    if (pseudoTaken) {
      setProfileFormError(
        lang === 'fr'
          ? 'Ce pseudonyme est déjà utilisé par un autre membre.'
          : 'This pseudonym is already used by another member.'
      );
      return;
    }
    const parsedYears = Number.parseInt(yearsExpDraft, 10);
    if (Number.isNaN(parsedYears) || parsedYears < 0 || parsedYears > 60) {
      setProfileFormError(
        lang === 'fr'
          ? 'Veuillez indiquer un nombre d’années d’expérience compris entre 0 et 60.'
          : 'Please enter years of experience between 0 and 60.'
      );
      return;
    }
    if (bioDraft.trim().length > 0 && bioDraft.trim().length < 10) {
      setProfileFormError(
        lang === 'fr'
          ? 'Votre présentation anonyme doit comporter au moins 10 caractères.'
          : 'Your anonymous bio should be at least 10 characters long.'
      );
      return;
    }

    const parsedInterests = interestsDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const nextDomain = domainDraft.trim() || user.domain;

    updateUser({
      pseudonym: cleanPseudo,
      tagline: taglineDraft.trim(),
      domain: nextDomain,
      domains: nextDomain ? Array.from(new Set([nextDomain, ...user.domains.filter((d) => d !== user.domain)])) : user.domains,
      yearsExperience: parsedYears,
      bio: bioDraft.trim() || user.bio,
      sectors: sectorsDraftList,
      sector: sectorsDraftList[0] ?? user.sector,
      interests: parsedInterests,
    });
    setEditProfileOpen(false);
    showToast(lang === 'fr' ? 'Profil anonyme mis à jour' : 'Anonymous profile updated');
  };

  const handleSaveRealIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    setPrivateFormError('');
    if (fullNameDraft.trim().length < 2) {
      setPrivateFormError(
        lang === 'fr'
          ? 'Veuillez indiquer votre nom complet (2 caractères minimum).'
          : 'Please enter your full name (at least 2 characters).'
      );
      return;
    }
    if (roleDraft.trim().length < 2) {
      setPrivateFormError(
        lang === 'fr'
          ? 'Veuillez indiquer votre poste ou fonction.'
          : 'Please enter your role or title.'
      );
      return;
    }
    const emailErr = validateEmailAddress(realEmailDraft, lang);
    if (emailErr) {
      setPrivateFormError(emailErr);
      return;
    }

    updateUser({
      privateProfile: {
        userId: user.id,
        fullName: fullNameDraft.trim(),
        professionalRole: roleDraft.trim(),
        organization: orgDraft.trim(),
        contactEmail: realEmailDraft.trim(),
        city: cityDraft.trim(),
        country: countryDraft.trim(),
        createdAt: user.privateProfile.createdAt,
        updatedAt: new Date().toISOString(),
      },
    });
    setPrivateInfoOpen(false);
    showToast(
      lang === 'fr'
        ? 'Informations personnelles privées enregistrées'
        : 'Private personal details saved'
    );
  };

  const handleAddExperience = (e: React.FormEvent) => {
    e.preventDefault();
    setExpError('');
    if (expTitle.trim().length < 2) {
      setExpError(
        lang === 'fr'
          ? 'Veuillez saisir un intitulé de rôle (2 caractères minimum).'
          : 'Please enter a role title (at least 2 characters).'
      );
      return;
    }
    if (!expIsCurrent && expStartDate && expEndDate && expEndDate < expStartDate) {
      setExpError(
        lang === 'fr'
          ? 'La date de fin doit être postérieure à la date de début.'
          : 'End date must be on or after start date.'
      );
      return;
    }

    const computedDuration = expStartDate
      ? expIsCurrent
        ? `${expStartDate.slice(0, 4)} – ${lang === 'fr' ? 'Aujourd’hui' : 'Present'}`
        : expEndDate
          ? `${expStartDate.slice(0, 4)} – ${expEndDate.slice(0, 4)}`
          : expStartDate.slice(0, 4)
      : lang === 'fr'
        ? 'Expérience confirmée'
        : 'Verified tenure';

    addUserExperience({
      title: expTitle.trim(),
      organizationLabel: expOrgLabel.trim() || (lang === 'fr' ? 'Organisation confidentielle' : 'Confidential organization'),
      startDate: expStartDate || undefined,
      endDate: expIsCurrent ? undefined : expEndDate || undefined,
      isCurrent: expIsCurrent,
      durationLabel: computedDuration,
      description: expDesc.trim() || (lang === 'fr' ? 'Expérience professionnelle anonymisée.' : 'Anonymized professional experience.'),
    });
    setExpTitle('');
    setExpOrgLabel('');
    setExpStartDate('');
    setExpEndDate('');
    setExpIsCurrent(false);
    setExpDesc('');
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    setSkillFormError('');
    const cleanName = newSkillName.trim();
    if (cleanName.length < 2) {
      setSkillFormError(
        lang === 'fr'
          ? 'Veuillez saisir un nom de compétence (2 caractères minimum).'
          : 'Please enter a skill name (at least 2 characters).'
      );
      return;
    }
    if (user.skills.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
      setSkillFormError(
        lang === 'fr'
          ? 'Cette compétence figure déjà dans votre profil.'
          : 'This skill is already in your profile.'
      );
      return;
    }
    const exactMatch = catalogs.skills.find(
      (item) => item.fr.toLowerCase() === cleanName.toLowerCase() || item.en.toLowerCase() === cleanName.toLowerCase()
    );
    addUserSkill({
      skillId: exactMatch?.id,
      categoryId: exactMatch?.categoryId,
      name: cleanName,
      skillType: newSkillType,
      description: newSkillDesc.trim() || (lang === 'fr' ? 'Compétence déclarée' : 'Declared skill'),
      verificationLevel: 'declared',
    });
    setNewSkillName('');
    setNewSkillDesc('');
  };

  const openVerificationForSkill = (skillId: string | null) => {
    setVerifyModalSkillId(skillId);
    setVerifyModalOpen(true);
  };

  const verifiedSkillsCount = useMemo(
    () =>
      user.skills.filter(
        (s) => s.verificationLevel === 'justified' || s.verificationLevel === 'evaluated'
      ).length,
    [user.skills]
  );

  const hasUnverifiedSkills = useMemo(
    () => user.skills.some((s) => s.verificationLevel === 'declared'),
    [user.skills]
  );

  const startEditSkill = (skill: ProfileSkill) => {
    setEditingSkillId(skill.id);
    setEditSkillName(skill.name);
    setEditSkillDesc(skill.description);
    setEditSkillType(skill.skillType ?? 'functional');
    setSkillFormError('');
  };

  const handleSaveSkillEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setSkillFormError('');
    if (!editingSkillId) return;
    const cleanName = editSkillName.trim();
    if (cleanName.length < 2) {
      setSkillFormError(
        lang === 'fr'
          ? 'Le nom de la compétence doit contenir au moins 2 caractères.'
          : 'Skill name must be at least 2 characters.'
      );
      return;
    }
    const duplicate = user.skills.some(
      (s) => s.id !== editingSkillId && s.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setSkillFormError(
        lang === 'fr'
          ? 'Une autre compétence porte déjà ce nom sur votre profil.'
          : 'Another skill on your profile already has this name.'
      );
      return;
    }
    const exactMatch = catalogs.skills.find(
      (item) => item.fr.toLowerCase() === cleanName.toLowerCase() || item.en.toLowerCase() === cleanName.toLowerCase()
    );
    updateUserSkill(editingSkillId, {
      name: cleanName,
      skillId: exactMatch?.id,
      categoryId: exactMatch?.categoryId,
      description: editSkillDesc.trim() || (lang === 'fr' ? 'Compétence déclarée' : 'Declared skill'),
      skillType: editSkillType,
    });
    setEditingSkillId(null);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentPassword) {
      setPasswordError(
        lang === 'fr'
          ? 'Veuillez saisir votre mot de passe actuel.'
          : 'Please enter your current password.'
      );
      return;
    }
    const pwdErr = validateNewPassword(newPassword, lang);
    if (pwdErr) {
      setPasswordError(pwdErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(
        lang === 'fr'
          ? 'Les deux nouveaux mots de passe ne correspondent pas.'
          : 'The two new passwords do not match.'
      );
      return;
    }
    setPasswordSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordOpen(false);
    } catch (err) {
      setPasswordError(formatAuthError(err, 'password', lang));
    } finally {
      setPasswordSubmitting(false);
    }
  };

  return (
    <AppShell activeTab="mon-compte">
      {/* Anonymous Identity Summary */}
      <section className="bg-surface border border-border rounded-[16px] p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setAvatarDraft(user.avatarUrl);
                setAvatarModalOpen(true);
              }}
              aria-label={lang === 'fr' ? 'Choisir un avatar anonyme' : 'Choose an anonymous avatar'}
              className="relative rounded-full shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Avatar
                src={user.avatarUrl}
                initials={user.initials}
                alt={user.pseudonym}
                size="lg"
              />
              <span
                className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-surface border border-border text-primary flex items-center justify-center shadow-xs group-hover:bg-primary group-hover:text-on-primary transition-colors"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-[14px]">palette</span>
              </span>
            </button>
            <div className="flex flex-col gap-0.5 min-w-0">
              <h1 className="font-headline text-[20px] leading-[28px] font-semibold text-on-surface truncate">
                {user.pseudonym}
              </h1>
              <span className="font-mono text-[12px] text-on-surface-variant">
                {t('activeAnonymousProfile')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAvatarDraft(user.avatarUrl);
                setAvatarModalOpen(true);
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-[12px] bg-primary-tint text-on-primary-tint font-label text-[12px] font-semibold hover:opacity-90 inline-flex items-center gap-1.5 shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                face_retouching_natural
              </span>
              <span className="hidden sm:inline">
                {lang === 'fr' ? 'Avatar' : 'Avatar'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPseudoDraft(user.pseudonym);
                setAvatarDraft(user.avatarUrl);
                setTaglineDraft(user.tagline);
                setDomainDraft(user.domain);
                setYearsExpDraft(String(user.yearsExperience ?? 0));
                setBioDraft(user.bio);
                setSectorsDraftList(user.sectors);
                setCustomSectorDraft('');
                setInterestsDraft(user.interests.join(', '));
                setEditProfileOpen(true);
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-[12px] bg-surface border border-border text-on-surface font-label text-[12px] font-semibold hover:bg-surface-container-low shrink-0"
            >
              {t('edit')}
            </button>
          </div>
        </div>

        {user.tagline && (
          <p className="font-title text-[14px] font-medium text-primary">
            {user.tagline}
          </p>
        )}

        <p className="font-body text-[14px] leading-[22px] text-on-surface-variant text-pretty">
          {user.bio}
        </p>

        {/* Sectors & Interests Tags */}
        {(user.sectors.length > 0 || user.interests.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {user.sectors.map((sec) => (
              <span
                key={`sec-${sec}`}
                className="px-2.5 py-0.5 rounded-full bg-primary-tint text-on-primary-tint font-label text-[11px] font-medium"
              >
                {sec}
              </span>
            ))}
            {user.interests.map((interest) => (
              <span
                key={`int-${interest}`}
                className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-border text-on-surface-variant font-label text-[11px]"
              >
                {interest}
              </span>
            ))}
          </div>
        )}

        {/* Profile Progress */}
        <div className="flex flex-col gap-1.5 pt-2 border-t border-border">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface">
              {t('profileProgress')}
            </span>
            <span className="font-mono text-[12px] text-primary tabular-nums">{progress}%</span>
          </div>
          <div
            className="w-full h-2 rounded-full bg-surface-container overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </section>

      {/* Skills & Verification */}
      <section aria-labelledby="compte-competences" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 id="compte-competences" className="font-headline text-[20px] font-semibold text-on-surface">
              {t('mySkills')}
            </h2>
            {user.skills.length > 0 && (
              <span className="font-mono text-[11.5px] text-on-surface-variant tabular-nums">
                {verifiedSkillsCount}/{user.skills.length}{' '}
                {lang === 'fr' ? 'vérifiées' : 'verified'}
              </span>
            )}
            {pendingProposalsCount > 0 && (
              <span className="font-label text-[11.5px] font-semibold text-warning">
                · {pendingProposalsCount} {lang === 'fr' ? 'proposition(s)' : 'suggestion(s)'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user.skills.length > 0 && (
              <button
                type="button"
                onClick={() => openVerificationForSkill(null)}
                className={`min-h-[36px] px-3.5 rounded-[10px] font-label text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  hasUnverifiedSkills
                    ? 'bg-primary text-on-primary hover:bg-primary-dark'
                    : 'bg-primary-tint text-on-primary-tint hover:opacity-90'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  verified_user
                </span>
                <span>
                  {lang === 'fr' ? 'Vérifier une compétence' : 'Verify a skill'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSkillsModalOpen(true)}
              className="min-h-[36px] px-2.5 font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
            >
              {t('manage')}
            </button>
          </div>
        </div>

        {/* Clear 3-Step Verification Clues */}
        <div className="bg-primary-tint/40 border border-border rounded-[14px] p-4 flex flex-col gap-2">
          <div className="flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5" aria-hidden="true">
              verified_user
            </span>
            <div className="flex flex-col gap-1">
              <span className="font-label text-[12.5px] font-semibold text-on-surface">
                {lang === 'fr'
                  ? 'Comment faire vérifier vos compétences en toute sécurité ?'
                  : 'How to verify your skills confidentially and reliably'}
              </span>
              <p className="font-body text-[12px] leading-[18px] text-on-surface-variant">
                {lang === 'fr'
                  ? '1. Cliquez sur « Vérifier » face à une compétence · 2. Ajoutez un lien HTTPS (Credly, GitHub, Figma…), un n° d’attestation/RNCP ou une réalisation précise · 3. Examen confidentiel sans exposition publique (votre choix reste toujours final en cas d’ajustement proposé).'
                  : '1. Click “Verify” on any skill · 2. Provide an HTTPS link (Credly, GitHub, Figma…), an official credential ID, or verifiable details · 3. Confidential review with zero public exposure (you always keep the final say on any suggested adjustment).'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-[16px] divide-y divide-border">
          {user.skills.length === 0 ? (
            <div className="p-5 flex items-center justify-between gap-3">
              <p className="font-body text-[13px] text-on-surface-variant">
                {lang === 'fr'
                  ? 'Ajoutez vos compétences clés puis cliquez sur « Vérifier » pour transmettre vos justificatifs confidentiels.'
                  : 'Add your core skills, then click “Verify” to submit confidential proofs.'}
              </p>
              <button
                type="button"
                onClick={() => setSkillsModalOpen(true)}
                className="shrink-0 min-h-[38px] px-3.5 rounded-[10px] bg-primary text-on-primary font-label text-[12px] font-semibold"
              >
                {lang === 'fr' ? '+ Ajouter' : '+ Add'}
              </button>
            </div>
          ) : (
            user.skills.map((skill) => {
              const latestEvidence = skill.evidences[0];
              const hasPendingEvidence = skill.evidences.some((ev) => ev.reviewStatus === 'pending');
              const hasRejectedEvidence = skill.evidences.some((ev) => ev.reviewStatus === 'rejected');
              const activeProposal = getActiveSkillProposal(skill);
              return (
                <div key={skill.id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-title text-[14px] font-semibold text-on-surface truncate">
                          {skill.name}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-variant">
                          · {skillTypeLabel(skill.skillType)}
                        </span>
                      </div>
                      {latestEvidence ? (
                        <span className="font-mono text-[11px] text-on-surface-variant block mt-0.5">
                          {formatEvidenceTypeLabel(latestEvidence.evidenceType, lang)} ·{' '}
                          {formatEvidenceStatusLabel(
                            latestEvidence.reviewStatus,
                            Boolean(latestEvidence.correctionProposal?.status === 'pending'),
                            lang
                          )}
                          {latestEvidence.createdAt
                            ? ` · ${formatEvidenceDate(latestEvidence.createdAt, lang)}`
                            : ''}
                        </span>
                      ) : (
                        <span className="font-body text-[11.5px] text-on-surface-variant block mt-0.5">
                          {lang === 'fr'
                            ? 'Aucun justificatif envoyé · Indice : lien HTTPS, certificat ou réalisation'
                            : 'No proof sent yet · Tip: HTTPS link, certificate ID, or verifiable outcome'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <VerificationBadge
                        level={skill.verificationLevel}
                        hasPendingEvidence={hasPendingEvidence}
                        onClick={() => openVerificationForSkill(skill.id)}
                      />
                      {skill.verificationLevel !== 'evaluated' && (
                        <button
                          type="button"
                          onClick={() => openVerificationForSkill(skill.id)}
                          className={`min-h-[34px] px-3 rounded-[9px] font-label text-[11.5px] font-semibold inline-flex items-center gap-1 transition-colors ${
                            hasPendingEvidence
                              ? 'bg-surface border border-border text-on-surface hover:bg-surface-container-low'
                              : 'bg-primary-tint text-on-primary-tint border border-primary/25 hover:bg-primary hover:text-on-primary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            {hasPendingEvidence ? 'visibility' : 'verified_user'}
                          </span>
                          <span>
                            {hasPendingEvidence
                              ? lang === 'fr'
                                ? 'Suivre'
                                : 'Track'
                              : hasRejectedEvidence
                                ? lang === 'fr'
                                  ? 'Corriger'
                                  : 'Fix proof'
                                : skill.verificationLevel === 'justified'
                                  ? lang === 'fr'
                                    ? 'Évaluer'
                                    : 'Upgrade'
                                  : lang === 'fr'
                                    ? 'Vérifier'
                                    : 'Verify'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {hasRejectedEvidence && latestEvidence?.humanNote && (
                    <div className="rounded-[10px] bg-error-tint/45 border border-error/25 px-3 py-2 flex items-start justify-between gap-2">
                      <p className="font-body text-[12px] text-on-surface">
                        <strong>
                          {lang === 'fr' ? 'Complément demandé :' : 'Revision note:'}
                        </strong>{' '}
                        {latestEvidence.humanNote}
                      </p>
                    </div>
                  )}

                  {activeProposal && (
                    <div className="rounded-[12px] bg-warning-tint/60 border border-border p-3 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-label text-[12px] font-semibold text-on-surface flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                            tips_and_updates
                          </span>
                          {activeProposal.proposal.source === 'moderator'
                            ? lang === 'fr'
                              ? 'Ajustement proposé après vérification'
                              : 'Suggested adjustment after review'
                            : lang === 'fr'
                              ? 'Correspondance suggérée (catalogue vérifié)'
                              : 'Suggested catalog match'}
                        </span>
                        <span className="font-mono text-[10px] text-on-surface-variant">
                          {lang === 'fr' ? 'Votre décision' : 'Your choice'}
                        </span>
                      </div>
                      <p className="font-body text-[12px] leading-[18px] text-on-surface-variant">
                        {activeProposal.proposal.reason}
                      </p>
                      <div className="text-[12px] font-label text-on-surface bg-surface/80 rounded-[8px] px-2.5 py-1.5 border border-border">
                        {lang === 'fr' ? 'Proposition :' : 'Suggestion:'}{' '}
                        <strong>{activeProposal.proposal.suggestedName}</strong>
                        {activeProposal.proposal.suggestedSkillType &&
                          ` · ${formatSkillTypeLabel(activeProposal.proposal.suggestedSkillType, lang)}`}
                        {activeProposal.proposal.suggestedVerificationLevel &&
                          ` · ${formatVerificationLevelLabel(activeProposal.proposal.suggestedVerificationLevel, lang)}`}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            respondToSkillProposal(
                              skill.id,
                              activeProposal.evidenceId,
                              activeProposal.proposal,
                              'accept'
                            )
                          }
                          className="min-h-[34px] px-3 rounded-[8px] bg-primary text-on-primary font-label text-[11px] font-semibold hover:bg-primary-dark"
                        >
                          {lang === 'fr' ? 'Accepter la proposition' : 'Accept suggestion'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            startEditSkill(skill);
                            setSkillsModalOpen(true);
                          }}
                          className="min-h-[34px] px-3 rounded-[8px] bg-surface border border-border font-label text-[11px] font-semibold text-on-surface"
                        >
                          {lang === 'fr' ? 'Modifier moi-même' : 'Edit manually'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondToSkillProposal(
                              skill.id,
                              activeProposal.evidenceId,
                              activeProposal.proposal,
                              'dismiss'
                            )
                          }
                          className="min-h-[34px] px-3 rounded-[8px] text-on-surface-variant hover:text-on-surface font-label text-[11px] font-semibold"
                        >
                          {lang === 'fr' ? 'Conserver mon choix' : 'Keep my choice'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Anonymized Experiences */}
      <section aria-labelledby="compte-experiences" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="compte-experiences" className="font-headline text-[20px] font-semibold text-on-surface">
            {t('anonymizedExperiences')}
          </h2>
          <button
            type="button"
            onClick={() => setExperiencesOpen(true)}
            className="font-label text-[12px] font-semibold text-primary hover:text-primary-dark"
          >
            {t('manage')}
          </button>
        </div>

        <div className="bg-surface border border-border rounded-[16px] divide-y divide-border">
          {user.experiences.length === 0 ? (
            <p className="p-4 font-body text-[13px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Aucune expérience anonymisée ajoutée pour le moment.'
                : 'No anonymized experiences added yet.'}
            </p>
          ) : (
            user.experiences.map((exp) => (
              <div key={exp.id} className="p-4 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-title text-[14px] font-semibold text-on-surface block">
                      {exp.title}
                    </span>
                    {exp.organizationLabel && (
                      <span className="font-mono text-[11px] text-primary">
                        {exp.organizationLabel}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-on-surface-variant shrink-0">
                    {exp.durationLabel ?? (exp.isCurrent ? (lang === 'fr' ? 'En cours' : 'Current') : '')}
                  </span>
                </div>
                <p className="font-body text-[13px] text-on-surface-variant leading-[19px]">
                  {exp.description}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Requests, Private Identity, & Settings Links */}
      <section aria-labelledby="compte-espace" className="flex flex-col gap-3">
        <h2 id="compte-espace" className="font-headline text-[20px] font-semibold text-on-surface">
          {t('exchangesAndSettings')}
        </h2>

        <div className="bg-surface border border-border rounded-[16px] divide-y divide-border overflow-hidden">
          <button
            type="button"
            onClick={() => navigate('demande-discussion')}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                mark_chat_unread
              </span>
              <span className="font-title text-[14px] font-semibold text-on-surface">
                {t('discussionRequests')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center min-w-6 h-5 px-1.5 rounded-full bg-primary text-on-primary font-mono text-[11px] tabular-nums">
                {pendingDiscussionRequestsCount}
              </span>
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRevealModalOpen(true)}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant" aria-hidden="true">
                visibility
              </span>
              <span className="font-title text-[14px] font-semibold text-on-surface">
                {t('revealRequests')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center min-w-6 h-5 px-1.5 rounded-full bg-surface-container text-on-surface font-mono text-[11px] tabular-nums">
                {pendingRevealRequestsCount}
              </span>
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setFullNameDraft(user.privateProfile.fullName);
              setRoleDraft(user.privateProfile.professionalRole);
              setOrgDraft(user.privateProfile.organization);
              setRealEmailDraft(user.privateProfile.contactEmail);
              setCityDraft(user.privateProfile.city);
              setCountryDraft(user.privateProfile.country);
              setPrivateInfoOpen(true);
            }}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant" aria-hidden="true">
                badge
              </span>
              <div className="flex flex-col">
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Informations personnelles privées' : 'Private personal identity'}
                </span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {user.privateProfile.fullName} · {lang === 'fr' ? 'Protégé jusqu’au Reveal' : 'Protected until Reveal'}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPrivacyModalOpen(true)}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant" aria-hidden="true">
                shield
              </span>
              <span className="font-title text-[14px] font-semibold text-on-surface">
                {t('privacy')}
              </span>
            </div>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsModalOpen(true)}
            className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant" aria-hidden="true">
                settings
              </span>
              <span className="font-title text-[14px] font-semibold text-on-surface">
                {t('settings')}
              </span>
            </div>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </button>

          {(user.roles.includes('admin') || user.roles.includes('moderator')) && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-container-low transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Modération & Administration' : 'Moderation & Administration'}
                </span>
              </div>
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Modal: Edit Anonymous Profile */}
      <ModalSheet
        open={editProfileOpen}
        onClose={() => {
          setEditProfileOpen(false);
          setProfileFormError('');
        }}
        title={lang === 'fr' ? 'Modifier mon profil anonyme' : 'Edit anonymous profile'}
      >
        <form noValidate onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-[12px] bg-surface-container-low border border-border">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                src={user.avatarUrl}
                initials={user.initials}
                alt={user.pseudonym}
                size="md"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Avatar anonyme' : 'Anonymous avatar'}
                </span>
                <span className="font-body text-[11.5px] text-on-surface-variant truncate">
                  {lang === 'fr' ? '70 modèles pré-enregistrés' : '70 pre-built designs'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAvatarDraft(user.avatarUrl);
                setEditProfileOpen(false);
                setAvatarModalOpen(true);
              }}
              className="min-h-[36px] px-3 rounded-[10px] bg-surface border border-border font-label text-[12px] font-semibold text-primary hover:bg-surface-container shrink-0"
            >
              {lang === 'fr' ? 'Choisir' : 'Choose'}
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="edit-pseudo" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Pseudonyme' : 'Pseudonym'}
            </label>
            <input
              id="edit-pseudo"
              type="text"
              value={pseudoDraft}
              onChange={(e) => {
                setPseudoDraft(e.target.value);
                setProfileFormError('');
              }}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="edit-tagline" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Accroche professionnelle anonyme' : 'Anonymous tagline'}
            </label>
            <input
              id="edit-tagline"
              type="text"
              value={taglineDraft}
              onChange={(e) => setTaglineDraft(e.target.value)}
              placeholder={lang === 'fr' ? 'Ex. Architecture Produit & Gouvernance IA' : 'E.g. Product Architecture & AI Governance'}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 flex flex-col gap-1">
              <label htmlFor="edit-domain" className="font-label text-[12px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Domaine principal' : 'Primary domain'}
              </label>
              <select
                id="edit-domain"
                value={domainDraft}
                onChange={(e) => setDomainDraft(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[13px]"
              >
                {catalogs.domains.map((d) => {
                  const val = lang === 'fr' ? d.fr : d.en;
                  return (
                    <option key={d.id} value={val}>
                      {val}
                    </option>
                  );
                })}
                {!catalogs.domains.some((d) => d.fr === domainDraft || d.en === domainDraft) && domainDraft && (
                  <option value={domainDraft}>{domainDraft}</option>
                )}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="edit-years" className="font-label text-[12px] font-semibold text-on-surface">
                {lang === 'fr' ? "Années d'exp." : 'Years exp.'}
              </label>
              <input
                id="edit-years"
                type="number"
                min={0}
                max={60}
                value={yearsExpDraft}
                onChange={(e) => setYearsExpDraft(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-mono text-[14px]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="edit-bio" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Présentation anonyme' : 'Anonymous bio'}
            </label>
            <textarea
              id="edit-bio"
              rows={3}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              className="w-full p-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                {lang === 'fr' ? "Secteurs d'activité & domaines" : 'Industry sectors & domains'}
              </span>
              <span className="font-mono text-[11px] text-primary tabular-nums">
                {sectorsDraftList.length} {lang === 'fr' ? 'sélectionné(s)' : 'selected'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availableSectorLabels.map((sec) => {
                const active = sectorsDraftList.includes(sec);
                return (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDraftSector(sec)}
                    className={`min-h-[34px] px-3 py-1 rounded-full font-label text-[12px] font-semibold transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface border border-border text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    {sec}
                  </button>
                );
              })}
              {customSelectedSectors.map((sec) => (
                <button
                  key={`custom-edit-sec-${sec}`}
                  type="button"
                  aria-pressed={true}
                  onClick={() => toggleDraftSector(sec)}
                  className="min-h-[34px] px-3 py-1 rounded-full font-label text-[12px] font-semibold bg-primary text-on-primary transition-colors"
                >
                  {sec}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSectorDraft}
                onChange={(e) => setCustomSectorDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomDraftSector();
                  }
                }}
                placeholder={
                  lang === 'fr'
                    ? 'Autre secteur (ex. Aérospatial, AssurTech...)'
                    : 'Other sector (e.g. Aerospace, InsurTech...)'
                }
                className="flex-1 min-h-[40px] px-3 rounded-[10px] bg-surface border border-border text-on-surface font-body text-[13px]"
              />
              <button
                type="button"
                onClick={handleAddCustomDraftSector}
                className="min-h-[40px] px-3.5 rounded-[10px] bg-surface border border-border font-label text-[12px] font-semibold text-primary hover:bg-surface-container-low shrink-0"
              >
                {lang === 'fr' ? '+ Ajouter' : '+ Add'}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="edit-interests" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? "Centres d'intérêt (séparés par une virgule)" : 'Interests (comma-separated)'}
            </label>
            <input
              id="edit-interests"
              type="text"
              value={interestsDraft}
              onChange={(e) => setInterestsDraft(e.target.value)}
              placeholder={lang === 'fr' ? 'Ex. Culture écrite, Design sobre' : 'E.g. Written culture, Frugal design'}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          {profileFormError && (
            <p className="rounded-[10px] bg-error-tint text-on-error-tint px-3.5 py-2.5 font-label text-[12px]" role="alert">
              {profileFormError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
          >
            {lang === 'fr' ? 'Enregistrer' : 'Save'}
          </button>
        </form>
      </ModalSheet>

      {/* Modal: Choose Anonymous Preset Avatar (70 models) */}
      <ModalSheet
        open={avatarModalOpen}
        onClose={() => {
          if (!savingAvatar) {
            setAvatarModalOpen(false);
            setAvatarSaveError('');
          }
        }}
        title={lang === 'fr' ? 'Choisir un avatar anonyme (70 modèles)' : 'Choose an anonymous avatar (70 presets)'}
      >
        <div className="flex flex-col gap-4">
          <AvatarPicker
            lang={lang}
            value={avatarDraft}
            initials={user.initials}
            pseudonym={user.pseudonym}
            onChange={(next) => {
              setAvatarDraft(next);
              setAvatarSaveError('');
            }}
          />
          {avatarSaveError && (
            <p
              className="rounded-[10px] bg-error-tint text-on-error-tint px-3.5 py-2.5 font-label text-[12px]"
              role="alert"
            >
              {avatarSaveError}
            </p>
          )}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={savingAvatar}
              onClick={() => {
                setAvatarModalOpen(false);
                setAvatarSaveError('');
              }}
              className="flex-1 min-h-[44px] rounded-[12px] bg-surface border border-border font-label text-[13px] font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-60"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={savingAvatar}
              onClick={async () => {
                setSavingAvatar(true);
                setAvatarSaveError('');
                try {
                  const res = await saveAvatarSelection(avatarDraft);
                  if (!res.ok) {
                    setAvatarSaveError(
                      res.error ||
                        (lang === 'fr'
                          ? 'Impossible d’enregistrer cet avatar sur votre compte.'
                          : 'Unable to save this avatar to your account.')
                    );
                    return;
                  }
                  setAvatarModalOpen(false);
                  if (res.persistedRemotely) {
                    showToast(
                      lang === 'fr'
                        ? 'Avatar enregistré et synchronisé sur tous vos appareils'
                        : 'Avatar saved and synced across all your devices'
                    );
                  } else if (res.queuedOffline) {
                    showToast(
                      lang === 'fr'
                        ? 'Avatar enregistré sur cet appareil (synchronisation auto en ligne)'
                        : 'Avatar saved locally (will sync automatically when online)'
                    );
                  } else {
                    showToast(
                      lang === 'fr'
                        ? 'Avatar mémorisé sur cet appareil'
                        : 'Avatar saved on this device'
                    );
                  }
                } finally {
                  setSavingAvatar(false);
                }
              }}
              className="flex-1 min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-primary-dark disabled:opacity-60"
            >
              {savingAvatar
                ? lang === 'fr'
                  ? 'Enregistrement...'
                  : 'Saving...'
                : lang === 'fr'
                  ? 'Appliquer cet avatar'
                  : 'Apply avatar'}
            </button>
          </div>
        </div>
      </ModalSheet>

      {/* Modal: Private Personal Info (Real Identity for Reveal) */}
      <ModalSheet
        open={privateInfoOpen}
        onClose={() => {
          setPrivateInfoOpen(false);
          setPrivateFormError('');
        }}
        title={lang === 'fr' ? 'Informations personnelles privées' : 'Private personal identity'}
      >
        <form noValidate onSubmit={handleSaveRealIdentity} className="flex flex-col gap-4">
          <div className="bg-primary-tint/50 border border-border rounded-[12px] p-3 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5" aria-hidden="true">
              lock
            </span>
            <p className="font-body text-[12px] leading-[18px] text-on-surface">
              {lang === 'fr'
                ? 'Ces informations ne sont jamais publiques. Elles ne sont partagées qu’après un Reveal mutuel et selon les champs autorisés dans Confidentialité.'
                : 'This information is never public. It is only shared after a mutual Reveal according to your Privacy field settings.'}
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="real-fullname" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Nom réel' : 'Full name'}
            </label>
            <input
              id="real-fullname"
              type="text"
              value={fullNameDraft}
              onChange={(e) => {
                setFullNameDraft(e.target.value);
                setPrivateFormError('');
              }}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="real-role" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Poste / fonction' : 'Role / title'}
            </label>
            <input
              id="real-role"
              type="text"
              value={roleDraft}
              onChange={(e) => {
                setRoleDraft(e.target.value);
                setPrivateFormError('');
              }}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="real-org" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Organisation' : 'Organization'}
            </label>
            <input
              id="real-org"
              type="text"
              value={orgDraft}
              onChange={(e) => setOrgDraft(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="real-email" className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'E-mail professionnel' : 'Work email'}
            </label>
            <input
              id="real-email"
              type="email"
              value={realEmailDraft}
              onChange={(e) => {
                setRealEmailDraft(e.target.value);
                setPrivateFormError('');
              }}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="real-city" className="font-label text-[12px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Ville' : 'City'}
              </label>
              <input
                id="real-city"
                type="text"
                value={cityDraft}
                onChange={(e) => setCityDraft(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="real-country" className="font-label text-[12px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Pays' : 'Country'}
              </label>
              <input
                id="real-country"
                type="text"
                value={countryDraft}
                onChange={(e) => setCountryDraft(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-on-surface font-body text-[14px]"
              />
            </div>
          </div>

          {privateFormError && (
            <p className="rounded-[10px] bg-error-tint text-on-error-tint px-3.5 py-2.5 font-label text-[12px]" role="alert">
              {privateFormError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
          >
            {lang === 'fr' ? 'Enregistrer mon identité privée' : 'Save private identity'}
          </button>
        </form>
      </ModalSheet>

      {/* Modal: Manage Anonymized Experiences */}
      <ModalSheet
        open={experiencesOpen}
        onClose={() => {
          setExperiencesOpen(false);
          setExpError('');
        }}
        title={t('anonymizedExperiences')}
      >
        <div className="flex flex-col gap-5">
          <div className="divide-y divide-border border border-border rounded-[12px]">
            {user.experiences.length === 0 ? (
              <p className="p-4 font-body text-[13px] text-on-surface-variant">
                {lang === 'fr' ? 'Aucune expérience enregistrée.' : 'No experiences saved.'}
              </p>
            ) : (
              user.experiences.map((exp) => (
                <div key={exp.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <span className="font-title text-[14px] font-semibold text-on-surface block">
                      {exp.title}
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant block">
                      {[exp.organizationLabel, exp.durationLabel].filter(Boolean).join(' · ')}
                    </span>
                    <p className="font-body text-[12px] text-on-surface-variant mt-1">
                      {exp.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeUserExperience(exp.id)}
                    aria-label={lang === 'fr' ? 'Supprimer' : 'Remove'}
                    className="text-on-surface-variant hover:text-error p-1 shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              ))
            )}
          </div>

          <form noValidate onSubmit={handleAddExperience} className="flex flex-col gap-3 pt-2 border-t border-border">
            <span className="font-label text-[12px] font-semibold text-on-surface">
              {lang === 'fr' ? 'Ajouter une expérience anonymisée' : 'Add anonymized experience'}
            </span>
            <input
              type="text"
              value={expTitle}
              onChange={(e) => {
                setExpTitle(e.target.value);
                setExpError('');
              }}
              placeholder={lang === 'fr' ? 'Intitulé du rôle (ex. Direction Produit)' : 'Role title (e.g. Product Lead)'}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
            />
            <input
              type="text"
              value={expOrgLabel}
              onChange={(e) => setExpOrgLabel(e.target.value)}
              placeholder={lang === 'fr' ? 'Type d’organisation (ex. FinTech européenne, ~120 pers.)' : 'Organization label (e.g. European FinTech, ~120 staff)'}
              className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="exp-start" className="font-mono text-[11px] text-on-surface-variant">
                  {lang === 'fr' ? 'Début' : 'Start date'}
                </label>
                <input
                  id="exp-start"
                  type="date"
                  value={expStartDate}
                  onChange={(e) => setExpStartDate(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-[10px] bg-surface border border-border text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="exp-end" className="font-mono text-[11px] text-on-surface-variant">
                  {lang === 'fr' ? 'Fin' : 'End date'}
                </label>
                <input
                  id="exp-end"
                  type="date"
                  disabled={expIsCurrent}
                  value={expIsCurrent ? '' : expEndDate}
                  onChange={(e) => setExpEndDate(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-[10px] bg-surface border border-border text-[13px] disabled:opacity-50"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={expIsCurrent}
                onChange={(e) => setExpIsCurrent(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <span className="font-body text-[13px] text-on-surface">
                {lang === 'fr' ? 'Poste actuellement occupé' : 'Current position'}
              </span>
            </label>
            <textarea
              rows={2}
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder={lang === 'fr' ? 'Impact ou missions sans nommer d’entreprise' : 'Impact & scope without naming employers'}
              className="w-full p-3 rounded-[12px] bg-surface border border-border text-[14px]"
            />
            {expError && <p className="font-body text-[12px] text-error">{expError}</p>}
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
            >
              {lang === 'fr' ? "Ajouter l'expérience" : 'Add experience'}
            </button>
          </form>
        </div>
      </ModalSheet>

      {/* Modal: Manage Skills & Verification */}
      <ModalSheet
        open={skillsModalOpen}
        onClose={() => {
          setSkillsModalOpen(false);
          setEditingSkillId(null);
          setSkillFormError('');
        }}
        title={lang === 'fr' ? 'Compétences & vérification' : 'Skills & verification'}
      >
        <div className="flex flex-col gap-5">
          {/* Verification Tiers Legend */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[10px] bg-surface-container-low border border-border p-2.5">
              <span className="font-label text-[11px] font-semibold text-on-surface block">
                1. {formatVerificationLevelLabel('declared', lang)}
              </span>
              <span className="font-body text-[10.5px] text-on-surface-variant">
                {lang === 'fr' ? 'Auto-déclarée' : 'Self-declared'}
              </span>
            </div>
            <div className="rounded-[10px] bg-primary-tint/50 border border-border p-2.5">
              <span className="font-label text-[11px] font-semibold text-on-primary-tint block">
                2. {formatVerificationLevelLabel('justified', lang)}
              </span>
              <span className="font-body text-[10.5px] text-on-surface-variant">
                {lang === 'fr' ? 'Sur justificatif' : 'Proof verified'}
              </span>
            </div>
            <div className="rounded-[10px] bg-success-tint/60 border border-border p-2.5">
              <span className="font-label text-[11px] font-semibold text-on-success-tint block">
                3. {formatVerificationLevelLabel('evaluated', lang)}
              </span>
              <span className="font-body text-[10.5px] text-on-surface-variant">
                {lang === 'fr' ? 'Certifiée par pairs' : 'Peer-evaluated'}
              </span>
            </div>
          </div>

          <div className="divide-y divide-border border border-border rounded-[12px]">
            {user.skills.map((skill) => {
              const hasPendingEvidence = skill.evidences.some((ev) => ev.reviewStatus === 'pending');
              const activeProposal = getActiveSkillProposal(skill);
              return (
                <div key={skill.id} className="p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-title text-[14px] font-semibold text-on-surface block truncate">
                        {skill.name}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {skillTypeLabel(skill.skillType)} · {skill.description}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <VerificationBadge
                        level={skill.verificationLevel}
                        hasPendingEvidence={hasPendingEvidence}
                      />
                      <button
                        type="button"
                        onClick={() => startEditSkill(skill)}
                        aria-label={lang === 'fr' ? 'Modifier la compétence' : 'Edit skill'}
                        className="text-on-surface-variant hover:text-primary p-1"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      {user.skills.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeUserSkill(skill.id)}
                          aria-label={lang === 'fr' ? 'Supprimer' : 'Delete'}
                          className="text-on-surface-variant hover:text-error p-1"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {skill.evidences.length > 0 && (
                    <div className="flex flex-col gap-1.5 bg-surface-container-low rounded-[8px] px-2.5 py-2">
                      {skill.evidences.map((ev) => (
                        <div key={ev.id} className="flex flex-col gap-0.5">
                          <span className="font-mono text-[11px] text-on-surface">
                            {formatEvidenceTypeLabel(ev.evidenceType, lang)} · {ev.description}
                          </span>
                          <span className="font-label text-[11px] text-on-surface-variant">
                            {formatEvidenceStatusLabel(
                              ev.reviewStatus,
                              ev.correctionProposal?.status === 'pending',
                              lang
                            )}
                            {ev.humanNote ? ` — ${ev.humanNote}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeProposal && (
                    <div className="rounded-[10px] bg-warning-tint/60 border border-border p-2.5 flex flex-col gap-2">
                      <p className="font-body text-[12px] text-on-surface">
                        {activeProposal.proposal.reason}
                      </p>
                      <span className="font-label text-[11.5px] font-semibold text-on-surface">
                        {lang === 'fr' ? 'Ajustement proposé :' : 'Suggested change:'}{' '}
                        {activeProposal.proposal.suggestedName}
                        {activeProposal.proposal.suggestedSkillType
                          ? ` (${formatSkillTypeLabel(activeProposal.proposal.suggestedSkillType, lang)})`
                          : ''}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            respondToSkillProposal(
                              skill.id,
                              activeProposal.evidenceId,
                              activeProposal.proposal,
                              'accept'
                            )
                          }
                          className="min-h-[32px] px-2.5 rounded-[8px] bg-primary text-on-primary font-label text-[11px] font-semibold"
                        >
                          {lang === 'fr' ? 'Accepter' : 'Accept'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditSkill(skill)}
                          className="min-h-[32px] px-2.5 rounded-[8px] bg-surface border border-border font-label text-[11px] font-semibold"
                        >
                          {lang === 'fr' ? 'Modifier' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondToSkillProposal(
                              skill.id,
                              activeProposal.evidenceId,
                              activeProposal.proposal,
                              'dismiss'
                            )
                          }
                          className="min-h-[32px] px-2.5 rounded-[8px] text-on-surface-variant font-label text-[11px] font-semibold"
                        >
                          {lang === 'fr' ? 'Conserver mon choix' : 'Keep original'}
                        </button>
                      </div>
                    </div>
                  )}

                  {skill.verificationLevel !== 'evaluated' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSkillsModalOpen(false);
                        openVerificationForSkill(skill.id);
                      }}
                      className="self-start inline-flex items-center gap-1.5 font-label text-[12px] font-semibold text-primary hover:underline"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        verified_user
                      </span>
                      <span>
                        {hasPendingEvidence
                          ? lang === 'fr'
                            ? 'Suivre / compléter le justificatif'
                            : 'Track / complement proof'
                          : skill.verificationLevel === 'justified'
                            ? lang === 'fr'
                              ? 'Demander le niveau Évaluée (justificatif complémentaire)'
                              : 'Submit proof for Evaluated tier'
                            : skill.evidences.some((ev) => ev.reviewStatus === 'rejected')
                              ? lang === 'fr'
                                ? 'Corriger et renvoyer un justificatif confidentiel'
                                : 'Fix and resubmit confidential proof'
                              : lang === 'fr'
                                ? 'Vérifier cette compétence (justificatif confidentiel)'
                                : 'Verify this skill (confidential proof)'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {editingSkillId ? (
            <form noValidate onSubmit={handleSaveSkillEdit} className="bg-surface-container-low rounded-[12px] p-4 flex flex-col gap-3">
              <p className="font-label text-[13px] font-semibold text-on-surface">
                {lang === 'fr' ? 'Modifier la compétence' : 'Edit skill'}
              </p>
              <input
                type="text"
                value={editSkillName}
                onChange={(e) => {
                  setEditSkillName(e.target.value);
                  setSkillFormError('');
                }}
                className="w-full min-h-[42px] px-3 rounded-[10px] bg-surface border border-border text-[13px]"
              />
              <select
                value={editSkillType}
                onChange={(e) => setEditSkillType(e.target.value as 'technical' | 'functional' | 'domain')}
                className="w-full min-h-[42px] px-3 rounded-[10px] bg-surface border border-border text-[13px]"
              >
                <option value="technical">{lang === 'fr' ? 'Compétence technique' : 'Technical skill'}</option>
                <option value="functional">{lang === 'fr' ? 'Compétence fonctionnelle' : 'Functional skill'}</option>
                <option value="domain">{lang === 'fr' ? 'Connaissance de domaine' : 'Domain expertise'}</option>
              </select>
              <input
                type="text"
                value={editSkillDesc}
                onChange={(e) => setEditSkillDesc(e.target.value)}
                placeholder={lang === 'fr' ? 'Description courte' : 'Short description'}
                className="w-full min-h-[42px] px-3 rounded-[10px] bg-surface border border-border text-[13px]"
              />
              {skillFormError && (
                <p className="rounded-[8px] bg-error-tint text-on-error-tint px-3 py-2 font-label text-[12px]" role="alert">
                  {skillFormError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSkillId(null);
                    setSkillFormError('');
                  }}
                  className="min-h-[40px] px-3 rounded-[10px] border border-border text-[12px] font-semibold"
                >
                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[40px] rounded-[10px] bg-primary text-on-primary text-[12px] font-semibold"
                >
                  {lang === 'fr' ? 'Mettre à jour' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-4 pt-2 border-t border-border">
              {/* Quick-pick catalog */}
              <div className="flex flex-col gap-2">
                <span className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Ajouter depuis le catalogue métiers & compétences' : 'Quick-add from skills & roles catalog'}
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {catalogs.skillCategories.map((cat) => {
                    const active = skillCatalogFilter === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSkillCatalogFilter(cat.key)}
                        className={`shrink-0 min-h-[32px] px-2.5 py-1 rounded-full font-label text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-primary-tint text-on-primary-tint border border-primary/30'
                            : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {lang === 'fr' ? cat.fr : cat.en}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {catalogs.skills.filter(
                    (item) => skillCatalogFilter === 'all' || item.category === skillCatalogFilter
                  ).map((item) => {
                    const label = lang === 'fr' ? item.fr : item.en;
                    const alreadyAdded = user.skills.some(
                      (s) => s.name.toLowerCase() === label.toLowerCase() || s.name.toLowerCase() === item.fr.toLowerCase()
                    );
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() =>
                          addUserSkill({
                            skillId: item.id,
                            categoryId: item.categoryId,
                            name: label,
                            skillType: item.skillType,
                            description: lang === 'fr' ? 'Compétence déclarée' : 'Declared skill',
                            verificationLevel: 'declared',
                          })
                        }
                        className={`min-h-[34px] px-3 py-1 rounded-full font-label text-[11px] font-semibold transition-colors ${
                          alreadyAdded
                            ? 'bg-primary-tint text-on-primary-tint opacity-75 cursor-default'
                            : 'bg-surface border border-border text-on-surface hover:bg-surface-container-low'
                        }`}
                      >
                        {alreadyAdded ? `${label} ✓` : `+ ${label}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form noValidate onSubmit={handleAddSkill} className="flex flex-col gap-3 pt-3 border-t border-border">
                <span className="font-label text-[12px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Ou déclarer une compétence personnalisée' : 'Or declare a custom skill'}
                </span>
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => {
                    setNewSkillName(e.target.value);
                    setSkillFormError('');
                  }}
                  placeholder={lang === 'fr' ? 'Ex. Architecture Cloud, Rust, SIRH...' : 'E.g. Cloud Architecture, Rust, HRIS...'}
                  className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
                />
                {customSkillSuggestion &&
                  (lang === 'fr' ? customSkillSuggestion.fr : customSkillSuggestion.en).toLowerCase() !==
                    newSkillName.trim().toLowerCase() && (
                    <div className="rounded-[10px] bg-primary-tint/50 border border-border px-3 py-2 flex items-center justify-between gap-2">
                      <span className="font-body text-[12px] text-on-surface">
                        {lang === 'fr'
                          ? `Correspondance vérifiable : « ${customSkillSuggestion.fr} »`
                          : `Verified match: "${customSkillSuggestion.en}"`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNewSkillName(lang === 'fr' ? customSkillSuggestion.fr : customSkillSuggestion.en);
                          setNewSkillType(customSkillSuggestion.skillType);
                        }}
                        className="shrink-0 font-label text-[11px] font-semibold text-primary hover:underline"
                      >
                        {lang === 'fr' ? 'Utiliser' : 'Use'}
                      </button>
                    </div>
                  )}
                <select
                  value={newSkillType}
                  onChange={(e) => setNewSkillType(e.target.value as 'technical' | 'functional' | 'domain')}
                  className="w-full min-h-[44px] px-3 rounded-[12px] bg-surface border border-border text-[14px]"
                >
                  <option value="technical">{lang === 'fr' ? 'Type : Technique' : 'Type: Technical'}</option>
                  <option value="functional">{lang === 'fr' ? 'Type : Fonctionnelle' : 'Type: Functional'}</option>
                  <option value="domain">{lang === 'fr' ? 'Type : Domaine' : 'Type: Domain'}</option>
                </select>
                <input
                  type="text"
                  value={newSkillDesc}
                  onChange={(e) => setNewSkillDesc(e.target.value)}
                  placeholder={lang === 'fr' ? 'Précision courte (optionnel)' : 'Short note (optional)'}
                  className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-surface border border-border text-[14px]"
                />
                {skillFormError && (
                  <p className="rounded-[8px] bg-error-tint text-on-error-tint px-3 py-2 font-label text-[12px]" role="alert">
                    {skillFormError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-dark"
                >
                  {lang === 'fr' ? 'Ajouter la compétence' : 'Add skill'}
                </button>
              </form>
            </div>
          )}
        </div>
      </ModalSheet>

      {/* Modal: Reveal Requests */}
      <ModalSheet
        open={revealModalOpen}
        onClose={() => setRevealModalOpen(false)}
        title={t('revealRequests')}
      >
        <div className="flex flex-col gap-3">
          {revealRequests.map((req) => {
            const otherId =
              req.requesterProfileId === user.profileId
                ? req.recipientProfileId
                : req.requesterProfileId;
            const member = allMembers.find((m) => m.id === otherId);
            if (!member) return null;
            return (
              <div
                key={req.id}
                className="border border-border rounded-[12px] p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-[14px] font-semibold text-on-surface">
                    {member.pseudonym}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    {req.createdAt}
                  </span>
                </div>
                {req.status === 'accepted' ? (
                  <div className="bg-success-tint rounded-[10px] p-3 text-[13px]">
                    <p className="font-semibold text-on-success-tint">{member.privateProfile.fullName}</p>
                    <p className="text-on-surface-variant">
                      {member.privateProfile.professionalRole} · {member.privateProfile.organization}
                    </p>
                  </div>
                ) : req.status === 'pending' && req.recipientProfileId === user.profileId ? (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => respondToRevealRequest(req.id, true)}
                      className="flex-1 min-h-[40px] rounded-[10px] bg-primary text-on-primary font-label text-[12px] font-semibold"
                    >
                      {lang === 'fr' ? 'Accepter' : 'Accept'}
                    </button>
                    <button
                      type="button"
                      onClick={() => respondToRevealRequest(req.id, false)}
                      className="min-h-[40px] px-4 rounded-[10px] border border-border font-label text-[12px] font-semibold"
                    >
                      {t('decline')}
                    </button>
                  </div>
                ) : (
                  <span className="font-label text-[12px] text-on-surface-variant">
                    {req.status === 'rejected'
                      ? lang === 'fr'
                        ? 'Demande refusée'
                        : 'Rejected'
                      : req.status === 'revoked'
                        ? lang === 'fr'
                          ? 'Reveal révoqué'
                          : 'Revoked'
                        : req.status === 'cancelled'
                          ? lang === 'fr'
                            ? 'Demande annulée'
                            : 'Cancelled'
                          : lang === 'fr'
                            ? 'En attente de réponse'
                            : 'Pending response'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </ModalSheet>

      {/* Modal: Privacy Settings & Blocked Members */}
      <ModalSheet
        open={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
        title={t('privacy')}
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Visibilité du profil dans le Cercle' : 'Circle profile visibility'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: 'public', label: lang === 'fr' ? 'Public (Cercle)' : 'Public (Circle)' },
                  { value: 'private', label: lang === 'fr' ? 'Privé (masqué)' : 'Private (hidden)' },
                ] as { value: ProfileVisibility; label: string }[]
              ).map((opt) => {
                const active = user.visibility === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateUser({ visibility: opt.value })}
                    className={`min-h-[40px] px-3 rounded-[10px] font-label text-[12px] font-semibold border transition-colors ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface border-border text-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Visibilité sur le profil anonyme' : 'Anonymous profile visibility'}
            </span>
            {(
              [
                { key: 'showExperiences', label: lang === 'fr' ? 'Afficher mes expériences anonymisées' : 'Show anonymized experience' },
                { key: 'showInterests', label: lang === 'fr' ? "Afficher mes centres d'intérêt" : 'Show interests' },
                { key: 'showMemberSince', label: lang === 'fr' ? 'Afficher mon ancienneté' : 'Show member since' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between gap-3 p-3 rounded-[12px] border border-border cursor-pointer"
              >
                <span className="font-body text-[14px] text-on-surface">{opt.label}</span>
                <input
                  type="checkbox"
                  checked={user.privacy[opt.key]}
                  onChange={(e) => updatePrivacy({ [opt.key]: e.target.checked })}
                  className="w-5 h-5 accent-primary"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Champs partagés après Reveal mutuel' : 'Fields shared after mutual Reveal'}
            </span>
            {(
              [
                { key: 'fullName', label: lang === 'fr' ? 'Nom réel' : 'Full name' },
                { key: 'role', label: lang === 'fr' ? 'Poste' : 'Role' },
                { key: 'organization', label: lang === 'fr' ? 'Organisation' : 'Organization' },
                { key: 'email', label: lang === 'fr' ? 'Adresse e-mail' : 'Email address' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between gap-3 p-3 rounded-[12px] border border-border cursor-pointer"
              >
                <span className="font-body text-[14px] text-on-surface">{opt.label}</span>
                <input
                  type="checkbox"
                  checked={user.privacy.revealFields[opt.key]}
                  onChange={(e) =>
                    updatePrivacy({
                      revealFields: {
                        ...user.privacy.revealFields,
                        [opt.key]: e.target.checked,
                      },
                    })
                  }
                  className="w-5 h-5 accent-primary"
                />
              </label>
            ))}
          </div>

          {/* Blocked Members */}
          <div className="flex flex-col gap-2 pt-3 border-t border-border">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Membres bloqués' : 'Blocked members'}
            </span>
            {blockedMemberIds.length === 0 ? (
              <p className="font-body text-[13px] text-on-surface-variant">
                {lang === 'fr' ? 'Aucun membre bloqué.' : 'No blocked members.'}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {blockedMemberIds.map((id) => {
                  const member = allMembers.find((m) => m.id === id);
                  if (!member) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-2 p-3 rounded-[12px] border border-border"
                    >
                      <span className="font-title text-[13px] font-semibold text-on-surface">
                        {member.pseudonym}
                      </span>
                      <button
                        type="button"
                        onClick={() => unblockMember(id)}
                        className="px-3 py-1.5 rounded-[10px] border border-border font-label text-[12px] font-semibold text-primary hover:bg-surface-container-low"
                      >
                        {lang === 'fr' ? 'Débloquer' : 'Unblock'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </ModalSheet>

      {/* Modal: Settings */}
      <ModalSheet
        open={settingsModalOpen}
        onClose={() => {
          setSettingsModalOpen(false);
          setPasswordOpen(false);
          setConfirmDeleteOpen(false);
        }}
        title={t('settings')}
      >
        <div className="flex flex-col gap-5">
          {/* Language */}
          <div className="flex items-center justify-between gap-3">
            <span className="font-label text-[14px] font-semibold text-on-surface">
              {t('languageLabel')}
            </span>
            <div className="inline-flex bg-surface-container-low border border-border rounded-full p-1">
              <button
                type="button"
                onClick={() => setLang('fr')}
                className={`px-3 py-1 rounded-full font-label text-[12px] font-semibold ${
                  lang === 'fr' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded-full font-label text-[12px] font-semibold ${
                  lang === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {/* Appearance: Light (default) / Dark */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-border">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-[14px] font-semibold text-on-surface">
                {t('appearanceLabel')}
              </span>
              <span className="font-body text-[12px] text-on-surface-variant">
                {lang === 'fr'
                  ? 'Mode clair par défaut, ou sombre selon votre confort'
                  : 'Light mode by default, or dark for low-light comfort'}
              </span>
            </div>
            <div
              role="group"
              aria-label={t('appearanceLabel')}
              className="inline-flex bg-surface-container-low border border-border rounded-full p-1 shrink-0"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`px-3 py-1 rounded-full font-label text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                  theme === 'light' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  light_mode
                </span>
                <span>{t('themeLight')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`px-3 py-1 rounded-full font-label text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                  theme === 'dark' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  dark_mode
                </span>
                <span>{t('themeDark')}</span>
              </button>
            </div>
          </div>

          {/* Device Push & Install Capabilities */}
          <div className="flex flex-col gap-3 pt-3 border-t border-border">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Appareil & Alertes push' : 'Device & Push Alerts'}
            </span>
            <DeviceCapabilitiesCard />
          </div>

          {/* Notification prefs (public.notification_preferences) */}
          <div className="flex flex-col gap-2 pt-3 border-t border-border">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {t('notifications')}
            </span>
            {(
              [
                { key: 'dailyQuestion', label: lang === 'fr' ? 'Question du jour' : 'Daily question' },
                { key: 'replies', label: lang === 'fr' ? 'Réponses et commentaires' : 'Replies & comments' },
                { key: 'messages', label: lang === 'fr' ? 'Nouveaux messages privés' : 'New private messages' },
                { key: 'reveal', label: lang === 'fr' ? 'Demandes de Reveal' : 'Reveal requests' },
                { key: 'verification', label: lang === 'fr' ? 'Vérifications de compétences' : 'Skill verifications' },
              ] as const
            ).map((n) => (
              <label
                key={n.key}
                className="flex items-center justify-between gap-3 py-2 cursor-pointer"
              >
                <span className="font-body text-[14px] text-on-surface">{n.label}</span>
                <input
                  type="checkbox"
                  checked={user.notificationPreferences[n.key]}
                  onChange={(e) =>
                    updateNotificationPreferences({
                      [n.key]: e.target.checked,
                    })
                  }
                  className="w-5 h-5 accent-primary"
                />
              </label>
            ))}
          </div>

          {/* Session Persistence ("Se souvenir de moi") */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-border">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant">
              {lang === 'fr' ? 'Session & sécurité de l’appareil' : 'Session & device security'}
            </span>
            <label className="flex items-start justify-between gap-3 p-3.5 rounded-[14px] border border-border bg-surface-container-low/75 cursor-pointer">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-title text-[13px] font-semibold text-on-surface">
                  {lang === 'fr' ? 'Se souvenir de moi sur cet appareil' : 'Remember me on this device'}
                </span>
                <span className="font-body text-[12px] leading-[18px] text-on-surface-variant">
                  {rememberMe
                    ? lang === 'fr'
                      ? 'Session mémorisée : connexion automatique au démarrage avec jetons chiffrés.'
                      : 'Remembered session: stay signed in across app restarts.'
                    : lang === 'fr'
                      ? 'Session temporaire : déconnexion automatique à la fermeture de l’onglet.'
                      : 'Temporary session: signed out automatically when closing the tab.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => {
                  const next = e.target.checked;
                  setRememberMe(next);
                  showToast(
                    next
                      ? lang === 'fr'
                        ? 'Session mémorisée activée sur cet appareil'
                        : 'Remember me enabled on this device'
                      : lang === 'fr'
                        ? 'Mode session temporaire activé'
                        : 'Temporary tab-only session enabled'
                  );
                }}
                className="mt-1 w-5 h-5 accent-primary shrink-0"
              />
            </label>
          </div>

          {/* Password Change */}
          <div className="pt-3 border-t border-border flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setPasswordOpen((v) => !v)}
              className="w-full min-h-[44px] px-4 rounded-[12px] border border-border flex items-center justify-between font-label text-[13px] font-semibold text-on-surface hover:bg-surface-container-low"
            >
              <span>{lang === 'fr' ? 'Modifier le mot de passe' : 'Change password'}</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {passwordOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {passwordOpen && (
              <form noValidate onSubmit={handlePasswordSubmit} className="bg-surface-container-low rounded-[12px] p-4 flex flex-col gap-3">
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder={lang === 'fr' ? 'Mot de passe actuel' : 'Current password'}
                  className="w-full min-h-[42px] px-3 rounded-[10px] bg-surface border border-border text-[13px]"
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder={lang === 'fr' ? 'Nouveau mot de passe (min. 8 car., lettre + chiffre)' : 'New password (min. 8 chars, letter + number)'}
                  className="w-full min-h-[42px] px-3 rounded-[10px] bg-surface border border-border text-[13px]"
                />
                {newPassword.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <div className="grid grid-cols-3 gap-1">
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={`h-1 rounded-full ${
                            newPwdStrength.score >= step
                              ? newPwdStrength.score === 3
                                ? 'bg-success'
                                : newPwdStrength.score === 2
                                  ? 'bg-warning'
                                  : 'bg-error'
                              : 'bg-surface-container'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-label text-[11px] text-on-surface-variant">
                      {newPwdStrength.label}
                    </span>
                  </div>
                )}
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder={lang === 'fr' ? 'Confirmer le nouveau mot de passe' : 'Confirm new password'}
                  className="w-full min-h-[42px] px-3 rounded-[10px] bg-surface border border-border text-[13px]"
                />
                {passwordError && (
                  <p className="rounded-[8px] bg-error-tint text-on-error-tint px-3 py-2 font-label text-[12px]" role="alert">
                    {passwordError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={passwordSubmitting}
                  className="w-full min-h-[40px] rounded-[10px] bg-primary text-on-primary font-label text-[13px] font-semibold disabled:opacity-60"
                >
                  {passwordSubmitting
                    ? lang === 'fr'
                      ? 'Vérification en cours...'
                      : 'Updating password...'
                    : lang === 'fr'
                      ? 'Valider le nouveau mot de passe'
                      : 'Update password'}
                </button>
              </form>
            )}
          </div>

          {/* Account Actions */}
          <div className="pt-3 border-t border-border flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setSettingsModalOpen(false);
                signOut();
              }}
              className="w-full min-h-[44px] rounded-[12px] border border-border font-label text-[14px] font-semibold text-on-surface hover:bg-surface-container-low"
            >
              {t('signOut')}
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsModalOpen(false);
                void refreshAppData();
              }}
              className="w-full min-h-[44px] rounded-[12px] bg-surface-container-low border border-border font-label text-[13px] font-semibold text-on-surface-variant hover:text-on-surface"
            >
              {lang === 'fr' ? 'Synchroniser les données Supabase' : 'Sync data from Supabase'}
            </button>

            {!confirmDeleteOpen ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="w-full min-h-[44px] rounded-[12px] bg-error-tint text-on-error-tint font-label text-[13px] font-semibold"
              >
                {lang === 'fr' ? 'Supprimer mon compte' : 'Delete my account'}
              </button>
            ) : (
              <div className="bg-error-tint border border-error/30 rounded-[12px] p-3.5 flex flex-col gap-2.5">
                <p className="font-body text-[12px] leading-[18px] text-on-error-tint">
                  {lang === 'fr'
                    ? 'Action irréversible : votre pseudonyme, vos compétences vérifiées et vos échanges seront définitivement supprimés.'
                    : 'Irreversible action: your pseudonym, verified skills, and messages will be permanently deleted.'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="flex-1 min-h-[38px] rounded-[10px] bg-surface border border-border font-label text-[12px] font-semibold text-on-surface"
                  >
                    {lang === 'fr' ? 'Annuler' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteOpen(false);
                      setSettingsModalOpen(false);
                      deleteAccount();
                    }}
                    className="flex-1 min-h-[38px] rounded-[10px] bg-error text-on-error font-label text-[12px] font-semibold"
                  >
                    {lang === 'fr' ? 'Confirmer la suppression' : 'Confirm deletion'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </ModalSheet>

      <SkillVerificationModal
        open={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        initialSkillId={verifyModalSkillId}
      />
    </AppShell>
  );
};
