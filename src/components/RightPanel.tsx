import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  Link2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_NOTE_TYPES,
  ALL_PARA_FOLDERS,
  NOTE_TYPE_META,
  Note,
  NoteType,
  PARA_FOLDER_META,
  ParaFolder,
} from '../types';
import {
  formatShortDate,
  getBacklinks,
  getOutgoingLinks,
  getUnlinkedMentions,
} from '../utils/brainLogic';
import { NoteTypeIcon } from './NoteTypeIcon';
import { LocalMiniGraph } from './LocalMiniGraph';

interface RightPanelProps {
  note: Note | null;
  allNotes: Note[];
  onSelectNote: (id: string) => void;
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onLinkNotes: (sourceId: string, targetTitle: string) => void;
  onCreateAndLink: (sourceId: string, newTitle: string) => void;
  onExportNoteMarkdown: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  isDark: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export function RightPanel({
  note,
  allNotes,
  onSelectNote,
  onUpdateNote,
  onLinkNotes,
  onCreateAndLink,
  onExportNoteMarkdown,
  onDeleteNote,
  isDark,
  isOpenMobile,
  onCloseMobile,
}: RightPanelProps) {
  const [linkQuery, setLinkQuery] = useState('');
  const [tagDraft, setTagDraft] = useState('');

  const outgoing = useMemo(
    () => (note ? getOutgoingLinks(note, allNotes) : { linked: [], unresolved: [] }),
    [note, allNotes]
  );
  const backlinks = useMemo(
    () => (note ? getBacklinks(note, allNotes) : []),
    [note, allNotes]
  );
  const mentions = useMemo(
    () => (note ? getUnlinkedMentions(note, allNotes) : []),
    [note, allNotes]
  );

  const linkCandidates = useMemo(() => {
    if (!note) return [];
    const linkedIds = new Set(outgoing.linked.map((n) => n.id));
    const q = linkQuery.trim().toLowerCase();
    return allNotes
      .filter((n) => n.id !== note.id && !linkedIds.has(n.id))
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.tags.some((t) => t.includes(q)))
      .slice(0, 6);
  }, [allNotes, note, outgoing.linked, linkQuery]);

  const handleAddTag = () => {
    if (!note) return;
    const cleaned = tagDraft.replace(/^#+/, '').trim().toLowerCase().replace(/\s+/g, '-');
    if (!cleaned || note.tags.includes(cleaned)) {
      setTagDraft('');
      return;
    }
    onUpdateNote(note.id, { tags: [...note.tags, cleaned] });
    setTagDraft('');
  };

  const handleRemoveTag = (tag: string) => {
    if (!note) return;
    onUpdateNote(note.id, { tags: note.tags.filter((t) => t !== tag) });
  };

  const panelBody = (
    <div className="flex flex-col h-full bg-white dark:bg-[#11161D] border-l border-slate-200/80 dark:border-[#222A36] text-slate-800 dark:text-slate-200">
      <div className="flex items-center justify-between px-4 h-14 border-b border-slate-200/70 dark:border-[#222A36] shrink-0">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Note details
        </h2>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close note details panel"
          className="xl:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!note ? (
        <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Select any note from the graph, canvas, or list to inspect its metadata, backlinks, and connections.
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          {/* Active note summary */}
          <div>
            <button
              type="button"
              onClick={() => onSelectNote(note.id)}
              className="text-left font-display text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
            >
              {note.title}
            </button>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Created {formatShortDate(note.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {formatShortDate(note.updatedAt)}</span>
            </div>
          </div>

          {/* Type & PARA Folder */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="detail-type"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Type
              </label>
              <select
                id="detail-type"
                value={note.type}
                onChange={(e) => onUpdateNote(note.id, { type: e.target.value as NoteType })}
                className="w-full rounded-lg bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {ALL_NOTE_TYPES.map((t) => (
                  <option key={t} value={t} className="bg-white dark:bg-[#151B24]">
                    {NOTE_TYPE_META[t].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="detail-folder"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Folder
              </label>
              <select
                id="detail-folder"
                value={note.folder}
                onChange={(e) => onUpdateNote(note.id, { folder: e.target.value as ParaFolder })}
                className="w-full rounded-lg bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {ALL_PARA_FOLDERS.map((f) => (
                  <option key={f} value={f} className="bg-white dark:bg-[#151B24]">
                    {PARA_FOLDER_META[f].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Tags</div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-2">
              {note.tags.length === 0 ? (
                <span className="text-xs text-slate-400 dark:text-slate-500">No tags yet</span>
              ) : (
                note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 text-xs font-mono text-slate-600 dark:text-slate-300"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
            <div className="flex gap-1.5">
              <label htmlFor="add-tag-input" className="sr-only">
                Add tag
              </label>
              <input
                id="add-tag-input"
                type="text"
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add tag…"
                className="flex-1 min-w-0 rounded-lg bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={handleAddTag}
                aria-label="Add tag to note"
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1A212C] hover:bg-slate-200 dark:hover:bg-[#242D3C] text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Add
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-slate-200/70 dark:border-[#222A36]" />

          {/* Inline Local Graph Widget */}
          <LocalMiniGraph
            centerNote={note}
            allNotes={allNotes}
            onSelectNote={(id) => {
              onSelectNote(id);
              onCloseMobile();
            }}
            isDark={isDark}
          />

          {/* Link to... picker */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Link to…</span>
            </div>
            <input
              type="text"
              value={linkQuery}
              onChange={(e) => setLinkQuery(e.target.value)}
              placeholder="Find note to connect…"
              aria-label="Search note to link"
              className="w-full rounded-lg bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 mb-2"
            />
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {linkCandidates.map((cand) => (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => {
                    onLinkNotes(note.id, cand.title);
                    setLinkQuery('');
                  }}
                  className="w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left text-xs rounded-md hover:bg-slate-100 dark:hover:bg-[#1A212C] transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={NOTE_TYPE_META[cand.type].textClass}>
                      <NoteTypeIcon type={cand.type} className="w-3.5 h-3.5 shrink-0" />
                    </span>
                    <span className="truncate text-slate-700 dark:text-slate-200">{cand.title}</span>
                  </span>
                  <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
              {linkQuery.trim() && linkCandidates.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateAndLink(note.id, linkQuery.trim());
                    setLinkQuery('');
                  }}
                  className="w-full flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 rounded-md"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Create & link “{linkQuery.trim()}”</span>
                </button>
              )}
            </div>
          </div>

          {/* Backlinks */}
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Backlinks
              </span>
              <span className="font-mono tabular-nums">{backlinks.length}</span>
            </div>
            {backlinks.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500">
                No notes link here yet. Reference <span className="font-mono">[[{note.title}]]</span> in another note.
              </p>
            ) : (
              <ul className="space-y-1">
                {backlinks.map((b) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectNote(b.id);
                        onCloseMobile();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-left text-xs rounded-md hover:bg-slate-100 dark:hover:bg-[#1A212C] transition-colors"
                    >
                      <span className={NOTE_TYPE_META[b.type].textClass}>
                        <NoteTypeIcon type={b.type} className="w-3.5 h-3.5 shrink-0" />
                      </span>
                      <span className="truncate text-slate-700 dark:text-slate-200">{b.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Outgoing links */}
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              <span className="inline-flex items-center gap-1.5">
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                Outgoing links
              </span>
              <span className="font-mono tabular-nums">{outgoing.linked.length}</span>
            </div>
            {outgoing.linked.length === 0 && outgoing.unresolved.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500">No outgoing links yet.</p>
            ) : (
              <ul className="space-y-1">
                {outgoing.linked.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectNote(o.id);
                        onCloseMobile();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-left text-xs rounded-md hover:bg-slate-100 dark:hover:bg-[#1A212C] transition-colors"
                    >
                      <span className={NOTE_TYPE_META[o.type].textClass}>
                        <NoteTypeIcon type={o.type} className="w-3.5 h-3.5 shrink-0" />
                      </span>
                      <span className="truncate text-slate-700 dark:text-slate-200">{o.title}</span>
                    </button>
                  </li>
                ))}
                {outgoing.unresolved.map((title) => (
                  <li key={title}>
                    <button
                      type="button"
                      onClick={() => onCreateAndLink(note.id, title)}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left text-xs rounded-md text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                    >
                      <span className="truncate">Create “{title}”</span>
                      <Plus className="w-3 h-3 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Unlinked mentions */}
          {mentions.length > 0 && (
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Unlinked mentions
              </div>
              <ul className="space-y-1">
                {mentions.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-slate-50 dark:bg-[#171E27]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectNote(m.id)}
                      className="text-xs text-slate-700 dark:text-slate-200 truncate hover:underline"
                    >
                      {m.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onLinkNotes(m.id, note.title)}
                      className="text-[11px] font-medium text-teal-700 dark:text-teal-300 hover:underline shrink-0"
                    >
                      Link
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200/70 dark:border-[#222A36] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onExportNoteMarkdown(note)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Export .md</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteNote(note)}
              aria-label={`Delete '${note.title}'`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop right rail */}
      <aside className="hidden xl:block w-72 shrink-0 h-full">{panelBody}</aside>

      {/* Mobile / tablet slide-over */}
      {isOpenMobile && (
        <div className="xl:hidden fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close note details backdrop"
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-80 max-w-[88vw] h-full shadow-xl">{panelBody}</div>
        </div>
      )}
    </>
  );
}
