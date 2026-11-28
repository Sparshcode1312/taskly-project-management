import type { ActivityAction, CardPriority, CardStatus } from '@prisma/client';
import type { AiSummaryNarrative } from '../../validators/board-summary.validator.js';

export interface BoardSummaryCardData {
  id: string;
  listId: string;
  listTitle: string;
  title: string;
  description: string | null;
  status: CardStatus;
  priority: CardPriority;
  position: number;
  dueDate: Date | null;
  assignee: {
    id: string;
    name: string;
  } | null;
  labels: string[];
  commentCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BoardSummaryListData {
  id: string;
  title: string;
  position: number;
  updatedAt: Date;
  cards: BoardSummaryCardData[];
}

export interface BoardSummaryCommentData {
  id: string;
  cardId: string;
  cardTitle: string;
  authorName: string;
  content: string;
  createdAt: Date;
}

export interface BoardSummaryActivityData {
  id: string;
  actorName: string;
  action: ActivityAction;
  entityType: string;
  description: string | null;
  cardTitle: string | null;
  createdAt: Date;
}

export interface BoardSummarySnapshot {
  board: {
    id: string;
    title: string;
    description: string | null;
    workspaceName: string;
    updatedAt: Date;
    memberCount: number;
  };
  lists: BoardSummaryListData[];
  cards: BoardSummaryCardData[];
  archivedCardsCount: number;
  recentComments: BoardSummaryCommentData[];
  recentActivity: BoardSummaryActivityData[];
  boardDataVersion: string;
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

export interface RecentActivityItem {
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
  recentActivity: RecentActivityItem[];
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

