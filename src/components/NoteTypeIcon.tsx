import { BookOpen, CheckSquare, FolderKanban, Lightbulb, User } from 'lucide-react';
import { NOTE_TYPE_META, NoteType } from '../types';

interface NoteTypeIconProps {
  type: NoteType;
  className?: string;
}

export function NoteTypeIcon({ type, className = 'w-4 h-4' }: NoteTypeIconProps) {
  switch (type) {
    case 'idea':
      return <Lightbulb className={className} aria-hidden="true" />;
    case 'task':
      return <CheckSquare className={className} aria-hidden="true" />;
    case 'source':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'person':
      return <User className={className} aria-hidden="true" />;
    case 'project':
      return <FolderKanban className={className} aria-hidden="true" />;
  }
}

interface NoteTypeLabelProps {
  type: NoteType;
  compact?: boolean;
}

/**
 * Clean unboxed typographic label pairing a type icon with its name (zero pill boxes).
 */
export function NoteTypeLabel({ type, compact = false }: NoteTypeLabelProps) {
  const meta = NOTE_TYPE_META[type];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.textClass}`}>
      <NoteTypeIcon type={type} className="w-3.5 h-3.5 shrink-0" />
      {!compact && <span>{meta.label}</span>}
    </span>
  );
}
