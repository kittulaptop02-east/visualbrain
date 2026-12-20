import * as d3 from 'd3';
import { ArrowLeftRight, Maximize2, PanelRightClose, PanelRightOpen, RotateCcw, Route, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_NOTE_TYPES,
  DateFilter,
  GraphFilter,
  GraphNode,
  NOTE_TYPE_META,
  Note,
  NoteType,
} from '../types';
import {
  findShortestPath,
  getAllTagsWithCounts,
  getLocalNeighborhood,
  resolveGraphData,
  undirectedEdgeKey,
} from '../utils/brainLogic';

interface GraphViewProps {
  notes: Note[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onOpenNoteInEditor: (id: string) => void;
  isDark: boolean;
}

interface SimLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  kind: 'wiki' | 'canvas';
}

export function GraphView({
  notes,
  activeNoteId,
  onSelectNote,
  onOpenNoteInEditor,
  isDark,
}: GraphViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [filter, setFilter] = useState<GraphFilter>({
    type: 'all',
    tag: 'all',
    dateRange: 'all',
  });
  const [hoveredTitle, setHoveredTitle] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 880, height: 600 });
  const [showExplorePanel, setShowExplorePanel] = useState(true);
  const [localHops, setLocalHops] = useState<0 | 1 | 2>(0);
  const [pathStartId, setPathStartId] = useState<string>(activeNoteId ?? '');
  const [pathEndId, setPathEndId] = useState<string>('');

  const allTags = useMemo(() => getAllTagsWithCounts(notes), [notes]);

  const activePath = useMemo(() => {
    if (!pathStartId || !pathEndId || pathStartId === pathEndId) return null;
    return findShortestPath(notes, pathStartId, pathEndId);
  }, [notes, pathStartId, pathEndId]);

  const baseGraphData = useMemo(() => resolveGraphData(notes, filter), [notes, filter]);

  const graphData = useMemo(() => {
    if (localHops === 0 || !activeNoteId) return baseGraphData;
    const { nodeIds } = getLocalNeighborhood(notes, activeNoteId, localHops);
    const filteredNodes = baseGraphData.nodes.filter((n) => nodeIds.has(n.id));
    const allowed = new Set(filteredNodes.map((n) => n.id));
    const filteredEdges = baseGraphData.edges.filter(
      (e) => allowed.has(e.source) && allowed.has(e.target)
    );
    return { nodes: filteredNodes, edges: filteredEdges };
  }, [baseGraphData, localHops, activeNoteId, notes]);

  const noteTitleMap = useMemo(
    () => new Map(notes.map((n) => [n.id, n.title])),
    [notes]
  );

  // Keep path start defaulted cleanly when activeNote changes if empty
  useEffect(() => {
    if (!pathStartId && activeNoteId) {
      setPathStartId(activeNoteId);
    }
  }, [activeNoteId, pathStartId]);

  const onSelectNoteRef = useRef(onSelectNote);
  const onOpenEditorRef = useRef(onOpenNoteInEditor);
  onSelectNoteRef.current = onSelectNote;
  onOpenEditorRef.current = onOpenNoteInEditor;

  // Observe container resize smoothly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDimensions({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build & run D3 force-directed graph
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const { width, height } = dimensions;
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const nodes: GraphNode[] = graphData.nodes.map((n) => ({ ...n }));
    const links: SimLink[] = graphData.edges.map((e) => ({ ...e }));

    if (nodes.length === 0) return;

    // Adjacency map for fast hover neighbor highlighting
    const adjacency = new Map<string, Set<string>>();
    for (const n of nodes) adjacency.set(n.id, new Set([n.id]));
    for (const l of links) {
      const s = typeof l.source === 'string' ? l.source : l.source.id;
      const t = typeof l.target === 'string' ? l.target : l.target.id;
      adjacency.get(s)?.add(t);
      adjacency.get(t)?.add(s);
    }

    const g = svg.append('g').attr('class', 'graph-layer');

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3.5])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });
    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    const pathNodeSet = activePath ? new Set(activePath.nodeIds) : null;
    const pathEdgeSet = activePath ? activePath.edgeKeys : null;

    const edgeColor = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(71, 85, 105, 0.24)';
    const edgeHighlight = isDark ? '#2dd4bf' : '#0d9488';
    const labelColor = isDark ? '#cbd5e1' : '#334155';
    const ringStroke = isDark ? '#0c0f14' : '#ffffff';

    const linkSelection = g
      .append('g')
      .selectAll<SVGLineElement, SimLink>('line')
      .data(links)
      .join('line')
      .attr('stroke', (l) => {
        if (!pathEdgeSet) return edgeColor;
        const s = typeof l.source === 'string' ? l.source : l.source.id;
        const t = typeof l.target === 'string' ? l.target : l.target.id;
        return pathEdgeSet.has(undirectedEdgeKey(s, t)) ? edgeHighlight : edgeColor;
      })
      .attr('stroke-opacity', (l) => {
        if (!pathEdgeSet) return 1;
        const s = typeof l.source === 'string' ? l.source : l.source.id;
        const t = typeof l.target === 'string' ? l.target : l.target.id;
        return pathEdgeSet.has(undirectedEdgeKey(s, t)) ? 1 : 0.14;
      })
      .attr('stroke-width', (l) => {
        if (!pathEdgeSet) return 1.4;
        const s = typeof l.source === 'string' ? l.source : l.source.id;
        const t = typeof l.target === 'string' ? l.target : l.target.id;
        return pathEdgeSet.has(undirectedEdgeKey(s, t)) ? 3 : 1;
      })
      .attr('stroke-linecap', 'round');

    const nodeRadius = (d: GraphNode) => Math.min(22, 8 + d.degree * 2.2);

    const nodeGroup = g
      .append('g')
      .selectAll<SVGGElement, GraphNode>('g')
      .data(nodes, (d) => d.id)
      .join('g')
      .style('cursor', 'grab')
      .style('opacity', (d) => (pathNodeSet && !pathNodeSet.has(d.id) ? 0.22 : 1))
      .on('click', (event, d) => {
        event.stopPropagation();
        onSelectNoteRef.current(d.id);
      })
      .on('dblclick', (event, d) => {
        event.stopPropagation();
        onOpenEditorRef.current(d.id);
      })
      .on('mouseenter', (_event, d) => {
        setHoveredTitle(`${d.title} (${d.degree} link${d.degree === 1 ? '' : 's'})`);
        const nbrs = adjacency.get(d.id) ?? new Set([d.id]);
        nodeGroup.style('opacity', (o) => (nbrs.has(o.id) ? 1 : 0.2));
        linkSelection
          .attr('stroke', (l) => {
            const s = (l.source as GraphNode).id;
            const t = (l.target as GraphNode).id;
            return s === d.id || t === d.id ? edgeHighlight : edgeColor;
          })
          .attr('stroke-opacity', (l) => {
            const s = (l.source as GraphNode).id;
            const t = (l.target as GraphNode).id;
            return s === d.id || t === d.id ? 0.95 : 0.1;
          })
          .attr('stroke-width', (l) => {
            const s = (l.source as GraphNode).id;
            const t = (l.target as GraphNode).id;
            return s === d.id || t === d.id ? 2.2 : 1.1;
          });
      })
      .on('mouseleave', () => {
        setHoveredTitle(null);
        nodeGroup.style('opacity', (o) => (pathNodeSet && !pathNodeSet.has(o.id) ? 0.22 : 1));
        linkSelection
          .attr('stroke', (l) => {
            if (!pathEdgeSet) return edgeColor;
            const s = (l.source as GraphNode).id;
            const t = (l.target as GraphNode).id;
            return pathEdgeSet.has(undirectedEdgeKey(s, t)) ? edgeHighlight : edgeColor;
          })
          .attr('stroke-opacity', (l) => {
            if (!pathEdgeSet) return 1;
            const s = (l.source as GraphNode).id;
            const t = (l.target as GraphNode).id;
            return pathEdgeSet.has(undirectedEdgeKey(s, t)) ? 1 : 0.14;
          })
          .attr('stroke-width', (l) => {
            if (!pathEdgeSet) return 1.4;
            const s = (l.source as GraphNode).id;
            const t = (l.target as GraphNode).id;
            return pathEdgeSet.has(undirectedEdgeKey(s, t)) ? 3 : 1;
          });
      });

    // Outer active or path ring
    nodeGroup
      .filter((d) => d.id === activeNoteId || Boolean(pathNodeSet?.has(d.id)))
      .append('circle')
      .attr('r', (d) => nodeRadius(d) + 5)
      .attr('fill', 'none')
      .attr('stroke', edgeHighlight)
      .attr('stroke-width', 2)
      .attr('stroke-opacity', 0.9);

    // Main node circle
    nodeGroup
      .append('circle')
      .attr('r', (d) => nodeRadius(d))
      .attr('fill', (d) => (isDark ? NOTE_TYPE_META[d.type].darkColor : NOTE_TYPE_META[d.type].color))
      .attr('stroke', ringStroke)
      .attr('stroke-width', 2);

    const labelMax = width < 540 ? 16 : 24;

    // Node label
    nodeGroup
      .append('text')
      .text((d) => (d.title.length > labelMax ? `${d.title.slice(0, labelMax - 1)}…` : d.title))
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => nodeRadius(d) + 15)
      .attr('fill', labelColor)
      .attr('font-size', width < 540 ? '10.5px' : '11.5px')
      .attr('font-weight', (d) => (d.id === activeNoteId ? '600' : '500'))
      .style('pointer-events', 'none')
      .style('paint-order', 'stroke')
      .attr('stroke', isDark ? 'rgba(12,15,20,0.88)' : 'rgba(246,247,249,0.92)')
      .attr('stroke-width', 3);

    const simulation = d3
      .forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<GraphNode, SimLink>(links)
          .id((d) => d.id)
          .distance(132)
          .strength(0.55)
      )
      .force('charge', d3.forceManyBody().strength(-320))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('x', d3.forceX(width / 2).strength(0.085))
      .force('y', d3.forceY(height / 2).strength(0.085))
      .force('collision', d3.forceCollide<GraphNode>().radius((d) => nodeRadius(d) + 42));

    const drag = d3
      .drag<SVGGElement, GraphNode>()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.25).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    nodeGroup.call(drag);

    const applyPositions = () => {
      linkSelection
        .attr('x1', (d) => (d.source as GraphNode).x ?? 0)
        .attr('y1', (d) => (d.source as GraphNode).y ?? 0)
        .attr('x2', (d) => (d.target as GraphNode).x ?? 0)
        .attr('y2', (d) => (d.target as GraphNode).y ?? 0);

      nodeGroup.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    };

    simulation.on('tick', applyPositions);

    // Pre-settle simulation so initial view is calm and fit all nodes cleanly inside viewport
    for (let i = 0; i < 140; i++) simulation.tick();
    applyPositions();
    simulation.alpha(0);

    // Fit bounding box of all nodes (including orphans) into container with comfortable padding
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      const x = n.x ?? width / 2;
      const y = n.y ?? height / 2;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const padX = width < 540 ? 64 : 95;
    const padY = width < 540 ? 78 : 80;
    const bw = Math.max(120, maxX - minX + padX * 2);
    const bh = Math.max(120, maxY - minY + padY * 2);
    const fitScale = Math.min(1.08, Math.max(0.45, Math.min(width / bw, (height - 32) / bh)));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const initialTransform = d3.zoomIdentity
      .translate(width / 2 - midX * fitScale, (height - 24) / 2 - midY * fitScale)
      .scale(fitScale);
    svg.call(zoom.transform, initialTransform);

    return () => {
      simulation.stop();
    };
  }, [graphData, dimensions, isDark, activeNoteId, activePath]);

  const handleZoom = (factor: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(180)
      .call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const handleResetView = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(220)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  const hasFilters = filter.type !== 'all' || filter.tag !== 'all' || filter.dateRange !== 'all';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Graph Filter Toolbar */}
      <div className="px-4 py-2.5 border-b border-slate-200/70 dark:border-[#222A36] bg-white/70 dark:bg-[#11161D]/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mr-1 whitespace-nowrap">
            Graph view
          </h1>
          <select
            aria-label="Filter graph by note type"
            value={filter.type}
            onChange={(e) => setFilter((f) => ({ ...f, type: e.target.value as NoteType | 'all' }))}
            className="rounded-md bg-slate-100 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All types</option>
            {ALL_NOTE_TYPES.map((t) => (
              <option key={t} value={t}>
                {NOTE_TYPE_META[t].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter graph by tag"
            value={filter.tag}
            onChange={(e) => setFilter((f) => ({ ...f, tag: e.target.value }))}
            className="rounded-md bg-slate-100 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">All tags</option>
            {allTags.map(({ tag, count }) => (
              <option key={tag} value={tag}>
                #{tag} ({count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter graph by date"
            value={filter.dateRange}
            onChange={(e) => setFilter((f) => ({ ...f, dateRange: e.target.value as DateFilter }))}
            className="rounded-md bg-slate-100 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Any time</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => setFilter({ type: 'all', tag: 'all', dateRange: 'all' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline px-1.5 py-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {graphData.nodes.length} notes · {graphData.edges.length} links
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleZoom(1.25)}
              aria-label="Zoom in graph"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(0.8)}
              aria-label="Zoom out graph"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset graph zoom"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowExplorePanel((p) => !p)}
              aria-expanded={showExplorePanel}
              aria-label={showExplorePanel ? 'Hide local graph and path finder panel' : 'Show local graph and path finder panel'}
              className={`ml-1 inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                showExplorePanel
                  ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]'
              }`}
            >
              {showExplorePanel ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Explore</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main split: Graph SVG + collapsible Local Graph & Path Finder side panel */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <div
          ref={containerRef}
          data-testid="graph-container"
          data-node-count={graphData.nodes.length}
          data-edge-count={graphData.edges.length}
          className="relative flex-1 min-w-0 min-h-0 bg-[#F6F7F9] dark:bg-[#0C0F14] overflow-hidden"
        >
          {graphData.nodes.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No notes match these filters
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try clearing a filter or switching Local Focus back to All.
              </p>
              {(hasFilters || localHops !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter({ type: 'all', tag: 'all', dateRange: 'all' });
                    setLocalHops(0);
                  }}
                  className="mt-3 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700"
                >
                  Show all notes
                </button>
              )}
            </div>
          ) : (
            <svg
              ref={svgRef}
              width={dimensions.width}
              height={dimensions.height}
              role="img"
              aria-label="Interactive force-directed knowledge graph"
              className="w-full h-full block touch-none"
            />
          )}

          {/* Quiet legend & hover hint at bottom edge */}
          <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-white/80 dark:bg-[#11161D]/85 backdrop-blur-sm border border-slate-200/70 dark:border-[#222A36] rounded-lg px-2.5 py-1.5">
              {ALL_NOTE_TYPES.map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: isDark ? NOTE_TYPE_META[t].darkColor : NOTE_TYPE_META[t].color,
                    }}
                  />
                  <span>{NOTE_TYPE_META[t].label}</span>
                </span>
              ))}
            </div>
            <span className="bg-white/80 dark:bg-[#11161D]/85 backdrop-blur-sm border border-slate-200/70 dark:border-[#222A36] rounded-lg px-2.5 py-1.5 truncate max-w-xs">
              {hoveredTitle ?? 'Click to inspect · Double-click to edit · Drag nodes'}
            </span>
          </div>
        </div>

        {/* Local Graph & Shortest Path Finder Side Panel */}
        {showExplorePanel && (
          <aside
            aria-label="Local graph and path finder"
            className="hidden md:flex flex-col w-64 shrink-0 border-l border-slate-200/80 dark:border-[#222A36] bg-white/95 dark:bg-[#11161D]/95 p-3.5 gap-5 overflow-y-auto"
          >
            {/* Local Focus */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Local focus
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Isolate the neighborhood around{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {activeNoteId ? noteTitleMap.get(activeNoteId) : 'selected note'}
                </span>.
              </p>
              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#1A212C]">
                {([0, 1, 2] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setLocalHops(h)}
                    className={`py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      localHops === h
                        ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {h === 0 ? 'All' : `${h}-hop`}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200/70 dark:border-[#222A36]" />

            {/* Shortest Path Finder */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  <Route className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Path finder</span>
                </div>
                {(pathStartId || pathEndId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPathEndId('');
                    }}
                    className="text-[11px] text-teal-700 dark:text-teal-300 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <label htmlFor="path-start" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    From
                  </label>
                  <select
                    id="path-start"
                    value={pathStartId}
                    onChange={(e) => setPathStartId(e.target.value)}
                    className="w-full rounded-md bg-slate-100 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2 py-1.5 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value="">Choose start note…</option>
                    {notes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setPathStartId(pathEndId);
                      setPathEndId(pathStartId);
                    }}
                    aria-label="Swap start and end notes"
                    className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 rotate-90" />
                  </button>
                </div>

                <div>
                  <label htmlFor="path-end" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    To
                  </label>
                  <select
                    id="path-end"
                    value={pathEndId}
                    onChange={(e) => setPathEndId(e.target.value)}
                    className="w-full rounded-md bg-slate-100 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2 py-1.5 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value="">Choose target note…</option>
                    {notes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Path result */}
              {pathStartId && pathEndId && pathStartId !== pathEndId && (
                <div className="pt-2">
                  {activePath ? (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-teal-700 dark:text-teal-300 tabular-nums">
                        {activePath.nodeIds.length - 1} hop{activePath.nodeIds.length - 1 === 1 ? '' : 's'} connecting them:
                      </div>
                      <ol className="space-y-1">
                        {activePath.nodeIds.map((id, idx) => (
                          <li key={id} className="flex flex-col">
                            <button
                              type="button"
                              onClick={() => onSelectNote(id)}
                              className="text-left text-xs px-2 py-1.5 rounded-md bg-teal-50/70 dark:bg-teal-500/10 text-slate-800 dark:text-slate-100 hover:bg-teal-100/70 dark:hover:bg-teal-500/20 truncate"
                            >
                              {idx + 1}. {noteTitleMap.get(id) ?? 'Note'}
                            </button>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-lg px-2.5 py-2">
                      No link chain connects these two notes yet. Try adding a <span className="font-mono">[[link]]</span> to bridge them.
                    </p>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
