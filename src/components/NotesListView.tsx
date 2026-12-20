import { Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_NOTE_TYPES,
  NOTE_TYPE_META,
  Note,
  NoteType,
  PARA_FOLDER_META,
  ParaFolder,
} from '../types';
import { computeLinkIndex, formatShortDate, searchNotes } from '../utils/brainLogic';
import { NoteTypeLabel } from './NoteTypeIcon';

interface NotesListViewProps {
  notes: Note[];
  activeFolder: ParaFolder | 'all';
  activeTag: string | 'all';
  onClearTag: () => void;
  onClearFolder: () => void;
  onOpenNote: (id: string) => void;
  onFocusQuickCapture: () => void;
}

export function NotesListView({
  notes,
  activeFolder,
  activeTag,
  onClearTag,
  onClearFolder,
  onOpenNote,
  onFocusQuickCapture,
}: NotesListViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<NoteType | 'all'>('all');

  const { degree } = useMemo(() => computeLinkIndex(notes), [notes]);

  const filteredNotes = useMemo(() => {
    const base = searchNotes(notes, query);
    return base.filter((n) => {
      if (activeFolder !== 'all' && n.folder !== activeFolder) return false;
      if (activeTag !== 'all' && !n.tags.includes(activeTag)) return false;
      if (typeFilter !== 'all' && n.type !== typeFilter) return false;
      return true;
    });
  }, [notes, query, activeFolder, activeTag, typeFilter]);

  const heading =
    activeFolder === 'all' ? 'All Notes' : PARA_FOLDER_META[activeFolder].label;
  const subheading =
    activeFolder === 'all'
      ? 'Browse, search, and filter every note in your second brain.'
      : PARA_FOLDER_META[activeFolder].description;

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-5 sm:px-8 py-6">
      <div className="max-w-5xl w-full mx-auto space-y-5">
        {/* Heading */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {heading}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {subheading}
              {activeTag !== 'all' && (
                <>
                  {' '}
                  · Tagged <span className="font-mono text-teal-700 dark:text-teal-300">#{activeTag}</span>
                </>
              )}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'}
          </span>
        </div>

        {/* Search + type filter row */}
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="notes-list-search" className="sr-only">
              Search notes
            </label>
            <input
              id="notes-list-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, body, or tag…"
              className="w-full rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#232A36] pl-9 pr-8 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/60 dark:bg-[#161C26] rounded-lg">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                typeFilter === 'all'
                  ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All
            </button>
            {ALL_NOTE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {NOTE_TYPE_META[t].label}
              </button>
            ))}
          </div>
        </div>

        {/* Active filter reset hints */}
        {(activeTag !== 'all' || activeFolder !== 'all') && (
          <div className="flex items-center gap-3 text-xs">
            {activeFolder !== 'all' && (
              <button
                type="button"
                onClick={onClearFolder}
                className="text-teal-700 dark:text-teal-300 hover:underline"
              >
                Show all folders
              </button>
            )}
            {activeTag !== 'all' && (
              <button
                type="button"
                onClick={onClearTag}
                className="text-teal-700 dark:text-teal-300 hover:underline"
              >
                Clear tag #{activeTag}
              </button>
            )}
          </div>
        )}

        {/* Notes Grid or Empty State */}
        {filteredNotes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#2A3342] bg-white/60 dark:bg-[#131820]/60 py-14 px-6 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              No notes here yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Capture a quick idea above or adjust your active filters to see existing notes.
            </p>
            <button
              type="button"
              onClick={onFocusQuickCapture}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Capture your first note
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredNotes.map((note) => {
              const linkCount = degree.get(note.id) ?? 0;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote(note.id)}
                  className="text-left rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/50 dark:hover:border-teal-500/40 p-4 transition-colors flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <NoteTypeLabel type={note.type} />
                    <span className="tabular-nums whitespace-nowrap">
                      {PARA_FOLDER_META[note.folder].label} · {formatShortDate(note.updatedAt)}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
                    {note.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2.4rem]">
                    {note.body.replace(/\[\[([^\]]+)\]\]/g, '$1') || 'Empty note — click to add details.'}
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                    <span className="truncate">
                      {note.tags.length > 0 ? note.tags.map((t) => `#${t}`).join(' ') : 'No tags'}
                    </span>
                    <span className="whitespace-nowrap shrink-0">
                      {linkCount} {linkCount === 1 ? 'link' : 'links'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
