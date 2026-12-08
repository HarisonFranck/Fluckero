import {
  AnonymousProfile,
  Contribution,
  Conversation,
  DiscussionRequest,
  Language,
  ProfileSkill,
  VerificationLevel,
} from '../types';

export type CircleCategory = AnonymousProfile['category'];

export interface CircleMeta {
  id: CircleCategory;
  shortCode: string;
  labelFr: string;
  labelEn: string;
}

export const CIRCLE_DEFINITIONS: CircleMeta[] = [
  { id: 'produit', shortCode: 'PRD', labelFr: 'Produit', labelEn: 'Product' },
  { id: 'ia', shortCode: 'IA', labelFr: 'IA & Data', labelEn: 'AI & Data' },
  { id: 'architecture', shortCode: 'ARC', labelFr: 'Architecture', labelEn: 'Architecture' },
  { id: 'strategie', shortCode: 'STR', labelFr: 'Stratégie', labelEn: 'Strategy' },
];

export interface CircleNodeData {
  id: CircleCategory;
  shortCode: string;
  labelFr: string;
  labelEn: string;
  memberCount: number;
  filteredMemberCount: number;
  verifiedSkillCount: number;
  contributionCount: number;
  internalInteractions: number;
  crossCircleInteractions: number;
  totalInteractions: number;
  topDomains: string[];
}

export interface CircleLinkData {
  id: string;
  source: CircleCategory;
  target: CircleCategory;
  commentCount: number;
  reactionCount: number;
  messageCount: number;
  requestCount: number;
  observedInteractions: number;
  sharedSkillCount: number;
  sharedSkillNames: string[];
  weight: number;
  kind: 'observed' | 'bridge';
  densityShare: number;
}

export interface CircleNetworkSummary {
  totalMembers: number;
  totalObservedInteractions: number;
  crossCircleInteractions: number;
  crossCircleRatio: number;
  activeObservedLinks: number;
  bridgeLinks: number;
  strongestLinkId: string | null;
}

export interface CircleNetworkData {
  nodes: CircleNodeData[];
  links: CircleLinkData[];
  summary: CircleNetworkSummary;
}

export interface CircleNetworkFilters {
  categoryFilter?: string;
  sectorFilter?: string;
  verificationFilter?: VerificationLevel | 'all';
  query?: string;
  lang?: Language;
}

export interface BuildCircleNetworkInput {
  members: AnonymousProfile[];
  contributions: Contribution[];
  conversations: Conversation[];
  discussionRequests: DiscussionRequest[];
  currentUserProfile?: {
    id?: string;
    category: CircleCategory;
    domain?: string;
    sector?: string;
    skills?: ProfileSkill[];
  };
  filters?: CircleNetworkFilters;
}

interface PairAccumulator {
  source: CircleCategory;
  target: CircleCategory;
  commentCount: number;
  reactionCount: number;
  messageCount: number;
  requestCount: number;
}

export function inferCircleCategoryFromDomain(domain?: string): CircleCategory | null {
  if (!domain) return null;
  const d = domain.toLowerCase();
  if (/(ia|ai|data|ml|machine|analytics|science|nlp|llm)/i.test(d)) return 'ia';
  if (/(arch|cloud|infra|devops|sre|secu|security|syst|tech|plateforme|platform|eng)/i.test(d)) {
    return 'architecture';
  }
  if (/(strat|finance|exec|dir|ops|business|conseil|growth|legal)/i.test(d)) return 'strategie';
  if (/(prod|design|ux|ui|pm|ergon|recherche|research)/i.test(d)) return 'produit';
  return null;
}

function canonicalPair(a: CircleCategory, b: CircleCategory): [CircleCategory, CircleCategory] {
  return a < b ? [a, b] : [b, a];
}

function matchesMemberFilter(
  member: AnonymousProfile,
  filters?: CircleNetworkFilters
): boolean {
  if (!filters) return true;
  const lang = filters.lang ?? 'fr';
  if (filters.categoryFilter && filters.categoryFilter !== 'all' && member.category !== filters.categoryFilter) {
    return false;
  }
  const sectorLabel = lang === 'fr' ? member.sector : member.sectorEn;
  if (filters.sectorFilter && filters.sectorFilter !== 'all' && sectorLabel !== filters.sectorFilter) {
    return false;
  }
  if (
    filters.verificationFilter &&
    filters.verificationFilter !== 'all' &&
    !member.skills.some((s) => s.verificationLevel === filters.verificationFilter)
  ) {
    return false;
  }
  const q = (filters.query ?? '').trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    member.pseudonym,
    member.domain,
    member.domainEn,
    member.sector,
    member.sectorEn,
    member.tagline,
    member.taglineEn,
    ...member.skills.map((s) => s.name),
    ...member.interests,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function buildCircleNetwork(input: BuildCircleNetworkInput): CircleNetworkData {
  const { members, contributions, conversations, discussionRequests, currentUserProfile, filters } = input;
  const lang = filters?.lang ?? 'fr';

  const profileCategoryMap = new Map<string, CircleCategory>();
  const circleMemberDomains = new Map<CircleCategory, Map<string, number>>();
  const circleSkills = new Map<CircleCategory, Map<string, string>>();

  const nodeMap = new Map<CircleCategory, CircleNodeData>();
  for (const def of CIRCLE_DEFINITIONS) {
    nodeMap.set(def.id, {
      id: def.id,
      shortCode: def.shortCode,
      labelFr: def.labelFr,
      labelEn: def.labelEn,
      memberCount: 0,
      filteredMemberCount: 0,
      verifiedSkillCount: 0,
      contributionCount: 0,
      internalInteractions: 0,
      crossCircleInteractions: 0,
      totalInteractions: 0,
      topDomains: [],
    });
    circleMemberDomains.set(def.id, new Map());
    circleSkills.set(def.id, new Map());
  }

  const registerSkills = (cat: CircleCategory, skills: ProfileSkill[] | undefined) => {
    if (!skills || skills.length === 0) return;
    const node = nodeMap.get(cat);
    const skillMap = circleSkills.get(cat);
    if (!node || !skillMap) return;
    for (const sk of skills) {
      if (sk.verificationLevel === 'justified' || sk.verificationLevel === 'evaluated') {
        node.verifiedSkillCount += 1;
      }
      const displayName = (lang === 'fr' ? sk.name : sk.nameEn || sk.name).trim();
      const key = (sk.name || '').trim().toLowerCase();
      if (key && !skillMap.has(key)) {
        skillMap.set(key, displayName || sk.name);
      }
    }
  };

  for (const member of members) {
    const cat = member.category;
    profileCategoryMap.set(member.id, cat);
    const node = nodeMap.get(cat);
    if (!node) continue;

    node.memberCount += 1;
    if (matchesMemberFilter(member, filters)) {
      node.filteredMemberCount += 1;
    }

    const domainLabel = (lang === 'fr' ? member.domain : member.domainEn || member.domain).trim();
    if (domainLabel) {
      const domMap = circleMemberDomains.get(cat)!;
      domMap.set(domainLabel, (domMap.get(domainLabel) ?? 0) + 1);
    }

    registerSkills(cat, member.skills);
  }

  if (currentUserProfile?.id) {
    profileCategoryMap.set(currentUserProfile.id, currentUserProfile.category);
    registerSkills(currentUserProfile.category, currentUserProfile.skills);
  }

  const pairMap = new Map<string, PairAccumulator>();
  const ensurePair = (a: CircleCategory, b: CircleCategory): PairAccumulator => {
    const [source, target] = canonicalPair(a, b);
    const key = `${source}__${target}`;
    let existing = pairMap.get(key);
    if (!existing) {
      existing = {
        source,
        target,
        commentCount: 0,
        reactionCount: 0,
        messageCount: 0,
        requestCount: 0,
      };
      pairMap.set(key, existing);
    }
    return existing;
  };

  const resolveCategory = (profileId?: string, fallbackDomain?: string): CircleCategory | null => {
    if (profileId && profileCategoryMap.has(profileId)) {
      return profileCategoryMap.get(profileId)!;
    }
    return inferCircleCategoryFromDomain(fallbackDomain);
  };

  let totalObservedInteractions = 0;
  let crossCircleTotal = 0;

  const recordInteraction = (
    catA: CircleCategory | null,
    catB: CircleCategory | null,
    kind: 'comment' | 'reaction' | 'message' | 'request',
    count = 1
  ) => {
    if (!catA || !catB || count <= 0) return;
    totalObservedInteractions += count;
    if (catA === catB) {
      const node = nodeMap.get(catA);
      if (node) node.internalInteractions += count;
      return;
    }
    crossCircleTotal += count;
    const acc = ensurePair(catA, catB);
    if (kind === 'comment') acc.commentCount += count;
    else if (kind === 'reaction') acc.reactionCount += count;
    else if (kind === 'message') acc.messageCount += count;
    else acc.requestCount += count;
  };

  for (const contrib of contributions) {
    const authorCat = resolveCategory(contrib.profileId, contrib.authorDomain || contrib.questionDomain);
    if (authorCat) {
      const node = nodeMap.get(authorCat);
      if (node) node.contributionCount += 1;
    }

    for (const comment of contrib.comments) {
      if (comment.moderationStatus !== 'visible') continue;
      const commenterCat = resolveCategory(comment.profileId, contrib.questionDomain);
      recordInteraction(authorCat, commenterCat, 'comment', 1);
    }

    for (const reactorId of contrib.reactionProfileIds) {
      const reactorCat = resolveCategory(reactorId, contrib.questionDomain);
      recordInteraction(authorCat, reactorCat, 'reaction', 1);
    }
  }

  for (const conv of conversations) {
    const peerCat = resolveCategory(conv.memberId);
    const selfCat =
      currentUserProfile?.category ??
      resolveCategory(
        conv.participants.find((p) => p.profileId !== conv.memberId)?.profileId
      );
    const visibleMessages = conv.messages.filter((m) => !m.deletedAt).length;
    if (visibleMessages > 0) {
      recordInteraction(selfCat, peerCat, 'message', visibleMessages);
    }
  }

  for (const req of discussionRequests) {
    if (req.status === 'cancelled') continue;
    const senderCat = resolveCategory(req.senderProfileId);
    const receiverCat = resolveCategory(req.receiverProfileId);
    recordInteraction(senderCat, receiverCat, 'request', 1);
  }

  // Compute links across all canonical pairs with either observed interactions or shared skills
  const rawLinks: Array<Omit<CircleLinkData, 'densityShare'>> = [];
  for (let i = 0; i < CIRCLE_DEFINITIONS.length; i += 1) {
    for (let j = i + 1; j < CIRCLE_DEFINITIONS.length; j += 1) {
      const [source, target] = canonicalPair(
        CIRCLE_DEFINITIONS[i].id,
        CIRCLE_DEFINITIONS[j].id
      );
      const id = `${source}__${target}`;
      const acc = pairMap.get(id);
      const commentCount = acc?.commentCount ?? 0;
      const reactionCount = acc?.reactionCount ?? 0;
      const messageCount = acc?.messageCount ?? 0;
      const requestCount = acc?.requestCount ?? 0;
      const observedInteractions =
        commentCount + reactionCount + messageCount + requestCount;

      const sourceSkills = circleSkills.get(source)!;
      const targetSkills = circleSkills.get(target)!;
      const sharedSkillNames: string[] = [];
      for (const [skillKey, displayName] of sourceSkills.entries()) {
        if (targetSkills.has(skillKey)) {
          sharedSkillNames.push(displayName);
        }
      }
      const sharedSkillCount = sharedSkillNames.length;

      if (observedInteractions === 0 && sharedSkillCount === 0) {
        continue;
      }

      if (observedInteractions > 0) {
        const srcNode = nodeMap.get(source);
        const tgtNode = nodeMap.get(target);
        if (srcNode) srcNode.crossCircleInteractions += observedInteractions;
        if (tgtNode) tgtNode.crossCircleInteractions += observedInteractions;
      }

      const kind: 'observed' | 'bridge' = observedInteractions > 0 ? 'observed' : 'bridge';
      const weight =
        observedInteractions > 0 ? observedInteractions : Math.max(0.35, sharedSkillCount * 0.35);

      rawLinks.push({
        id,
        source,
        target,
        commentCount,
        reactionCount,
        messageCount,
        requestCount,
        observedInteractions,
        sharedSkillCount,
        sharedSkillNames: sharedSkillNames.slice(0, 4),
        weight,
        kind,
      });
    }
  }

  const maxObservedWeight = rawLinks.reduce(
    (max, l) => (l.kind === 'observed' ? Math.max(max, l.observedInteractions) : max),
    0
  );
  const maxBridgeWeight = rawLinks.reduce(
    (max, l) => Math.max(max, l.weight),
    0
  );
  const denominator = maxObservedWeight > 0 ? maxObservedWeight : maxBridgeWeight || 1;

  const links: CircleLinkData[] = rawLinks
    .map((l) => ({
      ...l,
      densityShare:
        l.kind === 'observed'
          ? Math.min(1, l.observedInteractions / denominator)
          : Math.min(0.45, l.weight / denominator),
    }))
    .sort((a, b) => b.weight - a.weight);

  const nodes: CircleNodeData[] = CIRCLE_DEFINITIONS.map((def) => {
    const node = nodeMap.get(def.id)!;
    const domMap = circleMemberDomains.get(def.id)!;
    const topDomains = Array.from(domMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);
    return {
      ...node,
      totalInteractions: node.internalInteractions + node.crossCircleInteractions,
      topDomains,
    };
  });

  const strongestObserved = links.find((l) => l.kind === 'observed') ?? links[0] ?? null;

  return {
    nodes,
    links,
    summary: {
      totalMembers: members.length,
      totalObservedInteractions,
      crossCircleInteractions: crossCircleTotal,
      crossCircleRatio:
        totalObservedInteractions > 0
          ? Math.round((crossCircleTotal / totalObservedInteractions) * 100)
          : 0,
      activeObservedLinks: links.filter((l) => l.kind === 'observed').length,
      bridgeLinks: links.filter((l) => l.kind === 'bridge').length,
      strongestLinkId: strongestObserved ? strongestObserved.id : null,
    },
  };
}
