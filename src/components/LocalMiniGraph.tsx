import { useMemo } from 'react';
import { NOTE_TYPE_META, Note } from '../types';
import { getLocalNeighborhood } from '../utils/brainLogic';

interface LocalMiniGraphProps {
  centerNote: Note;
  allNotes: Note[];
  onSelectNote: (id: string) => void;
  isDark: boolean;
}

/**
 * Compact radial SVG local neighborhood widget rendered inside the Note Details rail.
 * Shows the active note centered with direct 1-hop neighbors around it.
 */
export function LocalMiniGraph({
  centerNote,
  allNotes,
  onSelectNote,
  isDark,
}: LocalMiniGraphProps) {
  const neighbors = useMemo(() => {
    const { nodeIds } = getLocalNeighborhood(allNotes, centerNote.id, 1);
    return allNotes.filter((n) => n.id !== centerNote.id && nodeIds.has(n.id));
  }, [allNotes, centerNote.id]);

  const width = 268;
  const height = 176;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(58, 42 + Math.min(neighbors.length, 6) * 2.5);

  const placed = neighbors.slice(0, 8).map((n, i, arr) => {
    const angle = (i / Math.max(1, arr.length)) * Math.PI * 2 - Math.PI / 2;
    return {
      note: n,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  });

  return (
    <div>
      <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
        <span>Local graph</span>
        <span className="font-mono tabular-nums text-[11px]">
          {neighbors.length} {neighbors.length === 1 ? 'neighbor' : 'neighbors'}
        </span>
      </div>
      <div className="rounded-xl border border-slate-200/80 dark:border-[#222A36] bg-slate-50/70 dark:bg-[#0D1219] overflow-hidden">
        {neighbors.length === 0 ? (
          <div className="py-6 px-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
            No direct links yet. Connect a note above to see its local cluster.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Local neighborhood graph for ${centerNote.title}`}
            className="w-full h-44 block"
          >
            {/* Spoke edges */}
            {placed.map(({ note, x, y }) => (
              <line
                key={`e-${note.id}`}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke={isDark ? 'rgba(148,163,184,0.32)' : 'rgba(100,116,139,0.28)'}
                strokeWidth="1.25"
              />
            ))}

            {/* Neighbor nodes */}
            {placed.map(({ note, x, y }) => {
              const color = isDark
                ? NOTE_TYPE_META[note.type].darkColor
                : NOTE_TYPE_META[note.type].color;
              const short =
                note.title.length > 13 ? `${note.title.slice(0, 12)}…` : note.title;
              const isSide = Math.abs(y - cy) < 16;
              const textY = isSide ? y + 16 : y > cy ? y + 16 : y - 10;
              return (
                <g
                  key={note.id}
                  onClick={() => onSelectNote(note.id)}
                  className="cursor-pointer"
                >
                  <title>{note.title}</title>
                  <circle
                    cx={x}
                    cy={y}
                    r="6"
                    fill={color}
                    stroke={isDark ? '#0D1219' : '#F8FAFC'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y={textY}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill={isDark ? '#CBD5E1' : '#334155'}
                  >
                    {short}
                  </text>
                </g>
              );
            })}

            {/* Center active node */}
            <circle
              cx={cx}
              cy={cy}
              r="11"
              fill="none"
              stroke={isDark ? '#2DD4BF' : '#0D9488'}
              strokeWidth="1.5"
              strokeOpacity="0.65"
            />
            <circle
              cx={cx}
              cy={cy}
              r="7.5"
              fill={
                isDark
                  ? NOTE_TYPE_META[centerNote.type].darkColor
                  : NOTE_TYPE_META[centerNote.type].color
              }
              stroke={isDark ? '#0D1219' : '#FFFFFF'}
              strokeWidth="2"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
