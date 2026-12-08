import assert from 'node:assert/strict';
import test from 'node:test';
import { AnonymousProfile, Contribution, Conversation, DiscussionRequest } from '../types';
import { buildCircleNetwork, inferCircleCategoryFromDomain } from './circleNetwork';

function makeMember(
  id: string,
  category: AnonymousProfile['category'],
  skillNames: string[],
  verified = false
): AnonymousProfile {
  return {
    id,
    pseudonym: `Membre_${id}`,
    initials: id.slice(0, 2).toUpperCase(),
    tagline: 'Tagline',
    taglineEn: 'Tagline',
    bio: 'Bio',
    bioEn: 'Bio',
    domain: category === 'ia' ? 'IA & Data' : category === 'architecture' ? 'Architecture Cloud' : category === 'strategie' ? 'Stratégie' : 'Produit',
    domainEn: category,
    sector: 'Tech',
    sectorEn: 'Tech',
    category,
    yearsExperience: 5,
    visibility: 'public',
    memberSince: '2026-01',
    skills: skillNames.map((name, idx) => ({
      id: `${id}-sk-${idx}`,
      name,
      nameEn: name,
      skillType: 'functional',
      description: '',
      verificationLevel: verified ? 'justified' : 'declared',
      evidences: [],
    })),
    experiences: [],
    interests: [],
    interestsEn: [],
    privateProfile: {
      userId: `u-${id}`,
      fullName: '',
      professionalRole: '',
      organization: '',
      contactEmail: '',
      city: '',
      country: '',
    },
  };
}

test('inferCircleCategoryFromDomain maps French and English domain strings accurately', () => {
  assert.equal(inferCircleCategoryFromDomain('IA & Machine Learning'), 'ia');
  assert.equal(inferCircleCategoryFromDomain('Cloud Architecture & SRE'), 'architecture');
  assert.equal(inferCircleCategoryFromDomain('Stratégie & Finance'), 'strategie');
  assert.equal(inferCircleCategoryFromDomain('Design Produit'), 'produit');
  assert.equal(inferCircleCategoryFromDomain('Inconnu'), null);
});

test('buildCircleNetwork aggregates cross-circle comments, reactions, messages, and requests', () => {
  const members: AnonymousProfile[] = [
    makeMember('m-prd', 'produit', ['Product Discovery', 'Stratégie IA'], true),
    makeMember('m-ia', 'ia', ['LLM Engineering', 'Stratégie IA'], true),
    makeMember('m-arc', 'architecture', ['Kubernetes'], false),
  ];

  const contributions: Contribution[] = [
    {
      id: 'c1',
      questionId: 'q1',
      profileId: 'm-prd',
      questionTitle: 'Q1',
      questionDomain: 'Produit',
      authorPseudonym: 'Membre_prd',
      authorDomain: 'Produit',
      authorInitials: 'MP',
      verificationBadge: 'justified',
      content: 'Réflexion produit',
      isHighlighted: false,
      moderationStatus: 'visible',
      createdAt: '2026-05-01',
      comments: [
        {
          id: 'com1',
          contributionId: 'c1',
          profileId: 'm-ia',
          parentCommentId: null,
          authorPseudonym: 'Membre_ia',
          authorInitials: 'MI',
          content: 'Perspective data',
          moderationStatus: 'visible',
          createdAt: '2026-05-01',
        },
        {
          id: 'com-hidden',
          contributionId: 'c1',
          profileId: 'm-arc',
          parentCommentId: null,
          authorPseudonym: 'Membre_arc',
          authorInitials: 'MA',
          content: 'Hidden',
          moderationStatus: 'hidden',
          createdAt: '2026-05-01',
        },
      ],
      reactionProfileIds: ['m-ia', 'm-prd'],
    },
  ];

  const conversations: Conversation[] = [
    {
      id: 'conv1',
      conversationType: 'direct',
      participants: [
        { id: 'p1', conversationId: 'conv1', profileId: 'm-user', participantRole: 'member', joinedAt: '2026-05-01' },
        { id: 'p2', conversationId: 'conv1', profileId: 'm-arc', participantRole: 'member', joinedAt: '2026-05-01' },
      ],
      memberId: 'm-arc',
      unreadCount: 0,
      lastTimestamp: '12:00',
      messages: [
        { id: 'msg1', conversationId: 'conv1', senderProfileId: 'm-user', content: 'Hello', createdAt: '12:00' },
        { id: 'msg2', conversationId: 'conv1', senderProfileId: 'm-arc', content: 'Hi', createdAt: '12:01' },
      ],
    },
  ];

  const discussionRequests: DiscussionRequest[] = [
    {
      id: 'req1',
      senderProfileId: 'm-prd',
      receiverProfileId: 'm-ia',
      introMessage: 'Discutons IA',
      status: 'pending',
      createdAt: '2026-05-01',
    },
  ];

  const network = buildCircleNetwork({
    members,
    contributions,
    conversations,
    discussionRequests,
    currentUserProfile: { id: 'm-user', category: 'ia' },
  });

  // ia <-> produit: 1 comment + 1 reaction + 1 request = 3 observed interactions + 1 shared skill ("Stratégie IA")
  const iaProduit = network.links.find((l) => l.id === 'ia__produit');
  assert.ok(iaProduit);
  assert.equal(iaProduit.kind, 'observed');
  assert.equal(iaProduit.commentCount, 1);
  assert.equal(iaProduit.reactionCount, 1);
  assert.equal(iaProduit.requestCount, 1);
  assert.equal(iaProduit.observedInteractions, 3);
  assert.equal(iaProduit.sharedSkillCount, 1);
  assert.deepEqual(iaProduit.sharedSkillNames, ['Stratégie IA']);

  // architecture <-> ia: 2 messages (m-user in ia <-> m-arc in architecture)
  const arcIa = network.links.find((l) => l.id === 'architecture__ia');
  assert.ok(arcIa);
  assert.equal(arcIa.kind, 'observed');
  assert.equal(arcIa.messageCount, 2);
  assert.equal(arcIa.observedInteractions, 2);

  // produit internal reaction (m-prd reacted to m-prd) = 1
  const produitNode = network.nodes.find((n) => n.id === 'produit');
  assert.ok(produitNode);
  assert.equal(produitNode.internalInteractions, 1);
  assert.equal(produitNode.crossCircleInteractions, 3);
  assert.equal(produitNode.verifiedSkillCount, 2);

  // Total observed = 3 (ia<->produit) + 2 (arc<->ia) + 1 (produit internal) = 6; crossCircle = 5 => 83%
  assert.equal(network.summary.totalObservedInteractions, 6);
  assert.equal(network.summary.crossCircleInteractions, 5);
  assert.equal(network.summary.crossCircleRatio, 83);
  assert.equal(network.summary.strongestLinkId, 'ia__produit');
});

test('buildCircleNetwork builds thematic bridge links when members share skills without direct interactions yet', () => {
  const members: AnonymousProfile[] = [
    makeMember('m-prd', 'produit', ['Gouvernance IA']),
    makeMember('m-str', 'strategie', ['Gouvernance IA']),
  ];

  const network = buildCircleNetwork({
    members,
    contributions: [],
    conversations: [],
    discussionRequests: [],
  });

  const bridge = network.links.find((l) => l.id === 'produit__strategie');
  assert.ok(bridge);
  assert.equal(bridge.kind, 'bridge');
  assert.equal(bridge.observedInteractions, 0);
  assert.equal(bridge.sharedSkillCount, 1);
  assert.equal(network.summary.activeObservedLinks, 0);
  assert.equal(network.summary.bridgeLinks, 1);
});

test('buildCircleNetwork handles empty workspace safely without NaN or crashes', () => {
  const network = buildCircleNetwork({
    members: [],
    contributions: [],
    conversations: [],
    discussionRequests: [],
  });

  assert.equal(network.nodes.length, 4);
  assert.equal(network.links.length, 0);
  assert.equal(network.summary.totalObservedInteractions, 0);
  assert.equal(network.summary.crossCircleRatio, 0);
  assert.equal(network.summary.strongestLinkId, null);
});
