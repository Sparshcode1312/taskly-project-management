import type { BoardSummary } from './board.types';
import type { UserSummary, WorkspaceSummary } from './workspace.types';

export interface DashboardActivityItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: UserSummary;
  workspace: {
    id: string;
    name: string;
  };
  board: {
    id: string;
    title: string;
  } | null;
  card: {
    id: string;
    title: string;
  } | null;
}

export interface DashboardOverview {
  stats: {
    totalWorkspaces: number;
    totalBoards: number;
    starredBoardsCount: number;
  };
  workspaces: WorkspaceSummary[];
  recentBoards: BoardSummary[];
  starredBoards: BoardSummary[];
  myBoards: BoardSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  recentActivity: DashboardActivityItem[];
}

