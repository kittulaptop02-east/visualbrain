import { ArrowLeft, Eye, Link2, Pencil } from 'lucide-react';
import { ChangeEvent, Fragment, useMemo, useRef, useState } from 'react';
import { Note, PARA_FOLDER_META } from '../types';
import { formatShortDate } from '../utils/brainLogic';
import { NoteTypeLabel } from './NoteTypeIcon';

interface NoteEditorProps {
  note: Note;
  allNotes: Note[];
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onSelectNote: (id: string) => void;
  onCreateAndLink: (sourceId: string, newTitle: string) => void;
  onBack: () => void;
}

export function NoteEditor({
  note,
  allNotes,
  onUpdateNote,
  onSelectNote,
  onCreateAndLink,
  onBack,
}: NoteEditorProps) {
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [acQuery, setAcQuery] = useState<string | null>(null);
  const [acStartIdx, setAcStartIdx] = useState<number>(-1);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const acMatches = useMemo(() => {
    if (acQuery === null) return [];
    const q = acQuery.trim().toLowerCase();
    return allNotes
      .filter((n) => n.id !== note.id)
      .filter((n) => !q || n.title.toLowerCase().includes(q))
      .slice(0, 6);
  }, [acQuery, allNotes, note.id]);

  const handleBodyChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const cursor = e.target.selectionStart ?? val.length;
    onUpdateNote(note.id, { body: val });

    // Check if cursor is inside an unclosed [[...
    const beforeCursor = val.slice(0, cursor);
    const openIdx = beforeCursor.lastIndexOf('[[');
    if (openIdx !== -1) {
      const between = beforeCursor.slice(openIdx + 2);
      if (!between.includes(']]') && !between.includes('\n')) {
        setAcStartIdx(openIdx);
        setAcQuery(between);
        return;
      }
    }
    setAcQuery(null);
    setAcStartIdx(-1);
  };

  const insertAutocomplete = (title: string) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? note.body.length;
    if (acStartIdx < 0) return;
    const prefix = note.body.slice(0, acStartIdx);
    const suffix = note.body.slice(cursor);
    const nextBody = `${prefix}[[${title}]]${suffix}`;
    onUpdateNote(note.id, { body: nextBody });
    setAcQuery(null);
    setAcStartIdx(-1);
    setTimeout(() => {
      if (el) {
        const nextPos = acStartIdx + title.length + 4;
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
      }
    }, 0);
  };

  const renderPreview = () => {
    const titleMap = new Map(allNotes.map((n) => [n.title.trim().toLowerCase(), n]));
    const lines = note.body.split('\n');
    return (
      <div className="space-y-2.5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 max-w-2xl">
        {lines.map((line, i) => {
          if (!line.trim()) return <div key={i} className="h-2" />;
          if (line.startsWith('## ')) {
            return (
              <h3 key={i} className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 pt-3">
                {line.slice(3)}
              </h3>
            );
          }
          // Render [[links]] inline inside any line
          const parts = line.split(/(\[\[[^\]]+\]\])/g);
          return (
            <p key={i} className={line.trim().startsWith('- ') ? 'pl-4 relative before:content-["•"] before:absolute before:left-1 before:text-slate-400' : ''}>
              {parts.map((part, idx) => {
                const match = part.match(/^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/);
                if (!match) {
                  const text = idx === 0 ? part.replace(/^-\s+/, '') : part;
                  return <Fragment key={idx}>{text}</Fragment>;
                }
                const targetTitle = match[1].trim();
                const display = match[2]?.trim() || targetTitle;
                const found = titleMap.get(targetTitle.toLowerCase());
                if (found) {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSelectNote(found.id)}
                      className="text-teal-700 dark:text-teal-300 underline decoration-teal-500/40 underline-offset-2 hover:decoration-teal-500 font-medium"
                    >
                      {display}
                    </button>
                  );
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onCreateAndLink(note.id, targetTitle)}
                    className="text-amber-700 dark:text-amber-300 underline decoration-dashed underline-offset-2"
                    title="Click to create this note"
                  >
                    {display}
                  </button>
                );
              })}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#131820]">
      {/* Editor toolbar */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200/70 dark:border-[#222A36] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            /
          </span>
          <NoteTypeLabel type={note.type} />
          <span className="hidden sm:inline text-xs text-slate-400 dark:text-slate-500">
            · {PARA_FOLDER_META[note.folder].label} · Updated {formatShortDate(note.updatedAt)}
          </span>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#1A212C] rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'edit'
                ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Pencil className="w-3 h-3" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'preview'
                ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Eye className="w-3 h-3" />
            Preview
          </button>
        </div>
      </div>

      {/* Editor body */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-8">
        <div className="max-w-3xl mx-auto">
          <label htmlFor="note-editor-title" className="sr-only">
            Note title
          </label>
          <input
            id="note-editor-title"
            type="text"
            value={note.title}
            onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
            placeholder="Untitled note"
            className="w-full font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 bg-transparent border-none focus:outline-none mb-2"
          />

          {note.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 mb-6">
              {note.tags.map((t, i) => (
                <span key={t}>
                  {i > 0 && <span className="mr-2 opacity-40">·</span>}#{t}
                </span>
              ))}
            </div>
          )}

          {mode === 'edit' ? (
            <div className="relative">
              <label htmlFor="note-editor-body" className="sr-only">
                Note content
              </label>
              <textarea
                ref={textareaRef}
                id="note-editor-body"
                value={note.body}
                onChange={handleBodyChange}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && acQuery !== null) {
                    setAcQuery(null);
                  } else if (e.key === 'Enter' && acQuery !== null && acMatches.length > 0) {
                    e.preventDefault();
                    insertAutocomplete(acMatches[0].title);
                  }
                }}
                placeholder="Start writing… Type [[ to link to another note."
                className="w-full min-h-[420px] resize-none bg-transparent text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />

              {/* Live [[wiki-link]] autocomplete dropdown */}
              {acQuery !== null && (acMatches.length > 0 || acQuery.trim().length > 0) && (
                <div
                  role="listbox"
                  aria-label="Link suggestions"
                  className="mt-2 w-full max-w-sm rounded-lg border border-slate-200 dark:border-[#2A3342] bg-white dark:bg-[#171E27] shadow-lg overflow-hidden"
                >
                  <div className="px-3 py-1.5 text-[11px] font-medium text-slate-400 border-b border-slate-100 dark:border-[#222A36] flex items-center gap-1.5">
                    <Link2 className="w-3 h-3" />
                    Link to note (Enter to insert)
                  </div>
                  {acMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => insertAutocomplete(m.title)}
                      className="w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-teal-50 dark:hover:bg-teal-500/15 transition-colors"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                        {m.title}
                      </span>
                      <span className="text-slate-400 shrink-0">{m.type}</span>
                    </button>
                  ))}
                  {acQuery.trim() && acMatches.length === 0 && (
                    <button
                      type="button"
                      onClick={() => insertAutocomplete(acQuery.trim())}
                      className="w-full px-3 py-2 text-left text-xs text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/15"
                    >
                      Link new note “{acQuery.trim()}”
                    </button>
                  )}
                </div>
              )}

              <p className="mt-6 text-xs text-slate-400 dark:text-slate-500">
                Tip: Type <span className="font-mono">[[</span> to connect notes, or switch to Preview to click links. Changes save automatically.
              </p>
            </div>
          ) : (
            renderPreview()
          )}
        </div>
      </div>
    </div>
  );
}
