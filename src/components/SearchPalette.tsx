import { Activity, BookText, Brain, CheckSquare, Eye, LayoutGrid, Network, Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MentalModelCard, NOTE_TYPE_META, Note, PARA_FOLDER_META, ViewMode, VisionCard } from '../types';
import { searchNotes } from '../utils/brainLogic';
import { NoteTypeIcon } from './NoteTypeIcon';

interface SearchPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  notes: Note[];
  mentalModels?: MentalModelCard[];
  visionCards?: VisionCard[];
  onSelectNote: (id: string) => void;
  onNavigate: (view: ViewMode) => void;
  onCreateNoteWithTitle: (title: string) => void;
}

export function SearchPalette({
  isOpen,
  onClose,
  notes,
  mentalModels = [],
  visionCards = [],
  onSelectNote,
  onNavigate,
  onCreateNoteWithTitle,
}: SearchPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const matches = useMemo(() => searchNotes(notes, query).slice(0, 8), [notes, query]);

  const modelMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return mentalModels
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.body.toLowerCase().includes(q) ||
          m.sourceLabel.toLowerCase().includes(q) ||
          m.tags.some((t) => t.includes(q))
      )
      .slice(0, 3);
  }, [mentalModels, query]);

  const visionMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return visionCards
      .filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.affirmation.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [visionCards, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search notes"
    >
      <button
        type="button"
        aria-label="Close search"
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-xl rounded-2xl bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200/80 dark:border-[#222A36]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter') {
                e.preventDefault();
                if (matches.length > 0) {
                  onSelectNote(matches[0].id);
                  onClose();
                } else if (query.trim()) {
                  onCreateNoteWithTitle(query.trim());
                  onClose();
                }
              }
            }}
            placeholder="Search titles, content, or tags…"
            aria-label="Search query"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search palette"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {/* Quick jumps when empty */}
          {!query.trim() && (
            <div className="mb-2 pb-2 border-b border-slate-100 dark:border-[#1E2632]">
              <div className="px-2 py-1 text-[11px] font-medium text-slate-400">Quick switch</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('graph');
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#1A212C] hover:bg-teal-50 dark:hover:bg-teal-500/15"
                >
                  <Network className="w-3.5 h-3.5" />
                  Graph
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('canvas');
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#1A212C] hover:bg-teal-50 dark:hover:bg-teal-500/15"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Canvas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('tasks');
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#1A212C] hover:bg-teal-50 dark:hover:bg-teal-500/15"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  Tasks
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('journal');
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#1A212C] hover:bg-teal-50 dark:hover:bg-teal-500/15"
                >
                  <BookText className="w-3.5 h-3.5" />
                  Journal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('consistency');
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#1A212C] hover:bg-teal-50 dark:hover:bg-teal-500/15"
                >
                  <Activity className="w-3.5 h-3.5" />
                  Habits
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('vision');
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#1A212C] hover:bg-teal-50 dark:hover:bg-teal-500/15"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Vision
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('models');
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#1A212C] hover:bg-teal-50 dark:hover:bg-teal-500/15 sm:col-span-2"
                >
                  <Brain className="w-3.5 h-3.5" />
                  Mental Models
                </button>
              </div>
            </div>
          )}

          {modelMatches.length > 0 && (
            <div className="mb-2 pb-2 border-b border-slate-100 dark:border-[#1E2632]">
              <div className="px-2 py-1 text-[11px] font-medium text-slate-400">Mental Models &amp; Quotes</div>
              <ul className="space-y-0.5">
                {modelMatches.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('models');
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                    >
                      <Brain className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {m.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {m.sourceLabel || m.kind}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {visionMatches.length > 0 && (
            <div className="mb-2 pb-2 border-b border-slate-100 dark:border-[#1E2632]">
              <div className="px-2 py-1 text-[11px] font-medium text-slate-400">Vision Board</div>
              <ul className="space-y-0.5">
                {visionMatches.map((v) => (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('vision');
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                    >
                      <Eye className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {v.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {v.category} · {v.affirmation}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {matches.length > 0 ? (
            <ul className="space-y-0.5">
              {matches.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectNote(note.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-[#1A212C] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={NOTE_TYPE_META[note.type].textClass}>
                        <NoteTypeIcon type={note.type} className="w-4 h-4 shrink-0" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {note.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {PARA_FOLDER_META[note.folder].label}
                          {note.tags.length > 0 ? ` · ${note.tags.map((t) => `#${t}`).join(' ')}` : ''}
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : modelMatches.length === 0 && visionMatches.length === 0 ? (
            <div className="p-4 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No notes match “{query}”.
              </p>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateNoteWithTitle(query.trim());
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create “{query.trim()}”
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
