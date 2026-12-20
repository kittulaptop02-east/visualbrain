import { useMemo } from 'react';
import { ALL_NOTE_TYPES, NOTE_TYPE_META, Note } from '../types';
import { computeInsights } from '../utils/brainLogic';
import { NoteTypeLabel } from './NoteTypeIcon';

interface InsightsViewProps {
  notes: Note[];
  onOpenNote: (id: string) => void;
  onFilterByTag: (tag: string) => void;
}

export function InsightsView({ notes, onOpenNote, onFilterByTag }: InsightsViewProps) {
  const insights = useMemo(() => computeInsights(notes), [notes]);
  const maxWeekly = Math.max(1, ...insights.notesPerWeek.map((w) => w.count));

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-5 sm:px-8 py-6">
      <div className="max-w-5xl w-full mx-auto space-y-6">
        <div className="pb-3 border-b border-slate-200/70 dark:border-[#222A36]">
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Insights
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            A quiet overview of how your knowledge grows and connects over time.
          </p>
        </div>

        {/* Top KPI row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Total notes', value: insights.totalNotes, hint: 'Across all PARA folders' },
            { label: 'Connections', value: insights.totalLinks, hint: 'Directed wiki-links' },
            { label: 'Orphan notes', value: insights.orphanCount, hint: 'Waiting to be linked' },
            { label: 'Inbox queue', value: insights.inboxCount, hint: 'Ready to sort' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-4"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stat.label}
              </div>
              <div className="mt-1 font-display text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {stat.value}
              </div>
              <div className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{stat.hint}</div>
            </div>
          ))}
        </div>

        {/* Notes added per week bar chart */}
        <section className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Notes added per week
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Last 8 weeks of captures
              </p>
            </div>
          </div>

          <div className="grid grid-cols-8 gap-2 sm:gap-3 items-end h-44 pt-4">
            {insights.notesPerWeek.map((bucket) => {
              const heightPct = bucket.count === 0 ? 4 : Math.max(14, (bucket.count / maxWeekly) * 100);
              return (
                <div key={bucket.weekStart} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {bucket.count}
                  </span>
                  <div
                    className="w-full max-w-[42px] rounded-t-md bg-teal-600/85 dark:bg-teal-400/85 transition-all"
                    style={{
                      height: `${heightPct}%`,
                      opacity: bucket.count === 0 ? 0.18 : 1,
                    }}
                    title={`${bucket.weekLabel}: ${bucket.count} notes`}
                  />
                  <span className="text-[10px] sm:text-[11px] font-mono text-slate-400 dark:text-slate-500 whitespace-nowrap">
                    {bucket.weekLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom 2-column split: Most connected & Tags by frequency */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Most-connected notes
            </h2>
            {insights.mostConnected.length === 0 ? (
              <p className="text-xs text-slate-500">No notes yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-[#1E2632]">
                {insights.mostConnected.map((item) => (
                  <li key={item.note.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenNote(item.note.id)}
                      className="text-left min-w-0 flex-1 hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                    >
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.note.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                        <NoteTypeLabel type={item.note.type} compact />
                        <span className="tabular-nums">
                          {item.inDegree} in · {item.outDegree} out
                        </span>
                      </div>
                    </button>
                    <span className="font-mono text-xs tabular-nums font-medium text-slate-600 dark:text-slate-300 shrink-0">
                      {item.degree}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tags by frequency
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click any tag to filter your notes.
              </p>
            </div>
            {insights.tagFrequency.length === 0 ? (
              <p className="text-xs text-slate-500">No tags yet.</p>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {insights.tagFrequency.map(({ tag, count }) => {
                  const maxTag = insights.tagFrequency[0].count || 1;
                  const pct = Math.max(8, Math.round((count / maxTag) * 100));
                  return (
                    <li key={tag}>
                      <button
                        type="button"
                        onClick={() => onFilterByTag(tag)}
                        className="w-full text-left group"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono text-slate-700 dark:text-slate-200 group-hover:text-teal-700 dark:group-hover:text-teal-300">
                            #{tag}
                          </span>
                          <span className="font-mono tabular-nums text-slate-400">{count}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#1A212C] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-teal-600/75 dark:bg-teal-400/75"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Type distribution */}
            <div className="pt-3 border-t border-slate-100 dark:border-[#1E2632]">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                By note type
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                {ALL_NOTE_TYPES.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: NOTE_TYPE_META[t].color }}
                    />
                    <span>{NOTE_TYPE_META[t].label}</span>
                    <span className="font-mono text-slate-400">{insights.typeCounts[t]}</span>
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
