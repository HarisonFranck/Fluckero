import { SkillCatalogItem } from '../data/catalog';
import {
  EvidenceReviewStatus,
  EvidenceType,
  Language,
  ProfileSkill,
  SkillCorrectionProposal,
  SkillType,
  VerificationLevel,
} from '../types';

const PROPOSAL_PREFIX = 'FLUCKERO_REVIEW_V1::';

interface SerializedReviewPayload {
  note?: string;
  proposal?: SkillCorrectionProposal;
}

export function serializeEvidenceReviewComment(
  humanNote?: string,
  proposal?: SkillCorrectionProposal
): string | null {
  const cleanNote = humanNote?.trim() || '';
  if (!proposal && !cleanNote) return null;
  if (!proposal) return cleanNote;
  const payload: SerializedReviewPayload = {
    note: cleanNote || undefined,
    proposal,
  };
  return `${PROPOSAL_PREFIX}${JSON.stringify(payload)}`;
}

export function parseEvidenceReviewComment(raw?: string | null): {
  humanNote?: string;
  proposal?: SkillCorrectionProposal;
} {
  if (!raw || typeof raw !== 'string') return {};
  if (!raw.startsWith(PROPOSAL_PREFIX)) {
    return { humanNote: raw };
  }
  const jsonPart = raw.slice(PROPOSAL_PREFIX.length);
  try {
    const parsed = JSON.parse(jsonPart) as SerializedReviewPayload;
    return {
      humanNote: typeof parsed.note === 'string' ? parsed.note : undefined,
      proposal:
        parsed.proposal &&
        typeof parsed.proposal === 'object' &&
        typeof parsed.proposal.suggestedName === 'string'
          ? parsed.proposal
          : undefined,
    };
  } catch {
    return { humanNote: raw };
  }
}

export function formatEvidenceTypeLabel(type: EvidenceType, lang: Language): string {
  switch (type) {
    case 'portfolio':
      return lang === 'fr' ? 'Portfolio anonymisé' : 'Anonymized portfolio';
    case 'diploma':
      return lang === 'fr' ? 'Diplôme' : 'Diploma';
    case 'certificate':
      return lang === 'fr' ? 'Certification' : 'Certificate';
    case 'experience':
      return lang === 'fr' ? 'Réalisations vérifiables' : 'Verifiable experience';
    default:
      return lang === 'fr' ? 'Autre justificatif' : 'Other proof';
  }
}

export function formatEvidenceStatusLabel(
  status: EvidenceReviewStatus,
  hasPendingProposal: boolean,
  lang: Language
): string {
  if (hasPendingProposal) {
    return lang === 'fr' ? 'Ajustement proposé' : 'Adjustment proposed';
  }
  switch (status) {
    case 'approved':
      return lang === 'fr' ? 'Justificatif validé' : 'Proof approved';
    case 'rejected':
      return lang === 'fr' ? 'Complément demandé' : 'Needs revision';
    default:
      return lang === 'fr' ? 'En cours d’examen' : 'Under review';
  }
}

export function formatVerificationLevelLabel(level: VerificationLevel, lang: Language): string {
  switch (level) {
    case 'evaluated':
      return lang === 'fr' ? 'Évaluée' : 'Evaluated';
    case 'justified':
      return lang === 'fr' ? 'Justifiée' : 'Verified';
    default:
      return lang === 'fr' ? 'Déclarée' : 'Declared';
  }
}

export function formatSkillTypeLabel(type: SkillType, lang: Language): string {
  switch (type) {
    case 'technical':
      return lang === 'fr' ? 'Technique' : 'Technical';
    case 'domain':
      return lang === 'fr' ? 'Domaine' : 'Domain';
    default:
      return lang === 'fr' ? 'Fonctionnelle' : 'Functional';
  }
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const SKILL_SYNONYM_GROUPS: Array<{ catalogId: number; aliases: string[] }> = [
  { catalogId: 1, aliases: ['fullstack', 'full stack', 'dev fullstack', 'developpeur fullstack', 'web dev'] },
  { catalogId: 2, aliases: ['frontend', 'front end', 'react', 'vue', 'angular', 'mobile dev', 'ios', 'android', 'flutter'] },
  { catalogId: 3, aliases: ['backend', 'back end', 'api', 'node', 'python backend', 'java spring'] },
  { catalogId: 4, aliases: ['ai engineer', 'genai', 'llm', 'ia generative', 'ingenieur ia'] },
  { catalogId: 5, aliases: ['ml', 'machine learning', 'deep learning'] },
  { catalogId: 6, aliases: ['mlops', 'llmops'] },
  { catalogId: 7, aliases: ['data engineer', 'ingenieur data', 'etl', 'spark', 'dbt'] },
  { catalogId: 8, aliases: ['data science', 'data analyst', 'analytics', 'bi'] },
  { catalogId: 10, aliases: ['devops', 'sre', 'kubernetes', 'docker', 'cloud', 'aws', 'gcp', 'azure'] },
  { catalogId: 11, aliases: ['cyber', 'cybersecurity', 'cybersecurite', 'secops', 'pentest', 'iso 27001'] },
  { catalogId: 13, aliases: ['ux', 'ui', 'ux ui', 'product design', 'design system', 'figma'] },
  { catalogId: 14, aliases: ['product owner', 'po', 'pm', 'product manager', 'chef de produit'] },
  { catalogId: 16, aliases: ['nocode', 'no code', 'low code', 'automatisation', 'zapier', 'make', 'n8n'] },
  { catalogId: 17, aliases: ['pmo', 'scrum master', 'agile', 'gestion de projet', 'project management'] },
  { catalogId: 19, aliases: ['rh', 'hr', 'ressources humaines', 'human resources'] },
  { catalogId: 20, aliases: ['drh', 'chro'] },
  { catalogId: 21, aliases: ['recrutement', 'talent acquisition', 'recruiter'] },
  { catalogId: 24, aliases: ['finance', 'cfo', 'daf', 'controle de gestion'] },
  { catalogId: 25, aliases: ['sales', 'growth', 'b2b sales', 'business developer', 'bizdev'] },
  { catalogId: 26, aliases: ['juridique', 'legal', 'rgpd', 'gdpr', 'compliance', 'conformite'] },
];

/**
 * Finds a canonical catalog skill match if the user's declared name or type
 * closely aligns with a verified Fluckero catalog entry.
 */
export function findCatalogSkillMatch(
  inputName: string,
  catalogSkills: SkillCatalogItem[]
): SkillCatalogItem | null {
  const norm = normalizeToken(inputName);
  if (!norm || norm.length < 2) return null;

  // 1. Exact normalized match
  const exact = catalogSkills.find(
    (s) => normalizeToken(s.fr) === norm || normalizeToken(s.en) === norm
  );
  if (exact) return exact;

  // 2. Synonym / alias lookup
  for (const group of SKILL_SYNONYM_GROUPS) {
    if (group.aliases.some((alias) => norm === alias || norm.includes(alias))) {
      const matched = catalogSkills.find((s) => s.id === group.catalogId);
      if (matched) return matched;
    }
  }

  // 3. Token overlap with catalog items (requiring strong similarity)
  const inputTokens = norm.split(' ').filter((w) => w.length >= 3);
  if (inputTokens.length === 0) return null;

  let bestItem: SkillCatalogItem | null = null;
  let bestScore = 0;

  for (const item of catalogSkills) {
    const targetTokens = Array.from(
      new Set([
        ...normalizeToken(item.fr).split(' '),
        ...normalizeToken(item.en).split(' '),
      ])
    ).filter((w) => w.length >= 3);

    const overlap = inputTokens.filter((w) => targetTokens.includes(w)).length;
    if (overlap > 0) {
      const score = overlap / Math.max(inputTokens.length, 1);
      if (score >= 0.6 && score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }
  }

  return bestItem;
}

export function buildCoherenceKey(skill: ProfileSkill, suggestedName: string, suggestedType: SkillType): string {
  return `${normalizeToken(skill.name)}::${skill.skillType}->${normalizeToken(suggestedName)}::${suggestedType}`;
}

/**
 * Checks whether a declared skill could benefit from an optional correction proposal
 * (never applied automatically — always presented for the user's final decision).
 */
export function analyzeSkillCoherence(
  skill: ProfileSkill,
  catalogSkills: SkillCatalogItem[],
  lang: Language
): SkillCorrectionProposal | null {
  // If a moderator already attached an active pending proposal on an evidence, prioritize that
  const hasModeratorProposal = skill.evidences.some(
    (ev) => ev.correctionProposal && ev.correctionProposal.status === 'pending'
  );
  if (hasModeratorProposal) return null;

  const match = findCatalogSkillMatch(skill.name, catalogSkills);
  if (!match) return null;

  const canonicalName = lang === 'fr' ? match.fr : match.en;
  const sameName =
    normalizeToken(skill.name) === normalizeToken(match.fr) ||
    normalizeToken(skill.name) === normalizeToken(match.en);
  const sameType = skill.skillType === match.skillType;

  if (sameName && sameType && skill.skillId === match.id) {
    return null;
  }

  const key = buildCoherenceKey(skill, canonicalName, match.skillType);
  if (skill.dismissedCoherenceKey === key) {
    return null;
  }

  const reason = !sameName
    ? lang === 'fr'
      ? `Votre intitulé « ${skill.name} » correspond étroitement à la compétence référencée « ${canonicalName} ». L’aligner facilite la vérification par nos pairs.`
      : `Your label "${skill.name}" closely matches the catalog skill "${canonicalName}". Aligning it helps streamline verification.`
    : lang === 'fr'
      ? `Dans le référentiel Fluckero, « ${canonicalName} » est classée en compétence ${formatSkillTypeLabel(match.skillType, 'fr').toLowerCase()}. Souhaitez-vous ajuster la catégorie ?`
      : `In the Fluckero catalog, "${canonicalName}" is categorized as ${formatSkillTypeLabel(match.skillType, 'en').toLowerCase()}. Would you like to update the type?`;

  return {
    source: 'coherence',
    suggestedName: canonicalName,
    suggestedSkillId: match.id,
    suggestedCategoryId: match.categoryId,
    suggestedSkillType: match.skillType,
    reason,
    proposedAt: new Date().toISOString(),
    status: 'pending',
  };
}

export interface EvidenceGuideInfo {
  type: EvidenceType;
  icon: string;
  label: string;
  shortDesc: string;
  clue: string;
  examples: string[];
  avoid: string;
  requiresLinkOrId: boolean;
}

const SHORTENED_URL_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'rb.gy',
  'shorturl.at',
  'cutt.ly',
  'ow.ly',
  'is.gd',
]);

const UNSAFE_PROOF_SCHEME_RE = /(javascript:|data:|vbscript:|file:)/i;

export function getEvidenceGuide(type: EvidenceType, lang: Language): EvidenceGuideInfo {
  switch (type) {
    case 'certificate':
      return {
        type: 'certificate',
        icon: 'workspace_premium',
        label: lang === 'fr' ? 'Certification / Badge' : 'Certification / Badge',
        shortDesc: lang === 'fr' ? 'Badge vérifiable en ligne ou n° officiel' : 'Online verifiable badge or official ID',
        clue:
          lang === 'fr'
            ? 'Indiquez le lien public de vérification (Credly, AWS, Google, Microsoft, Coursera) ou le numéro d’attestation accompagné de l’organisme et de l’année.'
            : 'Provide the public verification URL (Credly, AWS, Google, Microsoft, Coursera) or certificate ID along with the issuing body and year.',
        examples:
          lang === 'fr'
            ? [
                'https://www.credly.com/badges/xxxxxxxx-xxxx',
                'Certificat AWS Solutions Architect · ID AWS-SAA-8421 · Obtenu en 2024',
              ]
            : [
                'https://www.credly.com/badges/xxxxxxxx-xxxx',
                'AWS Solutions Architect · ID AWS-SAA-8421 · Earned in 2024',
              ],
        avoid:
          lang === 'fr'
            ? 'Un intitulé seul (« Certifié AWS ») sans lien ni référence vérifiable.'
            : 'A plain claim ("AWS Certified") with no verification link or reference ID.',
        requiresLinkOrId: true,
      };
    case 'diploma':
      return {
        type: 'diploma',
        icon: 'school',
        label: lang === 'fr' ? 'Diplôme / Titre RNCP' : 'Degree / Official Diploma',
        shortDesc: lang === 'fr' ? 'Attestation numérique, RNCP ou établissement' : 'Digital attestation, registry code, or school',
        clue:
          lang === 'fr'
            ? 'Précisez l’intitulé exact du diplôme, l’établissement, l’année d’obtention et, si disponible, le lien d’attestation numérique (Diplôme.gouv, VerifDiplom, RNCP).'
            : 'Specify exact degree title, institution, graduation year, and if available a digital verification URL (official registrar or credential portal).',
        examples:
          lang === 'fr'
            ? [
                'https://diplome.gouv.fr/verif/attestation/... (Master Data, 2022)',
                'Titre RNCP34126 Expert IA · École d’ingénieurs · Promotion 2023',
              ]
            : [
                'https://credentials.university.edu/verify/... (MSc Data Science, 2022)',
                'MSc Computer Engineering · Official degree attestation #2023-418',
              ],
        avoid:
          lang === 'fr'
            ? 'Un document non lisible ou sans nom d’établissement ni année.'
            : 'An unreadable file or missing institution name and year.',
        requiresLinkOrId: false,
      };
    case 'portfolio':
      return {
        type: 'portfolio',
        icon: 'folder_special',
        label: lang === 'fr' ? 'Portfolio / Dépôt / Étude' : 'Portfolio / Repo / Case Study',
        shortDesc: lang === 'fr' ? 'GitHub, Figma, article ou étude de cas' : 'GitHub, Figma, technical article, or case study',
        clue:
          lang === 'fr'
            ? 'Fournissez un lien HTTPS direct vers un dépôt GitHub/GitLab, un prototype Figma, un site en production ou une étude de cas anonymisée précisant votre contribution.'
            : 'Provide a direct HTTPS link to a GitHub/GitLab repo, Figma prototype, live product, or anonymized case study explaining your exact contribution.',
        examples:
          lang === 'fr'
            ? [
                'https://github.com/equipe/plateforme-analytics — architecture API & CI/CD',
                'https://www.figma.com/file/... — refonte du parcours client B2B',
              ]
            : [
                'https://github.com/team/analytics-platform — API architecture & CI/CD',
                'https://www.figma.com/file/... — B2B onboarding redesign',
              ],
        avoid:
          lang === 'fr'
            ? 'Un lien privé bloqué par mot de passe ou la page d’accueil générique d’une entreprise.'
            : 'A private link behind login or a generic company homepage.',
        requiresLinkOrId: true,
      };
    case 'experience':
      return {
        type: 'experience',
        icon: 'work_history',
        label: lang === 'fr' ? 'Réalisation / Mission vérifiable' : 'Verifiable Experience',
        shortDesc: lang === 'fr' ? 'Contexte concret, rôle exact et impact' : 'Concrete context, exact role, and impact',
        clue:
          lang === 'fr'
            ? 'Décrivez une mission réelle (même anonymisée) : secteur, durée, responsabilités concrètes, outils maîtrisés et résultats mesurables.'
            : 'Describe a real project (anonymized if preferred): sector, duration, exact responsibilities, tools used, and measurable outcomes.',
        examples:
          lang === 'fr'
            ? [
                'Pilotage d’une migration cloud (18 mois, équipe de 6) : -35 % de coûts et 99,95 % de disponibilité.',
                'Mise en place d’un SIRH multi-sites pour 450 collaborateurs (2023-2024).',
              ]
            : [
                'Led a 18-month cloud migration for a 6-person squad: -35% infra cost and 99.95% uptime.',
                'Deployed a multi-site HRIS for 450 employees across 3 regions (2023-2024).',
              ],
        avoid:
          lang === 'fr'
            ? 'Une phrase vague du type « 5 ans d’expérience » sans réalisation concrète.'
            : 'A vague statement like "5 years of experience" without concrete deliverables.',
        requiresLinkOrId: false,
      };
    default:
      return {
        type: 'other',
        icon: 'verified',
        label: lang === 'fr' ? 'Autre justificatif fiable' : 'Other Reliable Proof',
        shortDesc: lang === 'fr' ? 'Publication, conférence, brevet ou recommandation' : 'Publication, talk, patent, or endorsement',
        clue:
          lang === 'fr'
            ? 'Partagez un lien HTTPS public ou une référence vérifiable (support de conférence, article publié, brevet, attestation d’organisme).'
            : 'Share a public HTTPS link or verifiable reference (conference talk, published article, patent ID, or official letter).',
        examples:
          lang === 'fr'
            ? [
                'https://cfp.devoxx.fr/... — intervention Architecture Résiliente (2024)',
                'Publication IEEE / Brevet FR-2023-1042 sur le traitement distribué',
              ]
            : [
                'https://conference.example.org/talks/... — Resilient Systems talk (2024)',
                'Published technical paper / Patent #2023-1042 on distributed systems',
              ],
        avoid:
          lang === 'fr'
            ? 'Des informations non vérifiables ou contenant des données personnelles sensibles.'
            : 'Unverifiable notes or sensitive personal data you do not want reviewed.',
        requiresLinkOrId: false,
      };
  }
}

export function extractSafeHttpsUrls(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/https:\/\/[^\s<>"{}|\\^`[\]]+/gi) ?? [];
  const unique = new Set<string>();
  for (const raw of matches) {
    const trimmed = raw.replace(/[),.;!?]+$/, '');
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' && parsed.hostname.includes('.')) {
        unique.add(parsed.toString());
      }
    } catch {
      // Ignore malformed URLs
    }
  }
  return Array.from(unique);
}

export function inspectProofLinkInput(
  rawUrlOrRef: string,
  lang: Language
): {
  kind: 'empty' | 'https' | 'http' | 'shortener' | 'unsafe' | 'reference' | 'too_short';
  valid: boolean;
  message: string;
} {
  const value = rawUrlOrRef.trim();
  if (!value) {
    return { kind: 'empty', valid: true, message: '' };
  }
  if (UNSAFE_PROOF_SCHEME_RE.test(value)) {
    return {
      kind: 'unsafe',
      valid: false,
      message:
        lang === 'fr'
          ? 'Format de lien bloqué pour votre sécurité. Utilisez uniquement un lien https:// ou un numéro officiel.'
          : 'Link format blocked for security. Use only an https:// link or an official reference ID.',
    };
  }
  if (/^http:\/\//i.test(value)) {
    return {
      kind: 'http',
      valid: false,
      message:
        lang === 'fr'
          ? 'Les liens http:// non chiffrés ne sont pas acceptés. Utilisez https://.'
          : 'Unencrypted http:// links are not accepted. Please use https://.',
    };
  }
  if (/^https:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      const host = parsed.hostname.toLowerCase();
      if (!host.includes('.')) {
        return {
          kind: 'too_short',
          valid: false,
          message:
            lang === 'fr'
              ? 'Ce lien HTTPS semble incomplet. Vérifiez le nom de domaine.'
              : 'This HTTPS link appears incomplete. Please check the domain name.',
        };
      }
      if (SHORTENED_URL_HOSTS.has(host)) {
        return {
          kind: 'shortener',
          valid: false,
          message:
            lang === 'fr'
              ? 'Les raccourcisseurs d’URL (bit.ly, etc.) ne sont pas fiables pour la vérification. Collez le lien officiel complet.'
              : 'URL shorteners are unreliable for verification. Please paste the full official link.',
        };
      }
      return {
        kind: 'https',
        valid: true,
        message:
          lang === 'fr'
            ? `Lien HTTPS vérifiable détecté (${host})`
            : `Verifiable HTTPS link detected (${host})`,
      };
    } catch {
      return {
        kind: 'too_short',
        valid: false,
        message:
          lang === 'fr'
            ? 'Le format de cette URL HTTPS est invalide.'
            : 'This HTTPS URL format is invalid.',
      };
    }
  }
  if (value.length < 4) {
    return {
      kind: 'too_short',
      valid: false,
      message:
        lang === 'fr'
          ? 'La référence est trop courte (4 caractères minimum).'
          : 'Reference ID is too short (at least 4 characters).',
    };
  }
  return {
    kind: 'reference',
    valid: true,
    message:
      lang === 'fr'
        ? 'Référence officielle / identifiant enregistré'
        : 'Official reference / identifier recorded',
  };
}

export async function computeFileSha256(file: File): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof file.arrayBuffer === 'function') {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `size-${file.size}`;
}

export function evaluateProofReadiness(params: {
  evidenceType: EvidenceType;
  referenceOrUrl: string;
  details: string;
  fileMeta: { name: string; size: number; sha256: string } | null;
  confirmedAccurate: boolean;
  lang: Language;
}): {
  hasType: boolean;
  hasVerifiableSource: boolean;
  isSecurityCompliant: boolean;
  isConfirmed: boolean;
  ready: boolean;
  blockingError?: string;
  formattedDescription: string;
} {
  const { evidenceType, referenceOrUrl, details, fileMeta, confirmedAccurate, lang } = params;
  const linkCheck = inspectProofLinkInput(referenceOrUrl, lang);
  const cleanDetails = details.trim();
  const cleanRef = referenceOrUrl.trim();
  const unsafeInDetails = UNSAFE_PROOF_SCHEME_RE.test(cleanDetails) || /\bhttp:\/\//i.test(cleanDetails);

  const isSecurityCompliant = linkCheck.valid && !unsafeInDetails;
  const hasRichDetails = cleanDetails.length >= 20;
  const hasRefOrFile =
    (cleanRef.length >= 4 && linkCheck.valid) || Boolean(fileMeta && fileMeta.sha256);
  const hasVerifiableSource =
    evidenceType === 'experience'
      ? hasRichDetails || (cleanRef.length >= 4 && linkCheck.valid && cleanDetails.length >= 10)
      : hasRefOrFile || hasRichDetails;

  let blockingError: string | undefined;
  if (!linkCheck.valid) {
    blockingError = linkCheck.message;
  } else if (unsafeInDetails) {
    blockingError =
      lang === 'fr'
        ? 'La description contient un lien non sécurisé (http:// ou schéma bloqué). Utilisez uniquement https://.'
        : 'The description contains an insecure link (http:// or blocked scheme). Use https:// only.';
  } else if (cleanDetails.length > 500) {
    blockingError =
      lang === 'fr'
        ? 'Les précisions sont trop longues (500 caractères maximum).'
        : 'Details are too long (500 characters max).';
  } else if (!hasVerifiableSource) {
    blockingError =
      evidenceType === 'experience'
        ? lang === 'fr'
          ? 'Décrivez votre réalisation de manière précise (au moins 20 caractères) ou ajoutez une référence vérifiable.'
          : 'Describe your achievement clearly (at least 20 characters) or add a verifiable reference.'
        : lang === 'fr'
          ? 'Ajoutez un lien HTTPS vérifiable, un identifiant officiel (n° de certification/RNCP), une pièce jointe ou au moins 20 caractères de contexte.'
          : 'Add a verifiable HTTPS link, an official certificate/registry ID, an attachment, or at least 20 characters of context.';
  } else if (!confirmedAccurate) {
    blockingError =
      lang === 'fr'
        ? 'Veuillez confirmer que ce justificatif correspond bien à cette compétence.'
        : 'Please confirm that this proof accurately supports this skill.';
  }

  const parts: string[] = [];
  if (cleanRef) parts.push(cleanRef);
  if (cleanDetails) parts.push(cleanDetails);
  if (fileMeta) {
    parts.push(
      lang === 'fr'
        ? `Pièce jointe : ${fileMeta.name} (SHA-256 ${fileMeta.sha256.slice(0, 12)})`
        : `Attachment: ${fileMeta.name} (SHA-256 ${fileMeta.sha256.slice(0, 12)})`
    );
  }

  return {
    hasType: Boolean(evidenceType),
    hasVerifiableSource,
    isSecurityCompliant,
    isConfirmed: confirmedAccurate,
    ready: Boolean(isSecurityCompliant && hasVerifiableSource && confirmedAccurate && !blockingError),
    blockingError,
    formattedDescription: parts.join(' · ').slice(0, 500),
  };
}

export function formatProposalStatusLabel(
  status: SkillCorrectionProposal['status'],
  lang: Language
): string {
  switch (status) {
    case 'accepted':
      return lang === 'fr' ? 'Acceptée par le membre' : 'Accepted by member';
    case 'dismissed':
      return lang === 'fr' ? 'Choix initial conservé' : 'Original kept by member';
    default:
      return lang === 'fr' ? 'En attente de décision du membre' : 'Awaiting member decision';
  }
}

export function formatEvidenceDate(raw: string | undefined, lang: Language): string {
  if (!raw) return '';
  if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw;
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;
  return dt.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
