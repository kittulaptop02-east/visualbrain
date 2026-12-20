import { Calendar, Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Note } from '../types';
import {
  createDailyJournalNote,
  findJournalEntryByDate,
  formatJournalLongDate,
  getJournalDateKey,
  getJournalEntryDates,
  parseJournalSections,
  serializeJournalSections,
  shiftJournalDateKey,
} from '../utils/brainLogic';

interface DailyJournalViewProps {
  notes: Note[];
  initialDateKey?: string | null;
  onEnsureJournalNote: (dateKey: string, note: Note) => void;
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onSelectNote: (id: string) => void;
  onOpenInEditor: (id: string) => void;
}

export function DailyJournalView({
  notes,
  initialDateKey,
  onEnsureJournalNote,
  onUpdateNote,
  onSelectNote,
  onOpenInEditor,
}: DailyJournalViewProps) {
  const todayKey = getJournalDateKey();
  const [dateKey, setDateKey] = useState(initialDateKey || todayKey);
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    if (initialDateKey) {
      setDateKey(initialDateKey);
    }
  }, [initialDateKey]);

  const entry = useMemo(() => findJournalEntryByDate(notes, dateKey), [notes, dateKey]);
  const allJournalDates = useMemo(() => getJournalEntryDates(notes), [notes]);

  // Automatically generate a daily entry template when entering a date without one
  useEffect(() => {
    if (!entry) {
      const created = createDailyJournalNote(dateKey);
      onEnsureJournalNote(dateKey, created);
    } else {
      onSelectNote(entry.id);
    }
  }, [dateKey, entry?.id]);

  const activeNote = entry;
  const sections = useMemo(
    () => parseJournalSections(activeNote?.body ?? ''),
    [activeNote?.body]
  );

  const commitSections = (next: typeof sections) => {
    if (!activeNote) return;
    onUpdateNote(activeNote.id, { body: serializeJournalSections(next) });
  };

  const completedTasks = sections.tasks.filter((t) => t.done && t.text.trim()).length;
  const totalTasks = sections.tasks.filter((t) => t.text.trim()).length;

  const updateGratitude = (idx: number, value: string) => {
    const next = [...sections.gratitude];
    next[idx] = value;
    commitSections({ ...sections, gratitude: next });
  };

  const updateHighlight = (idx: number, value: string) => {
    const next = [...sections.highlights];
    next[idx] = value;
    commitSections({ ...sections, highlights: next });
  };

  const toggleTask = (idx: number) => {
    const next = sections.tasks.map((t, i) => (i === idx ? { ...t, done: !t.done } : t));
    commitSections({ ...sections, tasks: next });
  };

  const updateTaskText = (idx: number, text: string) => {
    const next = sections.tasks.map((t, i) => (i === idx ? { ...t, text } : t));
    commitSections({ ...sections, tasks: next });
  };

  const removeTask = (idx: number) => {
    const next = sections.tasks.filter((_, i) => i !== idx);
    commitSections({ ...sections, tasks: next });
  };

  const handleAddTask = () => {
    const clean = newTaskText.trim();
    if (!clean) return;
    commitSections({
      ...sections,
      tasks: [...sections.tasks, { text: clean, done: false }],
    });
    setNewTaskText('');
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-5 sm:px-8 py-6">
      <div className="max-w-3xl w-full mx-auto space-y-6">
        {/* Header & Date Navigator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <div className="text-xs font-medium text-teal-700 dark:text-teal-300">
              Daily Journal {dateKey === todayKey ? '· Today' : ''}
            </div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatJournalLongDate(dateKey)}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDateKey((k) => shiftJournalDateKey(k, -1))}
              aria-label="Previous day"
              className="p-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1A212C]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDateKey(todayKey)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A212C] whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDateKey((k) => shiftJournalDateKey(k, 1))}
              aria-label="Next day"
              className="p-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1A212C]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <label className="relative inline-flex items-center cursor-pointer" title="Pick date">
              <span className="sr-only">Pick journal date</span>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => {
                  if (e.target.value) setDateKey(e.target.value);
                }}
                className="rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] px-2.5 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-200"
              />
            </label>
          </div>
        </div>

        {/* Gratitude Section */}
        <section className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Gratitude
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Three small things you appreciate right now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => commitSections({ ...sections, gratitude: [...sections.gratitude, ''] })}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add line
            </button>
          </div>
          <div className="space-y-2">
            {sections.gratitude.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <span className="font-mono text-xs tabular-nums text-slate-400 w-4 shrink-0">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={item}
                  onChange={(e) => updateGratitude(idx, e.target.value)}
                  placeholder="Something you are grateful for…"
                  aria-label={`Gratitude item ${idx + 1}`}
                  className="flex-1 min-w-0 rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200/70 dark:border-[#232C3A] px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Daily Highlights Section */}
        <section className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Daily highlights
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Meaningful moments, wins, or lessons from today.
              </p>
            </div>
            <button
              type="button"
              onClick={() => commitSections({ ...sections, highlights: [...sections.highlights, ''] })}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add highlight
            </button>
          </div>
          <div className="space-y-2">
            {sections.highlights.map((item, idx) => (
              <input
                key={idx}
                type="text"
                value={item}
                onChange={(e) => updateHighlight(idx, e.target.value)}
                placeholder="Capture a highlight or breakthrough…"
                aria-label={`Daily highlight ${idx + 1}`}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200/70 dark:border-[#232C3A] px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
              />
            ))}
          </div>
        </section>

        {/* Quick Task Check-ins Section */}
        <section className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Quick task check-ins
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Small commitments to keep momentum calm and steady.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {completedTasks}/{totalTasks} done
            </span>
          </div>

          <ul className="space-y-2">
            {sections.tasks.map((task, idx) => (
              <li key={idx} className="flex items-center gap-2.5 group">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.done}
                  aria-label={`Toggle task: ${task.text || 'untitled task'}`}
                  onClick={() => toggleTask(idx)}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    task.done
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 hover:border-emerald-500'
                  }`}
                >
                  {task.done && <Check className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="text"
                  value={task.text}
                  onChange={(e) => updateTaskText(idx, e.target.value)}
                  placeholder="Task check-in…"
                  aria-label={`Task check-in ${idx + 1}`}
                  className={`flex-1 min-w-0 bg-transparent text-sm py-1 border-b border-transparent focus:border-slate-200 dark:focus:border-[#2A3342] focus:outline-none ${
                    task.done
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => removeTask(idx)}
                  aria-label={`Remove task: ${task.text || 'untitled task'}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition-opacity"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>

          <div className="flex gap-2 pt-2">
            <label htmlFor="new-journal-task" className="sr-only">
              Add task check-in
            </label>
            <input
              id="new-journal-task"
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTask();
                }
              }}
              placeholder="Add a quick task check-in…"
              className="flex-1 min-w-0 rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200/70 dark:border-[#232C3A] px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
            />
            <button
              type="button"
              onClick={handleAddTask}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add task
            </button>
          </div>
        </section>

        {/* Notes & Reflections */}
        <section className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Notes & reflections
            </h2>
            {activeNote && (
              <button
                type="button"
                onClick={() => onOpenInEditor(activeNote.id)}
                className="text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline"
              >
                Open in full editor
              </button>
            )}
          </div>
          <label htmlFor="journal-reflections" className="sr-only">
            Notes and reflections
          </label>
          <textarea
            id="journal-reflections"
            rows={4}
            value={sections.reflections}
            onChange={(e) => commitSections({ ...sections, reflections: e.target.value })}
            placeholder="Freeform thoughts — use [[Note Title]] to connect today with your graph."
            className="w-full resize-y rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200/70 dark:border-[#232C3A] px-3 py-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
          />
        </section>

        {/* Recent entries list */}
        {allJournalDates.length > 0 && (
          <div className="pt-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Journal entries</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {allJournalDates.slice(0, 12).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDateKey(d)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums transition-colors ${
                    d === dateKey
                      ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#232C3A] text-slate-600 dark:text-slate-300 hover:border-teal-500/50'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
