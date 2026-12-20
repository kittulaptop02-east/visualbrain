import { ChevronDown, ChevronUp, Menu, PanelRight, Plus } from 'lucide-react';
import { FormEvent, RefObject, useState } from 'react';
import { ALL_NOTE_TYPES, NOTE_TYPE_META, NoteType } from '../types';
import { parseQuickCaptureTags } from '../utils/brainLogic';

interface QuickCaptureBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  onCapture: (payload: { title: string; body: string; tags: string[]; type: NoteType }) => void;
  onOpenMobileMenu: () => void;
  onToggleRightPanel: () => void;
  showRightPanelToggle: boolean;
}

export function QuickCaptureBar({
  inputRef,
  onCapture,
  onOpenMobileMenu,
  onToggleRightPanel,
  showRightPanelToggle,
}: QuickCaptureBarProps) {
  const [title, setTitle] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<NoteType>('idea');
  const [expanded, setExpanded] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      inputRef.current?.focus();
      return;
    }
    onCapture({
      title: cleanTitle,
      body: body.trim(),
      tags: parseQuickCaptureTags(tagsRaw),
      type,
    });
    setTitle('');
    setTagsRaw('');
    setBody('');
    setExpanded(false);
  };

  return (
    <header className="bg-white dark:bg-[#11161D] border-b border-slate-200/80 dark:border-[#222A36] shrink-0">
      <form onSubmit={handleSubmit} className="px-3 sm:px-4 py-2.5 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C] shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Always-visible quick capture title input */}
          <div className="flex-1 flex items-center gap-2 min-w-0 bg-slate-100/80 dark:bg-[#1A212C] border border-transparent focus-within:border-teal-500/60 focus-within:bg-white dark:focus-within:bg-[#151B24] rounded-lg px-2.5 transition-colors">
            <label htmlFor="quick-capture-title" className="sr-only">
              Quick capture note title
            </label>
            <input
              ref={inputRef}
              id="quick-capture-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Capture an idea to Inbox… (⌘N)"
              className="flex-1 min-w-0 bg-transparent py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
            />
            <label htmlFor="quick-capture-tags" className="sr-only">
              Optional tags
            </label>
            <input
              id="quick-capture-tags"
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="#tags"
              className="hidden md:block w-28 bg-transparent py-2 text-xs font-mono text-slate-600 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500 border-l border-slate-200 dark:border-[#2A3342] pl-2.5 focus:outline-none"
            />
            <label htmlFor="quick-capture-type" className="sr-only">
              Note type
            </label>
            <select
              id="quick-capture-type"
              value={type}
              onChange={(e) => setType(e.target.value as NoteType)}
              aria-label="Quick capture note type"
              className="hidden sm:block bg-transparent py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-[#2A3342] pl-2 focus:outline-none cursor-pointer"
            >
              {ALL_NOTE_TYPES.map((t) => (
                <option key={t} value={t} className="bg-white dark:bg-[#151B24] text-slate-900 dark:text-slate-100">
                  {NOTE_TYPE_META[t].label}
                </option>
              ))}
            </select>
          </div>

          {/* Expand optional body/tags */}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Hide extra capture fields' : 'Add body or tags'}
            className="hidden sm:inline-flex items-center justify-center p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C] transition-colors shrink-0"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {/* Submit */}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Capture</span>
          </button>

          {/* Mobile/tablet inspector toggle */}
          {showRightPanelToggle && (
            <button
              type="button"
              onClick={onToggleRightPanel}
              aria-label="Toggle note details panel"
              className="xl:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C] shrink-0"
            >
              <PanelRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Optional expanded quick capture details */}
        {expanded && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1 sm:pl-0">
            <label htmlFor="quick-capture-body" className="sr-only">
              Optional note body
            </label>
            <textarea
              id="quick-capture-body"
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Optional note body — type [[Note Title]] to link right away…"
              className="flex-1 resize-none rounded-lg bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/80 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-500/60"
            />
            <div className="flex sm:hidden gap-2">
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="#tags"
                aria-label="Tags"
                className="flex-1 rounded-lg bg-slate-100/80 dark:bg-[#1A212C] px-3 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-300"
              />
              <select
                value={type}
                onChange={(e) => setType(e.target.value as NoteType)}
                aria-label="Note type"
                className="rounded-lg bg-slate-100/80 dark:bg-[#1A212C] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300"
              >
                {ALL_NOTE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {NOTE_TYPE_META[t].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </form>
    </header>
  );
}
