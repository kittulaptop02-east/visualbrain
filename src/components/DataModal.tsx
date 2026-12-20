import { Download, FileCode2, FileText, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import { BrainState, Note } from '../types';
import {
  exportMarkdownBundle,
  parseKeepTakeoutJson,
  validateImportData,
} from '../utils/brainLogic';
import { buildStandaloneHtmlExport } from '../utils/htmlExporter';

interface DataModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: BrainState;
  hasSampleNotes: boolean;
  onImportState: (nextState: BrainState, mode: 'replace' | 'merge') => void;
  onImportKeepNotes: (notes: Note[]) => void;
  onClearSampleData: () => void;
  onRestoreSampleData: () => void;
}

function downloadBlob(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DataModal({
  isOpen,
  onClose,
  state,
  hasSampleNotes,
  onImportState,
  onImportKeepNotes,
  onClearSampleData,
  onRestoreSampleData,
}: DataModalProps) {
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const keepInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const handleExportJson = () => {
    downloadBlob(
      `visualbrain-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
    setStatusMessage({ kind: 'ok', text: `Exported ${state.notes.length} notes as JSON.` });
  };

  const handleExportMarkdown = () => {
    downloadBlob(
      `visualbrain-notes-${new Date().toISOString().slice(0, 10)}.md`,
      exportMarkdownBundle(state.notes),
      'text/markdown;charset=utf-8'
    );
    setStatusMessage({ kind: 'ok', text: `Exported ${state.notes.length} notes as Markdown.` });
  };

  const handleExportStandaloneHtml = () => {
    downloadBlob(
      `visualbrain-standalone-${new Date().toISOString().slice(0, 10)}.html`,
      buildStandaloneHtmlExport(state),
      'text/html;charset=utf-8'
    );
    setStatusMessage({
      kind: 'ok',
      text: 'Downloaded single self-contained HTML file with all notes and features.',
    });
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = validateImportData(parsed);
      if (!res.ok) {
        setStatusMessage({ kind: 'err', text: res.error });
        return;
      }
      onImportState(res.state, 'merge');
      setStatusMessage({
        kind: 'ok',
        text: `Imported and merged ${res.state.notes.length} note(s) from JSON.`,
      });
    } catch {
      setStatusMessage({ kind: 'err', text: 'Could not read that JSON file. Please check the file format.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleImportKeepFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    try {
      const rawItems: unknown[] = [];
      for (const file of files) {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) rawItems.push(...parsed);
        else rawItems.push(parsed);
      }
      const res = parseKeepTakeoutJson(rawItems);
      if (!res.ok) {
        setStatusMessage({ kind: 'err', text: res.error });
        return;
      }
      onImportKeepNotes(res.notes);
      setStatusMessage({
        kind: 'ok',
        text: `Imported ${res.notes.length} note(s) from Google Keep Takeout into your Inbox.`,
      });
    } catch {
      setStatusMessage({
        kind: 'err',
        text: 'Could not parse the selected Google Keep JSON file(s).',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Data and Backup"
    >
      <button
        type="button"
        aria-label="Close modal backdrop"
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Data & Backup
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Everything auto-saves locally in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close data modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {statusMessage && (
            <div
              role="status"
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                statusMessage.kind === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-200'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* Export options */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Export</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#263040] hover:border-teal-500/50 text-left text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
              >
                <Download className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>
                  <span className="block font-semibold">Export JSON</span>
                  <span className="text-[11px] text-slate-400 font-normal">Full backup & canvas</span>
                </span>
              </button>
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#263040] hover:border-teal-500/50 text-left text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
              >
                <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>
                  <span className="block font-semibold">Export Markdown</span>
                  <span className="text-[11px] text-slate-400 font-normal">All notes (.md bundle)</span>
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleExportStandaloneHtml}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#263040] hover:border-teal-500/50 text-left text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
            >
              <FileCode2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <span className="block font-semibold">Download single HTML file</span>
                <span className="text-[11px] text-slate-400 font-normal">
                  Self-contained HTML, CSS, and JS snapshot — opens offline with no build step
                </span>
              </span>
            </button>
          </div>

          {/* Import options */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1E2632]">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Import</h3>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#263040] hover:border-teal-500/50 text-left text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
            >
              <Upload className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>
                <span className="block font-semibold">Import JSON backup</span>
                <span className="text-[11px] text-slate-400 font-normal">
                  Merges notes, clusters, and arrows into your current brain
                </span>
              </span>
            </button>

            <input
              ref={keepInputRef}
              type="file"
              accept=".json,application/json"
              multiple
              onChange={handleImportKeepFiles}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => keepInputRef.current?.click()}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#263040] hover:border-amber-500/50 text-left text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
            >
              <Upload className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <span className="block font-semibold">Import from Google Keep (Takeout JSON)</span>
                <span className="text-[11px] text-slate-400 font-normal">
                  Select one or more JSON note files exported via Google Takeout
                </span>
              </span>
            </button>
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Direct live Google Keep sign-in is restricted by Google to enterprise Workspace accounts with admin delegation; uploading Takeout JSON files lets any personal account bring Keep notes and checklists right into Inbox.
            </p>
          </div>

          {/* Sample data controls */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1E2632]">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Sample data</h3>
            {hasSampleNotes ? (
              confirmClear ? (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 p-3 space-y-2">
                  <p className="text-xs text-rose-800 dark:text-rose-200">
                    Remove all sample notes, clusters, and arrows? Your own captured notes will remain untouched.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearSampleData();
                        setConfirmClear(false);
                        setStatusMessage({ kind: 'ok', text: 'Sample notes cleared.' });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
                    >
                      Yes, clear sample data
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear sample data
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  onRestoreSampleData();
                  setStatusMessage({ kind: 'ok', text: 'Sample notes restored.' });
                }}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Load sample notes
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
