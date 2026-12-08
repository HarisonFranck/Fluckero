import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  buildCircleNetwork,
  CircleCategory,
  CircleLinkData,
  CircleNodeData,
} from '../lib/circleNetwork';
import {
  AnonymousProfile,
  AppTheme,
  Contribution,
  Conversation,
  DiscussionRequest,
  Language,
  UserAccount,
  VerificationLevel,
} from '../types';

interface CircleConnectionsGraphProps {
  members: AnonymousProfile[];
  contributions: Contribution[];
  conversations: Conversation[];
  discussionRequests: DiscussionRequest[];
  currentUser: UserAccount;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  sectorFilter: string;
  verificationFilter: VerificationLevel | 'all';
  query: string;
  lang: Language;
  theme: AppTheme;
  loading?: boolean;
}

interface SimNode extends d3.SimulationNodeDatum, CircleNodeData {
  radius: number;
  x: number;
  y: number;
}

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  sourceId: CircleCategory;
  targetId: CircleCategory;
  data: CircleLinkData;
}

const SVG_WIDTH = 640;
const SVG_HEIGHT = 340;

const INITIAL_ANCHORS: Record<CircleCategory, { x: number; y: number }> = {
  produit: { x: 185, y: 112 },
  ia: { x: 455, y: 112 },
  architecture: { x: 455, y: 234 },
  strategie: { x: 185, y: 234 },
};

function curvedLinkPath(x1: number, y1: number, x2: number, y2: number, curveOffset = 18): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * curveOffset;
  const cy = my + (dx / len) * curveOffset;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function curvedMidpoint(x1: number, y1: number, x2: number, y2: number, curveOffset = 18): { x: number; y: number } {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * curveOffset;
  const cy = my + (dx / len) * curveOffset;
  // Point at t = 0.5 on quadratic Bezier
  return {
    x: 0.25 * x1 + 0.5 * cx + 0.25 * x2,
    y: 0.25 * y1 + 0.5 * cy + 0.25 * y2,
  };
}

export const CircleConnectionsGraph: React.FC<CircleConnectionsGraphProps> = ({
  members,
  contributions,
  conversations,
  discussionRequests,
  currentUser,
  selectedCategory,
  onSelectCategory,
  sectorFilter,
  verificationFilter,
  query,
  lang,
  theme,
  loading = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<CircleCategory | null>(null);

  const network = useMemo(
    () =>
      buildCircleNetwork({
        members,
        contributions,
        conversations,
        discussionRequests,
        currentUserProfile: currentUser.profileId
          ? {
              id: currentUser.profileId,
              category: currentUser.category,
              domain: currentUser.domain,
              sector: currentUser.sector,
              skills: currentUser.skills,
            }
          : undefined,
        filters: {
          categoryFilter: selectedCategory,
          sectorFilter,
          verificationFilter,
          query,
          lang,
        },
      }),
    [
      contributions,
      conversations,
      currentUser.category,
      currentUser.domain,
      currentUser.profileId,
      currentUser.sector,
      currentUser.skills,
      discussionRequests,
      lang,
      members,
      query,
      sectorFilter,
      selectedCategory,
      verificationFilter,
    ]
  );

  // Keep selectedLinkId valid if data updates
  const activeLink = useMemo(() => {
    if (selectedLinkId) {
      const found = network.links.find((l) => l.id === selectedLinkId);
      if (found) return found;
    }
    return null;
  }, [network.links, selectedLinkId]);

  const activeNode = useMemo(() => {
    const targetId =
      hoveredNodeId ??
      (selectedCategory !== 'all' ? (selectedCategory as CircleCategory) : null);
    if (!targetId) return null;
    return network.nodes.find((n) => n.id === targetId) ?? null;
  }, [hoveredNodeId, network.nodes, selectedCategory]);

  // Theme-calibrated D3 SVG palette
  const palette = useMemo(
    () =>
      theme === 'dark'
        ? {
            canvasBg: '#101714',
            gridRing: '#223029',
            nodeFill: '#18221D',
            nodeFillActive: '#173526',
            nodeStroke: '#364A40',
            nodeStrokeActive: '#47A876',
            haloStroke: 'rgba(71, 168, 118, 0.34)',
            observedStroke: '#47A876',
            bridgeStroke: '#667A70',
            badgeFill: '#141B18',
            badgeStroke: '#3D5348',
            badgeFillActive: '#47A876',
            badgeText: '#EDF2EE',
            badgeTextActive: '#071910',
            ink: '#EDF2EE',
            mutedInk: '#9BA9A2',
          }
        : {
            canvasBg: '#FAFBF8',
            gridRing: '#E1E7E2',
            nodeFill: '#FFFFFF',
            nodeFillActive: '#E6EFEA',
            nodeStroke: '#C5D1CA',
            nodeStrokeActive: '#133D2A',
            haloStroke: 'rgba(19, 61, 42, 0.22)',
            observedStroke: '#133D2A',
            bridgeStroke: '#83918A',
            badgeFill: '#FFFFFF',
            badgeStroke: '#C7D3CC',
            badgeFillActive: '#133D2A',
            badgeText: '#141A17',
            badgeTextActive: '#FFFFFF',
            ink: '#141A17',
            mutedInk: '#525C57',
          },
    [theme]
  );

  // D3 force simulation + interactive SVG rendering
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const maxActivity = Math.max(
      1,
      ...network.nodes.map((n) => n.memberCount * 2 + n.totalInteractions)
    );
    const radiusScale = d3.scaleSqrt().domain([0, maxActivity]).range([30, 44]);
    const strokeScale = d3.scaleLinear().domain([0, 1]).range([2.25, 9.5]);

    const simNodes: SimNode[] = network.nodes.map((n) => {
      const anchor = INITIAL_ANCHORS[n.id];
      const score = n.memberCount * 2 + n.totalInteractions;
      return {
        ...n,
        radius: Math.round(radiusScale(score)),
        x: anchor.x,
        y: anchor.y,
      };
    });

    const nodeById = new Map(simNodes.map((n) => [n.id, n]));

    const simLinks: SimLink[] = [];
    for (const l of network.links) {
      const s = nodeById.get(l.source);
      const t = nodeById.get(l.target);
      if (s && t) {
        simLinks.push({
          id: l.id,
          sourceId: l.source,
          targetId: l.target,
          source: s,
          target: t,
          data: l,
        });
      }
    }

    // Subtle concentric backdrop guide rendered with D3
    const backdropGroup = svg.append('g').attr('class', 'backdrop-guides').attr('aria-hidden', 'true');
    backdropGroup
      .selectAll('circle.guide-ring')
      .data([88, 146])
      .join('circle')
      .attr('class', 'guide-ring')
      .attr('cx', SVG_WIDTH / 2)
      .attr('cy', SVG_HEIGHT / 2)
      .attr('r', (r) => r)
      .attr('fill', 'none')
      .attr('stroke', palette.gridRing)
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3 5');

    const linksLayer = svg.append('g').attr('class', 'links-layer');
    const linkBadgesLayer = svg.append('g').attr('class', 'link-badges-layer');
    const nodesLayer = svg.append('g').attr('class', 'nodes-layer');

    const simulation = d3
      .forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(simLinks)
          .id((d) => d.id)
          .distance((d) => (d.data.kind === 'observed' ? 235 - d.data.densityShare * 55 : 255))
          .strength((d) => (d.data.kind === 'observed' ? 0.35 + d.data.densityShare * 0.25 : 0.14))
      )
      .force('charge', d3.forceManyBody<SimNode>().strength(-460))
      .force('center', d3.forceCenter(SVG_WIDTH / 2, SVG_HEIGHT / 2))
      .force('collide', d3.forceCollide<SimNode>((d) => d.radius + 36))
      .force(
        'anchorX',
        d3.forceX<SimNode>((d) => INITIAL_ANCHORS[d.id].x).strength(0.28)
      )
      .force(
        'anchorY',
        d3.forceY<SimNode>((d) => INITIAL_ANCHORS[d.id].y).strength(0.28)
      );

    // Pre-tick synchronously so initial render is immediately balanced
    simulation.stop();
    for (let i = 0; i < 160; i += 1) {
      simulation.tick();
    }

    const focusCircle =
      hoveredNodeId ??
      (selectedCategory !== 'all' ? (selectedCategory as CircleCategory) : null);

    const isLinkHighlighted = (l: SimLink) => {
      if (selectedLinkId === l.id) return true;
      if (focusCircle) {
        return l.sourceId === focusCircle || l.targetId === focusCircle;
      }
      return false;
    };

    const isLinkDimmed = (l: SimLink) => {
      if (selectedLinkId && selectedLinkId !== l.id) return true;
      if (focusCircle && l.sourceId !== focusCircle && l.targetId !== focusCircle) return true;
      return false;
    };

    const linkSelection = linksLayer
      .selectAll<SVGPathElement, SimLink>('path.circle-link')
      .data(simLinks, (d) => d.id)
      .join('path')
      .attr('class', 'circle-link')
      .attr('fill', 'none')
      .attr('stroke-linecap', 'round')
      .attr('stroke', (d) =>
        d.data.kind === 'observed' ? palette.observedStroke : palette.bridgeStroke
      )
      .attr('stroke-width', (d) =>
        d.data.kind === 'observed' ? strokeScale(d.data.densityShare) : 1.75
      )
      .attr('stroke-dasharray', (d) => (d.data.kind === 'bridge' ? '5 5' : null))
      .attr('stroke-opacity', (d) => {
        if (isLinkDimmed(d)) return 0.16;
        if (isLinkHighlighted(d)) return 0.94;
        return d.data.kind === 'observed'
          ? 0.42 + d.data.densityShare * 0.48
          : 0.45;
      })
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        setSelectedLinkId((prev) => (prev === d.id ? null : d.id));
      });

    // Midpoint numeric badges on links
    const badgeSelection = linkBadgesLayer
      .selectAll<SVGGElement, SimLink>('g.link-badge')
      .data(simLinks, (d) => d.id)
      .join('g')
      .attr('class', 'link-badge')
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        setSelectedLinkId((prev) => (prev === d.id ? null : d.id));
      });

    badgeSelection
      .append('rect')
      .attr('x', -16)
      .attr('y', -11)
      .attr('width', 32)
      .attr('height', 22)
      .attr('rx', 11)
      .attr('fill', (d) =>
        selectedLinkId === d.id ? palette.badgeFillActive : palette.badgeFill
      )
      .attr('stroke', (d) =>
        selectedLinkId === d.id
          ? palette.badgeFillActive
          : d.data.kind === 'observed'
            ? palette.nodeStrokeActive
            : palette.badgeStroke
      )
      .attr('stroke-width', 1.25)
      .attr('opacity', (d) => (isLinkDimmed(d) ? 0.35 : 1));

    badgeSelection
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('font-family', '"Spline Sans Mono", ui-monospace, monospace')
      .attr('font-size', '10.5px')
      .attr('font-weight', '600')
      .attr('fill', (d) =>
        selectedLinkId === d.id ? palette.badgeTextActive : palette.badgeText
      )
      .attr('opacity', (d) => (isLinkDimmed(d) ? 0.4 : 1))
      .text((d) =>
        d.data.observedInteractions > 0
          ? `${d.data.observedInteractions}`
          : `${d.data.sharedSkillCount}c`
      );

    // Circle nodes rendered & dragged via D3
    const nodeSelection = nodesLayer
      .selectAll<SVGGElement, SimNode>('g.circle-node')
      .data(simNodes, (d) => d.id)
      .join('g')
      .attr('class', 'circle-node')
      .style('cursor', 'pointer');

    // Outer internal-activity halo ring
    nodeSelection
      .append('circle')
      .attr('r', (d) => d.radius + 7)
      .attr('fill', 'none')
      .attr('stroke', (d) =>
        selectedCategory === d.id || hoveredNodeId === d.id
          ? palette.nodeStrokeActive
          : palette.haloStroke
      )
      .attr('stroke-width', (d) =>
        selectedCategory === d.id || hoveredNodeId === d.id
          ? 2.2
          : d.internalInteractions > 0
            ? 1.5
            : 0
      )
      .attr('stroke-dasharray', (d) =>
        selectedCategory === d.id ? null : '3 3'
      );

    // Main node circle
    nodeSelection
      .append('circle')
      .attr('r', (d) => d.radius)
      .attr('fill', (d) =>
        selectedCategory === d.id || hoveredNodeId === d.id
          ? palette.nodeFillActive
          : palette.nodeFill
      )
      .attr('stroke', (d) =>
        selectedCategory === d.id || hoveredNodeId === d.id
          ? palette.nodeStrokeActive
          : palette.nodeStroke
      )
      .attr('stroke-width', (d) =>
        selectedCategory === d.id || hoveredNodeId === d.id ? 2.4 : 1.5
      );

    // Short circle code + member count inside node
    nodeSelection
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', -3)
      .attr('font-family', '"Spline Sans Mono", ui-monospace, monospace')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('fill', (d) =>
        selectedCategory === d.id ? palette.nodeStrokeActive : palette.mutedInk
      )
      .text((d) => d.shortCode);

    nodeSelection
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', 14)
      .attr('font-family', '"Plus Jakarta Sans", system-ui, sans-serif')
      .attr('font-size', '13px')
      .attr('font-weight', '700')
      .attr('fill', palette.ink)
      .text((d) => `${d.memberCount}`);

    // Circle full label below node
    nodeSelection
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', (d) => d.radius + 20)
      .attr('font-family', '"Plus Jakarta Sans", system-ui, sans-serif')
      .attr('font-size', '12.5px')
      .attr('font-weight', '600')
      .attr('fill', palette.ink)
      .text((d) => (lang === 'fr' ? d.labelFr : d.labelEn));

    // Sub-caption below circle name (total anonymous interactions)
    nodeSelection
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', (d) => d.radius + 35)
      .attr('font-family', '"Spline Sans Mono", ui-monospace, monospace')
      .attr('font-size', '10px')
      .attr('fill', palette.mutedInk)
      .text((d) =>
        lang === 'fr'
          ? `${d.totalInteractions} interact.`
          : `${d.totalInteractions} interact.`
      );

    const updatePositions = () => {
      for (const n of simNodes) {
        n.x = Math.max(n.radius + 28, Math.min(SVG_WIDTH - n.radius - 28, n.x));
        n.y = Math.max(n.radius + 20, Math.min(SVG_HEIGHT - n.radius - 44, n.y));
      }

      linkSelection.attr('d', (d) => {
        const s = d.source as SimNode;
        const t = d.target as SimNode;
        const offset = d.sourceId < d.targetId ? 16 : -16;
        return curvedLinkPath(s.x, s.y, t.x, t.y, offset);
      });

      badgeSelection.attr('transform', (d) => {
        const s = d.source as SimNode;
        const t = d.target as SimNode;
        const offset = d.sourceId < d.targetId ? 16 : -16;
        const mid = curvedMidpoint(s.x, s.y, t.x, t.y, offset);
        return `translate(${mid.x.toFixed(1)}, ${mid.y.toFixed(1)})`;
      });

      nodeSelection.attr(
        'transform',
        (d) => `translate(${d.x.toFixed(1)}, ${d.y.toFixed(1)})`
      );
    };

    updatePositions();

    let dragMoved = false;
    const dragBehavior = d3
      .drag<SVGGElement, SimNode>()
      .on('start', (event, d) => {
        dragMoved = false;
        if (!prefersReducedMotion && !event.active) {
          simulation.alphaTarget(0.25).restart();
        }
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        dragMoved = true;
        d.fx = Math.max(d.radius + 28, Math.min(SVG_WIDTH - d.radius - 28, event.x));
        d.fy = Math.max(d.radius + 20, Math.min(SVG_HEIGHT - d.radius - 44, event.y));
        if (prefersReducedMotion) {
          d.x = d.fx;
          d.y = d.fy;
          updatePositions();
        }
      })
      .on('end', (event, d) => {
        if (!prefersReducedMotion && !event.active) {
          simulation.alphaTarget(0);
        }
        d.fx = null;
        d.fy = null;
      });

    nodeSelection
      .call(dragBehavior)
      .on('mouseenter', (_event, d) => setHoveredNodeId(d.id))
      .on('mouseleave', () => setHoveredNodeId(null))
      .on('click', (_event, d) => {
        if (dragMoved) return;
        setSelectedLinkId(null);
        onSelectCategory(selectedCategory === d.id ? 'all' : d.id);
      });

    simulation.on('tick', updatePositions);

    return () => {
      simulation.stop();
    };
  }, [
    hoveredNodeId,
    lang,
    loading,
    network.links,
    network.nodes,
    onSelectCategory,
    palette,
    selectedCategory,
    selectedLinkId,
  ]);

  const formatCircleName = (id: CircleCategory) => {
    const node = network.nodes.find((n) => n.id === id);
    if (!node) return id;
    return lang === 'fr' ? node.labelFr : node.labelEn;
  };

  if (loading && members.length === 0) {
    return (
      <section
        aria-busy="true"
        aria-label={
          lang === 'fr'
            ? 'Chargement du réseau des cercles'
            : 'Loading circle network'
        }
        className="bg-surface border border-border rounded-[16px] p-5 flex flex-col gap-4"
      >
        <div className="h-5 w-56 rounded-[8px] bg-surface-container-low border border-border/50" />
        <div className="h-[260px] w-full rounded-[12px] bg-surface-container-low border border-border/50" />
      </section>
    );
  }

  return (
    <section
      aria-labelledby="cercle-network-title"
      className="bg-surface border border-border rounded-[18px] p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Header + Network KPI Strip */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-start gap-2">
            <span
              className="material-symbols-outlined text-[20px] text-primary mt-0.5 shrink-0"
              aria-hidden="true"
            >
              hub
            </span>
            <h2
              id="cercle-network-title"
              className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface"
            >
              {lang === 'fr'
                ? 'Connexions entre cercles professionnels'
                : 'Connections across professional circles'}
            </h2>
          </div>
          <p className="font-body text-[13px] leading-[19px] text-on-surface-variant">
            {lang === 'fr'
              ? 'Densité des interactions anonymes (commentaires, réactions, échanges) et expertises partagées.'
              : 'Density of anonymous interactions (comments, reactions, threads) and shared expertise bridges.'}
          </p>
        </div>

        {/* Crisp Tabular Metrics Strip */}
        <div className="grid grid-cols-3 gap-2 shrink-0">
          <div className="px-3 py-2 rounded-[12px] bg-surface-container-low border border-border">
            <span className="font-label text-[10.5px] font-semibold text-on-surface-variant block whitespace-nowrap">
              {lang === 'fr' ? 'Interactions' : 'Interactions'}
            </span>
            <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
              {network.summary.totalObservedInteractions}
            </span>
          </div>
          <div className="px-3 py-2 rounded-[12px] bg-surface-container-low border border-border">
            <span className="font-label text-[10.5px] font-semibold text-on-surface-variant block whitespace-nowrap">
              {lang === 'fr' ? 'Inter-cercles' : 'Cross-circle'}
            </span>
            <span className="font-mono text-[15px] font-semibold text-primary tabular-nums">
              {network.summary.crossCircleRatio}%
            </span>
          </div>
          <div className="px-3 py-2 rounded-[12px] bg-surface-container-low border border-border">
            <span className="font-label text-[10.5px] font-semibold text-on-surface-variant block whitespace-nowrap">
              {lang === 'fr' ? 'Passerelles' : 'Bridges'}
            </span>
            <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
              {network.summary.activeObservedLinks + network.summary.bridgeLinks}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Interactive D3 SVG Canvas + Inspector Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 flex flex-col gap-2.5">
          <figure className="relative rounded-[14px] border border-border overflow-hidden bg-surface-container-low/50">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              role="img"
              aria-label={
                lang === 'fr'
                  ? 'Graphe D3 des connexions entre les cercles Produit, IA & Data, Architecture et Stratégie'
                  : 'D3 force-directed graph showing connections between Product, AI & Data, Architecture, and Strategy circles'
              }
              className="w-full h-auto block select-none touch-pan-y"
              style={{ backgroundColor: palette.canvasBg }}
            />
          </figure>

          {/* Concise Graph Legend */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1 text-[11.5px] font-label text-on-surface-variant">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-[3px] rounded-full bg-primary inline-block" aria-hidden="true" />
                <span>
                  {lang === 'fr'
                    ? 'Épaisseur = densité d’interactions'
                    : 'Thickness = interaction density'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-4 border-t-2 border-dashed border-outline inline-block"
                  aria-hidden="true"
                />
                <span>
                  {lang === 'fr'
                    ? 'Pointillés = compétences communes'
                    : 'Dashed = shared skills'}
                </span>
              </span>
            </div>
            <span className="text-[11px] text-on-surface-variant">
              {lang === 'fr'
                ? 'Cliquez un nœud ou un lien'
                : 'Click a node or link'}
            </span>
          </div>
        </div>

        {/* Right / Bottom Inspector Panel */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-[14px] bg-surface-container-low border border-border p-4">
          {activeLink ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.4px] text-primary block">
                    {activeLink.kind === 'observed'
                      ? lang === 'fr'
                        ? 'Densité d’interactions anonymes'
                        : 'Anonymous interaction density'
                      : lang === 'fr'
                        ? 'Passerelle d’expertises'
                        : 'Shared expertise bridge'}
                  </span>
                  <h3 className="font-title text-[16px] font-semibold text-on-surface mt-0.5">
                    {formatCircleName(activeLink.source)} ↔ {formatCircleName(activeLink.target)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLinkId(null)}
                  className="min-h-[30px] px-2.5 rounded-[8px] bg-surface border border-border font-label text-[11px] font-semibold text-on-surface-variant hover:text-on-surface shrink-0"
                >
                  {lang === 'fr' ? 'Vue globale' : 'Overview'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-[10px] bg-surface border border-border">
                  <span className="font-label text-[11px] text-on-surface-variant block">
                    {lang === 'fr' ? 'Commentaires' : 'Comments'}
                  </span>
                  <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                    {activeLink.commentCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-surface border border-border">
                  <span className="font-label text-[11px] text-on-surface-variant block">
                    {lang === 'fr' ? 'Réactions' : 'Reactions'}
                  </span>
                  <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                    {activeLink.reactionCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-surface border border-border">
                  <span className="font-label text-[11px] text-on-surface-variant block">
                    {lang === 'fr' ? 'Messages privés' : 'Private messages'}
                  </span>
                  <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                    {activeLink.messageCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-surface border border-border">
                  <span className="font-label text-[11px] text-on-surface-variant block">
                    {lang === 'fr' ? 'Demandes d’échange' : 'Chat requests'}
                  </span>
                  <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                    {activeLink.requestCount}
                  </span>
                </div>
              </div>

              {activeLink.sharedSkillNames.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-border">
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                    {lang === 'fr' ? 'Expertises partagées :' : 'Shared skills:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeLink.sharedSkillNames.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-0.5 rounded-full bg-surface border border-border font-label text-[11px] font-medium text-on-surface"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : activeNode ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.4px] text-primary block">
                    {lang === 'fr' ? 'Cercle sélectionné' : 'Selected circle'} · {activeNode.shortCode}
                  </span>
                  <h3 className="font-title text-[16px] font-semibold text-on-surface mt-0.5">
                    {lang === 'fr' ? activeNode.labelFr : activeNode.labelEn}
                  </h3>
                </div>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onSelectCategory('all')}
                    className="min-h-[30px] px-2.5 rounded-[8px] bg-surface border border-border font-label text-[11px] font-semibold text-on-surface-variant hover:text-on-surface shrink-0"
                  >
                    {lang === 'fr' ? 'Tout afficher' : 'Show all'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-[10px] bg-surface border border-border">
                  <span className="font-label text-[11px] text-on-surface-variant block">
                    {lang === 'fr' ? 'Membres' : 'Members'}
                  </span>
                  <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                    {activeNode.memberCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-surface border border-border">
                  <span className="font-label text-[11px] text-on-surface-variant block">
                    {lang === 'fr' ? 'Vérifiées' : 'Verified'}
                  </span>
                  <span className="font-mono text-[15px] font-semibold text-primary tabular-nums">
                    {activeNode.verifiedSkillCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-[10px] bg-surface border border-border">
                  <span className="font-label text-[11px] text-on-surface-variant block">
                    {lang === 'fr' ? 'Échanges' : 'Activity'}
                  </span>
                  <span className="font-mono text-[15px] font-semibold text-on-surface tabular-nums">
                    {activeNode.totalInteractions}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[11.5px] font-semibold text-on-surface-variant">
                  {lang === 'fr'
                    ? 'Connexions avec les autres cercles :'
                    : 'Connections with other circles:'}
                </span>
                {network.links.filter(
                  (l) => l.source === activeNode.id || l.target === activeNode.id
                ).length === 0 ? (
                  <p className="font-body text-[12.5px] text-on-surface-variant">
                    {lang === 'fr'
                      ? 'Aucune connexion inter-cercle enregistrée pour le moment.'
                      : 'No cross-circle connections recorded yet.'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {network.links
                      .filter(
                        (l) => l.source === activeNode.id || l.target === activeNode.id
                      )
                      .map((l) => {
                        const peerId = l.source === activeNode.id ? l.target : l.source;
                        return (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => setSelectedLinkId(l.id)}
                            className="w-full px-3 py-2 rounded-[10px] bg-surface border border-border hover:border-primary/40 flex items-center justify-between gap-2 text-left transition-colors"
                          >
                            <span className="font-label text-[12.5px] font-semibold text-on-surface">
                              {formatCircleName(peerId)}
                            </span>
                            <span className="font-mono text-[11.5px] text-primary tabular-nums">
                              {l.observedInteractions > 0
                                ? `${l.observedInteractions} ${
                                    lang === 'fr' ? 'interactions' : 'interactions'
                                  }`
                                : `${l.sharedSkillCount} ${
                                    lang === 'fr' ? 'compétences' : 'shared skills'
                                  }`}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.4px] text-primary block">
                  {lang === 'fr' ? 'Synthèse des cercles' : 'Circles breakdown'}
                </span>
                <h3 className="font-title text-[15px] font-semibold text-on-surface mt-0.5">
                  {lang === 'fr'
                    ? 'Densité par domaine professionnel'
                    : 'Density by professional circle'}
                </h3>
              </div>

              <div className="flex flex-col gap-2">
                {network.nodes.map((node) => {
                  const maxNodeTotal = Math.max(
                    1,
                    ...network.nodes.map((n) => n.totalInteractions || n.memberCount)
                  );
                  const meterValue =
                    network.summary.totalObservedInteractions > 0
                      ? node.totalInteractions
                      : node.memberCount;
                  const pct = Math.max(6, Math.round((meterValue / maxNodeTotal) * 100));
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() =>
                        onSelectCategory(selectedCategory === node.id ? 'all' : node.id)
                      }
                      className="w-full p-2.5 rounded-[10px] bg-surface border border-border hover:border-primary/40 flex flex-col gap-1.5 text-left transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[12.5px] font-semibold text-on-surface">
                          {lang === 'fr' ? node.labelFr : node.labelEn}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                          {node.memberCount}{' '}
                          {lang === 'fr'
                            ? node.memberCount === 1
                              ? 'membre'
                              : 'membres'
                            : node.memberCount === 1
                              ? 'member'
                              : 'members'}{' '}
                          · {node.totalInteractions}{' '}
                          {lang === 'fr' ? 'interact.' : 'interact.'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-container overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{ width: `${meterValue === 0 ? 0 : pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {network.links.length === 0 && (
                <p className="font-body text-[12px] leading-[18px] text-on-surface-variant">
                  {lang === 'fr'
                    ? 'Les passerelles apparaîtront dès les premiers commentaires, réactions ou échanges entre cercles.'
                    : 'Cross-circle bridges appear as soon as members comment, react, or chat across domains.'}
                </p>
              )}
            </div>
          )}

          {/* Strongest link quick inspection pill */}
          {network.links.length > 0 && !activeLink && (
            <div className="pt-2.5 border-t border-border flex items-center justify-between gap-2">
              <span className="font-label text-[11.5px] text-on-surface-variant">
                {lang === 'fr' ? 'Lien le plus dense :' : 'Strongest bridge:'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedLinkId(network.links[0].id)}
                className="font-mono text-[11.5px] font-semibold text-primary hover:underline tabular-nums whitespace-nowrap"
              >
                {formatCircleName(network.links[0].source)} ↔{' '}
                {formatCircleName(network.links[0].target)} (
                {network.links[0].observedInteractions > 0
                  ? network.links[0].observedInteractions
                  : `${network.links[0].sharedSkillCount}c`}
                )
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
