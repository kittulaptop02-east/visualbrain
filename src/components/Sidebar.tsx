import {
  Activity,
  Archive,
  BarChart3,
  BookText,
  Brain,
  CheckSquare,
  Compass,
  Database,
  Eye,
  FileText,
  FolderKanban,
  Inbox,
  LayoutGrid,
  Layers,
  Library,
  Moon,
  Network,
  Search,
  Sparkles,
  Sun,
  Tag,
  Target,
  X,
} from 'lucide-react';
import { ALL_PARA_FOLDERS, PARA_FOLDER_META, ParaFolder, ViewMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  viewMode: ViewMode;
  onChangeView: (view: ViewMode) => void;
  activeFolder: ParaFolder | 'all';
  onSelectFolder: (folder: ParaFolder | 'all') => void;
  activeTag: string | 'all';
  onSelectTag: (tag: string | 'all') => void;
  totalNotes: number;
  pendingTaskCount: number;
  bookCount: number;
  goalCount: number;
  folderCounts: Record<ParaFolder, number>;
  orphanCount: number;
  tags: Array<{ tag: string; count: number }>;
  onOpenSearch: () => void;
  onOpenDataModal: () => void;
  onOpenGitaVerse: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

function FolderIcon({ folder }: { folder: ParaFolder }) {
  const cls = 'w-4 h-4 shrink-0';
  switch (folder) {
    case 'inbox':
      return <Inbox className={cls} aria-hidden="true" />;
    case 'projects':
      return <FolderKanban className={cls} aria-hidden="true" />;
    case 'areas':
      return <Compass className={cls} aria-hidden="true" />;
    case 'resources':
      return <BookText className={cls} aria-hidden="true" />;
    case 'archive':
      return <Archive className={cls} aria-hidden="true" />;
  }
}

export function Sidebar({
  viewMode,
  onChangeView,
  activeFolder,
  onSelectFolder,
  activeTag,
  onSelectTag,
  totalNotes,
  pendingTaskCount,
  bookCount,
  goalCount,
  folderCounts,
  orphanCount,
  tags,
  onOpenSearch,
  onOpenDataModal,
  onOpenGitaVerse,
  isDark,
  onToggleTheme,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const navGroups: Array<{
    heading: string;
    label: string;
    items: Array<{ id: ViewMode; label: string; icon: React.ReactNode; badge?: number; shortcut?: string }>;
  }> = [
    {
      heading: 'Daily',
      label: 'Daily workspace views',
      items: [
        { id: 'today', label: 'Today', icon: <Layers className="w-4 h-4 shrink-0" /> },
        { id: 'tasks', label: 'Daily Tasks', icon: <CheckSquare className="w-4 h-4 shrink-0" />, badge: pendingTaskCount || undefined, shortcut: 'D' },
        { id: 'journal', label: 'Daily Journal', icon: <BookText className="w-4 h-4 shrink-0" />, shortcut: 'J' },
        { id: 'consistency', label: 'Consistency', icon: <Activity className="w-4 h-4 shrink-0" />, shortcut: 'H' },
      ],
    },
    {
      heading: 'Growth',
      label: 'Growth views',
      items: [
        { id: 'goals', label: 'Goals', icon: <Target className="w-4 h-4 shrink-0" />, badge: goalCount || undefined },
        { id: 'vision', label: 'Vision Board', icon: <Eye className="w-4 h-4 shrink-0" />, shortcut: 'V' },
        { id: 'models', label: 'Mental Models', icon: <Brain className="w-4 h-4 shrink-0" />, shortcut: 'M' },
        { id: 'library', label: 'Reading Shelf', icon: <Library className="w-4 h-4 shrink-0" />, badge: bookCount },
      ],
    },
    {
      heading: 'Knowledge',
      label: 'Knowledge views',
      items: [
        { id: 'graph', label: 'Graph', icon: <Network className="w-4 h-4 shrink-0" />, shortcut: 'G' },
        { id: 'canvas', label: 'Canvas', icon: <LayoutGrid className="w-4 h-4 shrink-0" />, shortcut: 'C' },
        { id: 'list', label: 'All Notes', icon: <FileText className="w-4 h-4 shrink-0" />, badge: totalNotes },
        { id: 'insights', label: 'Insights', icon: <BarChart3 className="w-4 h-4 shrink-0" /> },
      ],
    },
  ];

  const handleNav = (view: ViewMode) => {
    onChangeView(view);
    onCloseMobile();
  };

  const handleFolder = (folder: ParaFolder | 'all') => {
    onSelectFolder(folder);
    onSelectTag('all');
    onChangeView('list');
    onCloseMobile();
  };

  const handleTag = (tag: string) => {
    onSelectTag(activeTag === tag ? 'all' : tag);
    onChangeView('list');
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-[#11161D] border-r border-slate-200/80 dark:border-[#222A36] text-slate-800 dark:text-slate-200">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-slate-200/70 dark:border-[#222A36] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('graph')}
          className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          VisualBrain
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable sidebar body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {/* Search trigger */}
        <button
          type="button"
          onClick={() => {
            onOpenSearch();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-slate-500 dark:text-slate-400 bg-slate-100/80 dark:bg-[#1A212C] hover:bg-slate-200/70 dark:hover:bg-[#222B39] rounded-lg transition-colors"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>Search notes</span>
          </span>
          <kbd className="font-mono text-[11px] text-slate-400 dark:text-slate-500 shrink-0">⌘K</kbd>
        </button>

        {/* Gita Verse quick trigger */}
        <button
          type="button"
          onClick={() => {
            onOpenGitaVerse();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-amber-800 dark:text-amber-200 bg-amber-50/80 dark:bg-amber-500/10 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 rounded-lg transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span className="truncate">Gita Verse</span>
        </button>

        {/* Grouped workspace navigation */}
        <div className="space-y-4">
          {navGroups.map((group) => (
            <nav key={group.heading} aria-label={group.label} className="space-y-0.5">
              <div className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.heading}
              </div>
              {group.items.map((item) => {
                const isActive =
                  viewMode === item.id ||
                  (item.id === 'list' && viewMode === 'list' && activeFolder === 'all' && activeTag === 'all');
                const displayBadge =
                  item.id === 'today' && orphanCount > 0 ? orphanCount : item.badge;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'list') {
                        onSelectFolder('all');
                        onSelectTag('all');
                      }
                      handleNav(item.id);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 font-medium'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {displayBadge !== undefined && displayBadge > 0 ? (
                      <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                        {displayBadge}
                      </span>
                    ) : item.shortcut ? (
                      <span className="font-mono text-[11px] text-slate-400/80 dark:text-slate-600 hidden sm:inline">
                        {item.shortcut}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          ))}
        </div>

        {/* PARA Folders */}
        <nav aria-label="PARA folders" className="space-y-0.5">
          <div className="px-2 pb-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
            Folders
          </div>
          {ALL_PARA_FOLDERS.map((folder) => {
            const isActive = viewMode === 'list' && activeFolder === folder;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => handleFolder(folder)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 font-medium'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <FolderIcon folder={folder} />
                  <span className="truncate">{PARA_FOLDER_META[folder].label}</span>
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  {folderCounts[folder] ?? 0}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="space-y-0.5">
            <div className="px-2 pb-1.5 flex items-center justify-between text-xs font-medium text-slate-400 dark:text-slate-500">
              <span>Tags</span>
              {activeTag !== 'all' && (
                <button
                  type="button"
                  onClick={() => onSelectTag('all')}
                  className="text-teal-600 dark:text-teal-400 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1">
              {tags
                .filter(({ tag }) => !/^date-\d{4}-\d{2}-\d{2}$/.test(tag))
                .slice(0, 14)
                .map(({ tag, count }) => {
                const isActive = activeTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTag(tag)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 font-medium'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Tag className="w-3 h-3 shrink-0 opacity-60" aria-hidden="true" />
                      <span className="truncate">{tag}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="px-3 py-3 border-t border-slate-200/70 dark:border-[#222A36] space-y-2 shrink-0">
        <PWAInstallButton />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenDataModal();
              onCloseMobile();
            }}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C] rounded-lg transition-colors whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Data & Backup</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C] transition-colors shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-60 xl:w-64 shrink-0 h-full">{content}</aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Close menu backdrop"
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">{content}</div>
        </div>
      )}
    </>
  );
}
