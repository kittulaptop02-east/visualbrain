import { ArrowRight, Maximize2, Move, Plus, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { PointerEvent, useRef, useState } from 'react';
import { CanvasArrow, CanvasCluster, NOTE_TYPE_META, Note } from '../types';
import { NoteTypeLabel } from './NoteTypeIcon';

interface CanvasViewProps {
  notes: Note[];
  clusters: CanvasCluster[];
  arrows: CanvasArrow[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onOpenNoteInEditor: (id: string) => void;
  onMoveNote: (id: string, x: number, y: number) => void;
  onAddCluster: (cluster: CanvasCluster) => void;
  onUpdateCluster: (id: string, patch: Partial<CanvasCluster>) => void;
  onDeleteCluster: (id: string) => void;
  onAddArrow: (fromNoteId: string, toNoteId: string, label?: string) => void;
  onDeleteArrow: (id: string) => void;
}

const CLUSTER_COLORS: Record<CanvasCluster['color'], string> = {
  teal: 'bg-teal-500/[0.06] border-teal-500/35 text-teal-800 dark:text-teal-200',
  indigo: 'bg-indigo-500/[0.06] border-indigo-500/35 text-indigo-800 dark:text-indigo-200',
  amber: 'bg-amber-500/[0.06] border-amber-500/35 text-amber-800 dark:text-amber-200',
  rose: 'bg-rose-500/[0.06] border-rose-500/35 text-rose-800 dark:text-rose-200',
  emerald: 'bg-emerald-500/[0.06] border-emerald-500/35 text-emerald-800 dark:text-emerald-200',
  slate: 'bg-slate-500/[0.06] border-slate-400/40 text-slate-700 dark:text-slate-200',
};

const CLUSTER_PALETTE_ORDER: CanvasCluster['color'][] = ['teal', 'indigo', 'amber', 'rose', 'emerald', 'slate'];

const CARD_W = 212;
const CARD_H = 98;

export function CanvasView({
  notes,
  clusters,
  arrows,
  activeNoteId,
  onSelectNote,
  onOpenNoteInEditor,
  onMoveNote,
  onAddCluster,
  onUpdateCluster,
  onDeleteCluster,
  onAddArrow,
  onDeleteArrow,
}: CanvasViewProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);

  const [tool, setTool] = useState<'select' | 'arrow'>('select');
  const [arrowSourceId, setArrowSourceId] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 16, y: 12 });
  const [zoom, setZoom] = useState(0.64);

  const dragRef = useRef<{
    kind: 'note' | 'cluster' | 'pan';
    id?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const getNotePos = (note: Note, index: number) => ({
    x: note.canvasX ?? 120 + (index % 4) * 260,
    y: note.canvasY ?? 120 + Math.floor(index / 4) * 160,
  });

  const handleBoardPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.canvasBg) return;
    if (tool === 'arrow') {
      setArrowSourceId(null);
      return;
    }
    dragRef.current = {
      kind: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleNotePointerDown = (e: PointerEvent<HTMLDivElement>, note: Note, idx: number) => {
    e.stopPropagation();
    if (tool === 'arrow') {
      if (!arrowSourceId) {
        setArrowSourceId(note.id);
      } else if (arrowSourceId !== note.id) {
        onAddArrow(arrowSourceId, note.id);
        setArrowSourceId(null);
      } else {
        setArrowSourceId(null);
      }
      return;
    }

    onSelectNote(note.id);
    const pos = getNotePos(note, idx);
    dragRef.current = {
      kind: 'note',
      id: note.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    boardRef.current?.setPointerCapture(e.pointerId);
  };

  const handleClusterPointerDown = (e: PointerEvent<HTMLDivElement>, cluster: CanvasCluster) => {
    e.stopPropagation();
    if (tool === 'arrow') return;
    dragRef.current = {
      kind: 'cluster',
      id: cluster.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: cluster.x,
      origY: cluster.y,
    };
    boardRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (drag.kind === 'pan') {
      setPan({ x: drag.origX + dx, y: drag.origY + dy });
    } else if (drag.kind === 'note' && drag.id) {
      onMoveNote(
        drag.id,
        Math.max(20, Math.round(drag.origX + dx / zoom)),
        Math.max(20, Math.round(drag.origY + dy / zoom))
      );
    } else if (drag.kind === 'cluster' && drag.id) {
      onUpdateCluster(drag.id, {
        x: Math.max(0, Math.round(drag.origX + dx / zoom)),
        y: Math.max(0, Math.round(drag.origY + dy / zoom)),
      });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleAddCluster = () => {
    const color = CLUSTER_PALETTE_ORDER[clusters.length % CLUSTER_PALETTE_ORDER.length];
    onAddCluster({
      id: `c-${Date.now()}`,
      label: `Cluster ${clusters.length + 1}`,
      x: Math.round((-pan.x + 120) / zoom),
      y: Math.round((-pan.y + 100) / zoom),
      width: 360,
      height: 240,
      color,
    });
  };

  const notePositionMap = new Map(
    notes.map((n, idx) => [n.id, getNotePos(n, idx)])
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Canvas Toolbar */}
      <div className="px-4 py-2.5 border-b border-slate-200/70 dark:border-[#222A36] bg-white/70 dark:bg-[#11161D]/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mr-1 whitespace-nowrap">
            Canvas whiteboard
          </h1>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#1A212C]">
            <button
              type="button"
              onClick={() => {
                setTool('select');
                setArrowSourceId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tool === 'select'
                  ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              Drag
            </button>
            <button
              type="button"
              onClick={() => {
                setTool('arrow');
                setArrowSourceId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tool === 'arrow'
                  ? 'bg-white dark:bg-[#11161D] text-teal-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <ArrowRight className="w-3.5 h-3.5" />
              Draw arrow
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddCluster}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A212C] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New cluster
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tool === 'arrow' && (
            <span className="text-xs font-medium text-teal-700 dark:text-teal-300">
              {arrowSourceId ? 'Now click target note' : 'Click starting note'}
            </span>
          )}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.12).toFixed(2))))}
              aria-label="Zoom in canvas"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.12).toFixed(2))))}
              aria-label="Zoom out canvas"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPan({ x: 16, y: 12 });
                setZoom(0.64);
              }}
              aria-label="Reset canvas view"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Freeform infinite surface */}
      <div
        ref={boardRef}
        data-testid="canvas-board"
        data-canvas-bg="true"
        onPointerDown={handleBoardPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex-1 min-h-0 overflow-hidden canvas-grid bg-[#F6F7F9] dark:bg-[#0C0F14] select-none touch-none ${
          tool === 'arrow' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        <div
          data-canvas-bg="true"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute inset-0"
        >
          {/* Labeled Clusters */}
          {clusters.map((cluster) => (
            <div
              key={cluster.id}
              onPointerDown={(e) => handleClusterPointerDown(e, cluster)}
              style={{
                transform: `translate(${cluster.x}px, ${cluster.y}px)`,
                width: cluster.width,
                height: cluster.height,
              }}
              className={`absolute top-0 left-0 rounded-2xl border border-dashed p-3 ${CLUSTER_COLORS[cluster.color]}`}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={cluster.label}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => onUpdateCluster(cluster.id, { label: e.target.value })}
                  aria-label="Cluster label"
                  className="bg-transparent text-xs font-semibold focus:outline-none focus:underline flex-1 min-w-0"
                />
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onDeleteCluster(cluster.id)}
                  aria-label={`Delete cluster ${cluster.label}`}
                  className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}

          {/* Arrows SVG Layer */}
          <svg
            width={2200}
            height={1400}
            className="absolute top-0 left-0 pointer-events-none overflow-visible"
          >
            <defs>
              <marker
                id="canvas-arrow-head"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="currentColor" />
              </marker>
            </defs>
            {arrows.map((arrow) => {
              const a = notePositionMap.get(arrow.fromNoteId);
              const b = notePositionMap.get(arrow.toNoteId);
              if (!a || !b) return null;
              const x1 = a.x + CARD_W / 2;
              const y1 = a.y + CARD_H / 2;
              const x2 = b.x + CARD_W / 2;
              const y2 = b.y + CARD_H / 2;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              return (
                <g
                  key={arrow.id}
                  className="text-slate-500/75 dark:text-slate-400/75"
                >
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="currentColor"
                    strokeWidth="2"
                    markerEnd="url(#canvas-arrow-head)"
                  />
                  {/* Click target to delete arrow */}
                  <g
                    className="pointer-events-auto cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteArrow(arrow.id);
                    }}
                  >
                    <title>Click to remove arrow</title>
                    <circle cx={mx} cy={my} r="10" fill="transparent" />
                    {arrow.label && (
                      <text
                        x={mx}
                        y={my - 6}
                        textAnchor="middle"
                        fontSize="11"
                        fill="currentColor"
                        className="font-medium"
                      >
                        {arrow.label}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Draggable Note Cards */}
          {notes.map((note, idx) => {
            const pos = getNotePos(note, idx);
            const isSelected = note.id === activeNoteId;
            const isArrowSrc = note.id === arrowSourceId;
            return (
              <div
                key={note.id}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => handleNotePointerDown(e, note, idx)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onOpenNoteInEditor(note.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onOpenNoteInEditor(note.id);
                }}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  width: CARD_W,
                  minHeight: CARD_H,
                }}
                className={`absolute top-0 left-0 rounded-xl bg-white dark:bg-[#131820] border p-3 shadow-sm transition-shadow cursor-grab active:cursor-grabbing ${
                  isArrowSrc
                    ? 'border-teal-500 ring-2 ring-teal-500/30'
                    : isSelected
                      ? 'border-teal-500/80 shadow-md'
                      : 'border-slate-200 dark:border-[#252E3C] hover:border-slate-300 dark:hover:border-[#344154]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <NoteTypeLabel type={note.type} />
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: NOTE_TYPE_META[note.type].color }}
                    aria-hidden="true"
                  />
                </div>
                <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                  {note.title}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {note.body.replace(/\[\[([^\]]+)\]\]/g, '$1') || 'Empty note'}
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom hint */}
        <div className="pointer-events-none absolute bottom-3 right-4 bg-white/85 dark:bg-[#11161D]/85 backdrop-blur-sm border border-slate-200/70 dark:border-[#222A36] rounded-lg px-2.5 py-1.5 text-xs text-slate-500 dark:text-slate-400">
          Drag cards or clusters · Double-click card to edit · Click arrow midpoint to remove
        </div>
      </div>
    </div>
  );
}
