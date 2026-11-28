import type { BoardBackground, CardPriority, CardStatus, LabelColor } from '@/types/board.types';

export interface BoardThemeOption {
  value: BoardBackground;
  label: string;
  swatchClass: string;
  accentBarClass: string;
  canvasBgClass: string;
}

export const BOARD_THEMES: Record<BoardBackground, BoardThemeOption> = {
  slate: {
    value: 'slate',
    label: 'Neutral Slate',
    swatchClass: 'bg-slate-600',
    accentBarClass: 'bg-slate-600',
    canvasBgClass: 'bg-slate-50/80',
  },
  sky: {
    value: 'sky',
    label: 'Ocean Blue',
    swatchClass: 'bg-sky-600',
    accentBarClass: 'bg-sky-600',
    canvasBgClass: 'bg-sky-50/40',
  },
  emerald: {
    value: 'emerald',
    label: 'Sage Green',
    swatchClass: 'bg-emerald-600',
    accentBarClass: 'bg-emerald-600',
    canvasBgClass: 'bg-emerald-50/40',
  },
  amber: {
    value: 'amber',
    label: 'Warm Amber',
    swatchClass: 'bg-amber-600',
    accentBarClass: 'bg-amber-600',
    canvasBgClass: 'bg-amber-50/40',
  },
  rose: {
    value: 'rose',
    label: 'Muted Rose',
    swatchClass: 'bg-rose-600',
    accentBarClass: 'bg-rose-600',
    canvasBgClass: 'bg-rose-50/40',
  },
  indigo: {
    value: 'indigo',
    label: 'Deep Indigo',
    swatchClass: 'bg-indigo-600',
    accentBarClass: 'bg-indigo-600',
    canvasBgClass: 'bg-indigo-50/40',
  },
};

export const BOARD_THEME_OPTIONS: BoardThemeOption[] = Object.values(BOARD_THEMES);

export function getBoardTheme(background?: string | null): BoardThemeOption {
  if (background && background in BOARD_THEMES) {
    return BOARD_THEMES[background as BoardBackground];
  }
  return BOARD_THEMES.slate;
}

export interface LabelColorConfig {
  value: LabelColor;
  label: string;
  badgeClass: string;
  swatchClass: string;
}

export const LABEL_COLOR_MAP: Record<LabelColor, LabelColorConfig> = {
  blue: {
    value: 'blue',
    label: 'Blue',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    swatchClass: 'bg-blue-600',
  },
  green: {
    value: 'green',
    label: 'Green',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    swatchClass: 'bg-emerald-600',
  },
  yellow: {
    value: 'yellow',
    label: 'Yellow',
    badgeClass: 'border-yellow-200 bg-yellow-50 text-yellow-800',
    swatchClass: 'bg-yellow-500',
  },
  red: {
    value: 'red',
    label: 'Red',
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
    swatchClass: 'bg-red-600',
  },
  orange: {
    value: 'orange',
    label: 'Orange',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
    swatchClass: 'bg-orange-500',
  },
  purple: {
    value: 'purple',
    label: 'Purple',
    badgeClass: 'border-purple-200 bg-purple-50 text-purple-700',
    swatchClass: 'bg-purple-600',
  },
  gray: {
    value: 'gray',
    label: 'Gray',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-700',
    swatchClass: 'bg-slate-500',
  },
};

export const LABEL_COLOR_OPTIONS: LabelColorConfig[] = Object.values(LABEL_COLOR_MAP);

export function getLabelColorConfig(color: string): LabelColorConfig {
  if (color in LABEL_COLOR_MAP) {
    return LABEL_COLOR_MAP[color as LabelColor];
  }
  return LABEL_COLOR_MAP.gray;
}

export const PRIORITY_CONFIG: Record<
  CardPriority,
  { label: string; badgeClass: string; dotClass: string }
> = {
  LOW: {
    label: 'Low',
    badgeClass: 'border-slate-200 bg-slate-50 text-slate-600',
    dotClass: 'bg-slate-400',
  },
  MEDIUM: {
    label: 'Medium',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700',
    dotClass: 'bg-sky-500',
  },
  HIGH: {
    label: 'High',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
  },
  URGENT: {
    label: 'Urgent',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    dotClass: 'bg-rose-500',
  },
};

export const STATUS_CONFIG: Record<CardStatus, { label: string }> = {
  TODO: { label: 'To Do' },
  IN_PROGRESS: { label: 'In Progress' },
  IN_REVIEW: { label: 'In Review' },
  DONE: { label: 'Done' },
};

const ACTIVITY_LABELS: Record<string, string> = {
  WORKSPACE_CREATED: 'created workspace',
  WORKSPACE_UPDATED: 'updated workspace',
  BOARD_CREATED: 'created board',
  BOARD_UPDATED: 'updated board',
  LIST_CREATED: 'added list',
  LIST_UPDATED: 'renamed list',
  LIST_MOVED: 'reordered list',
  LIST_ARCHIVED: 'deleted list',
  CARD_CREATED: 'created card',
  CARD_UPDATED: 'updated card',
  CARD_MOVED: 'moved card',
  CARD_DUPLICATED: 'duplicated card',
  CARD_ARCHIVED: 'archived card',
  CARD_RESTORED: 'restored card',
  CARD_DELETED: 'deleted card',
  COMMENT_ADDED: 'added a comment',
  COMMENT_UPDATED: 'edited a comment',
  COMMENT_DELETED: 'deleted a comment',
  LABEL_CREATED: 'created label',
  LABEL_UPDATED: 'updated label',
  LABEL_DELETED: 'deleted label',
  LABEL_ATTACHED: 'assigned a label',
  LABEL_DETACHED: 'removed a label',
};

export function formatActivityAction(action: string, description?: string | null): string {
  if (description) {
    return description;
  }
  return ACTIVITY_LABELS[action] ?? action.toLowerCase().replace(/_/g, ' ');
}
