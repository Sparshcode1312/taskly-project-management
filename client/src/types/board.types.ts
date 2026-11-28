import type { UserSummary } from './workspace.types';

export type BoardBackground = 'slate' | 'sky' | 'emerald' | 'amber' | 'rose' | 'indigo';
export type BoardVisibility = 'WORKSPACE' | 'PRIVATE';
export type BoardRole = 'ADMIN' | 'EDITOR' | 'VIEWER';
export type CardPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type CardStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type LabelColor = 'blue' | 'green' | 'yellow' | 'red' | 'orange' | 'purple' | 'gray';
export type DueFilter = 'overdue' | 'today' | 'week' | 'none';

export interface BoardLabel {
  id: string;
  boardId: string;
  name: string;
  color: LabelColor;
}

export interface BoardFilterParams {
  q?: string;
  priority?: CardPriority;
  labelId?: string;
  due?: DueFilter;
  archived?: boolean;
}

export interface BoardSummary {
  id: string;
  workspaceId: string;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  title: string;
  description: string | null;
  background: BoardBackground;
  visibility: BoardVisibility;
  position: number;
  createdBy: UserSummary;
  isStarred: boolean;
  listCount: number;
  createdAt: string;
  updatedAt: string;
  visitedAt?: string;
}

export interface CardSummary {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  status: CardStatus;
  priority: CardPriority;
  position: number;
  dueDate: string | null;
  isArchived: boolean;
  creator: UserSummary;
  assignee: UserSummary | null;
  labels: BoardLabel[];
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ArchivedCardItem extends CardSummary {
  list: {
    id: string;
    title: string;
  };
}

export interface BoardList {
  id: string;
  boardId: string;
  title: string;
  position: number;
  createdAt: string;
  updatedAt: string;
  cards: CardSummary[];
}

export interface BoardDetails {
  id: string;
  workspaceId: string;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  title: string;
  description: string | null;
  background: BoardBackground;
  visibility: BoardVisibility;
  position: number;
  createdBy: UserSummary;
  isStarred: boolean;
  permissions: {
    role?: 'OWNER' | 'MEMBER' | 'VIEWER';
    canEdit: boolean;
    canAdmin: boolean;
    canViewBoard?: boolean;
    canManageBoard?: boolean;
    canDeleteBoard?: boolean;
    canManageLists?: boolean;
    canCreateCard?: boolean;
    canUpdateCard?: boolean;
    canMoveCard?: boolean;
    canArchiveCard?: boolean;
    canDeleteCard?: boolean;
    canManageLabels?: boolean;
    canAssignLabels?: boolean;
    canCreateComment?: boolean;
    canModerateComments?: boolean;
    canViewActivity?: boolean;
    canGenerateAiSummary?: boolean;
  };
  labels: BoardLabel[];
  assignableMembers?: UserSummary[];
  createdAt: string;
  updatedAt: string;
  members: Array<{
    id: string;
    role: BoardRole;
    addedAt: string;
    user: UserSummary;
  }>;
  lists: BoardList[];
}

export interface CardCommentItem {
  id: string;
  cardId: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: UserSummary;
}

export interface ActivityLogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: UserSummary;
  card?: {
    id: string;
    title: string;
  } | null;
}

export interface CardDetails extends CardSummary {
  list: {
    id: string;
    title: string;
  };
  board: {
    id: string;
    title: string;
    workspace: {
      id: string;
      name: string;
    };
  };
  comments: CardCommentItem[];
  activityLogs: ActivityLogEntry[];
}

export interface CreateBoardPayload {
  title: string;
  description?: string | null;
  background?: BoardBackground;
  visibility?: BoardVisibility;
}

export interface UpdateBoardPayload {
  title?: string;
  description?: string | null;
  background?: BoardBackground;
  visibility?: BoardVisibility;
}

export interface CreateListPayload {
  title: string;
}

export interface UpdateListPayload {
  title: string;
}

export interface ReorderListPayload {
  position: number;
}

export interface CreateCardPayload {
  title: string;
  description?: string | null;
  priority?: CardPriority;
  status?: CardStatus;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export interface UpdateCardPayload {
  title?: string;
  description?: string | null;
  priority?: CardPriority;
  status?: CardStatus;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export interface MoveCardPayload {
  targetListId: string;
  position: number;
}

export interface ProgressByListMetric {
  listId: string;
  listTitle: string;
  totalCards: number;
  completedCards: number;
  inProgressCards: number;
  pendingCards: number;
  completionPercentage: number;
}

export interface TaskDueItem {
  cardId: string;
  title: string;
  listTitle: string;
  status: CardStatus;
  priority: CardPriority;
  dueDate: string;
  assigneeName: string | null;
}

export interface MemberWorkloadMetric {
  memberId: string;
  memberName: string;
  totalAssigned: number;
  completed: number;
  incomplete: number;
  overdue: number;
}

export interface RecentActivityMetricItem {
  id: string;
  actorName: string;
  action: string;
  description: string | null;
  cardTitle: string | null;
  createdAt: string;
}

export interface BoardSummaryMetrics {
  calculatedAt: string;
  timeZone: string;
  totalCards: number;
  completedCards: number;
  inProgressCards: number;
  pendingCards: number;
  archivedCardsCount: number;
  completionPercentage: number;
  statusBreakdown: Record<CardStatus, number>;
  progressByList: ProgressByListMetric[];
  overdueTasks: TaskDueItem[];
  upcomingTasks: TaskDueItem[];
  teamWorkload: MemberWorkloadMetric[];
  unassignedWorkload: {
    total: number;
    completed: number;
    incomplete: number;
    overdue: number;
  };
  potentialWorkloadImbalance: boolean;
  recentActivity: RecentActivityMetricItem[];
}

export interface AiSummaryBlockerItem {
  title: string;
  severity: 'low' | 'medium' | 'high';
  status: 'confirmed_fact' | 'potential_risk';
  evidence: string;
  affectedTasks: string[];
}

export interface AiSummaryActionItem {
  priorityRank: number;
  action: string;
  rationale: string;
  targetTasks: string[];
}

export interface AiSummaryNarrative {
  executiveSummary: {
    projectOverview: string;
    overallProgress: string;
    recentDevelopments: string;
    projectCondition: string;
  };
  blockersAndRisks: {
    items: AiSummaryBlockerItem[];
    summaryNote: string;
  };
  workloadObservations: {
    summary: string;
    imbalanceDetected: boolean;
    details: string | null;
  };
  recentActivitySummary: {
    summary: string;
    highlights: Array<{
      description: string;
      timestamp: string;
    }>;
  };
  recommendedNextActions: AiSummaryActionItem[];
}

export interface BoardAiSummaryRecord {
  boardId: string;
  metrics: BoardSummaryMetrics;
  narrative: AiSummaryNarrative;
  provider: string;
  model: string;
  generatedAt: string;
  generatedBy: {
    id: string;
    name: string;
  } | null;
  boardDataVersion: string;
  cached: boolean;
  isStale: boolean;
}
