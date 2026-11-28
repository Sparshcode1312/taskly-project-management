import { CardStatus } from '@prisma/client';
import type {
  BoardSummaryMetrics,
  BoardSummarySnapshot,
  MemberWorkloadMetric,
  ProgressByListMetric,
  TaskDueItem,
} from './board-summary.types.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Resolves the start of today (00:00:00) in the requested IANA timezone,
 * matching the day-boundary convention used across the board repository and client UI.
 */
export function resolveTodayWindow(now: Date, timeZone?: string): {
  todayStart: Date;
  upcomingEnd: Date;
  resolvedTimeZone: string;
} {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(now);

      const get = (type: string) =>
        Number(parts.find((part) => part.type === type)?.value ?? 0);
      const zonedAsUtc = Date.UTC(
        get('year'),
        get('month') - 1,
        get('day'),
        get('hour'),
        get('minute'),
        get('second')
      );
      const offsetMs = zonedAsUtc - now.getTime();
      const midnightAsUtc = Date.UTC(get('year'), get('month') - 1, get('day'), 0, 0, 0, 0);
      const todayStart = new Date(midnightAsUtc - offsetMs);
      const upcomingEnd = new Date(todayStart.getTime() + 7 * MS_PER_DAY);
      return { todayStart, upcomingEnd, resolvedTimeZone: timeZone };
    } catch {
      // Fall back to server local midnight if timezone lookup fails
    }
  }

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const upcomingEnd = new Date(todayStart);
  upcomingEnd.setDate(upcomingEnd.getDate() + 7);
  return {
    todayStart,
    upcomingEnd,
    resolvedTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  };
}

export function calculateBoardSummaryMetrics(
  snapshot: BoardSummarySnapshot,
  options?: { now?: Date; timeZone?: string }
): BoardSummaryMetrics {
  const now = options?.now ?? new Date();
  const { todayStart, upcomingEnd, resolvedTimeZone } = resolveTodayWindow(
    now,
    options?.timeZone
  );

  const statusBreakdown: Record<CardStatus, number> = {
    TODO: 0,
    IN_PROGRESS: 0,
    IN_REVIEW: 0,
    DONE: 0,
  };

  const progressByList: ProgressByListMetric[] = [];
  const overdueTasks: TaskDueItem[] = [];
  const upcomingTasks: TaskDueItem[] = [];
  const workloadByMember = new Map<string, MemberWorkloadMetric>();
  const unassignedWorkload = {
    total: 0,
    completed: 0,
    incomplete: 0,
    overdue: 0,
  };

  for (const list of snapshot.lists) {
    let listCompleted = 0;
    let listInProgress = 0;
    let listPending = 0;

    for (const card of list.cards) {
      statusBreakdown[card.status] += 1;

      const isCompleted = card.status === CardStatus.DONE;
      if (isCompleted) {
        listCompleted += 1;
      } else if (
        card.status === CardStatus.IN_PROGRESS ||
        card.status === CardStatus.IN_REVIEW
      ) {
        listInProgress += 1;
      } else {
        listPending += 1;
      }

      const isOverdue =
        Boolean(card.dueDate) && !isCompleted && card.dueDate!.getTime() < todayStart.getTime();
      const isUpcoming =
        Boolean(card.dueDate) &&
        !isCompleted &&
        card.dueDate!.getTime() >= todayStart.getTime() &&
        card.dueDate!.getTime() < upcomingEnd.getTime();

      if (isOverdue || isUpcoming) {
        const dueItem: TaskDueItem = {
          cardId: card.id,
          title: card.title,
          listTitle: list.title,
          status: card.status,
          priority: card.priority,
          dueDate: card.dueDate!.toISOString(),
          assigneeName: card.assignee?.name ?? null,
        };
        if (isOverdue) {
          overdueTasks.push(dueItem);
        } else {
          upcomingTasks.push(dueItem);
        }
      }

      if (card.assignee) {
        const current = workloadByMember.get(card.assignee.id) ?? {
          memberId: card.assignee.id,
          memberName: card.assignee.name,
          totalAssigned: 0,
          completed: 0,
          incomplete: 0,
          overdue: 0,
        };
        current.totalAssigned += 1;
        if (isCompleted) {
          current.completed += 1;
        } else {
          current.incomplete += 1;
        }
        if (isOverdue) {
          current.overdue += 1;
        }
        workloadByMember.set(card.assignee.id, current);
      } else {
        unassignedWorkload.total += 1;
        if (isCompleted) {
          unassignedWorkload.completed += 1;
        } else {
          unassignedWorkload.incomplete += 1;
        }
        if (isOverdue) {
          unassignedWorkload.overdue += 1;
        }
      }
    }

    const listTotal = list.cards.length;
    progressByList.push({
      listId: list.id,
      listTitle: list.title,
      totalCards: listTotal,
      completedCards: listCompleted,
      inProgressCards: listInProgress,
      pendingCards: listPending,
      completionPercentage: listTotal === 0 ? 0 : Math.round((listCompleted / listTotal) * 100),
    });
  }

  const totalCards = snapshot.cards.length;
  const completedCards = statusBreakdown.DONE;
  const inProgressCards = statusBreakdown.IN_PROGRESS + statusBreakdown.IN_REVIEW;
  const pendingCards = statusBreakdown.TODO;
  const completionPercentage =
    totalCards === 0 ? 0 : Math.round((completedCards / totalCards) * 100);

  overdueTasks.sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate));
  upcomingTasks.sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate));

  const teamWorkload = Array.from(workloadByMember.values()).sort(
    (a, b) => b.incomplete - a.incomplete || b.totalAssigned - a.totalAssigned
  );

  const incompleteCounts = teamWorkload.map((member) => member.incomplete);
  const maxIncomplete = incompleteCounts.length > 0 ? Math.max(...incompleteCounts) : 0;
  const minIncomplete = incompleteCounts.length > 0 ? Math.min(...incompleteCounts) : 0;
  const totalIncomplete = inProgressCards + pendingCards;

  const potentialWorkloadImbalance =
    (teamWorkload.length >= 2 &&
      maxIncomplete >= 3 &&
      maxIncomplete >= Math.max(2, minIncomplete * 2)) ||
    (totalIncomplete >= 4 && unassignedWorkload.incomplete > totalIncomplete / 2);

  return {
    calculatedAt: now.toISOString(),
    timeZone: resolvedTimeZone,
    totalCards,
    completedCards,
    inProgressCards,
    pendingCards,
    archivedCardsCount: snapshot.archivedCardsCount,
    completionPercentage,
    statusBreakdown,
    progressByList,
    overdueTasks,
    upcomingTasks,
    teamWorkload,
    unassignedWorkload,
    potentialWorkloadImbalance,
    recentActivity: snapshot.recentActivity.map((entry) => ({
      id: entry.id,
      actorName: entry.actorName,
      action: entry.action,
      description: entry.description,
      cardTitle: entry.cardTitle,
      createdAt: entry.createdAt.toISOString(),
    })),
  };
}

