import { useEffect, useRef } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ListChecks,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useBoardAiSummary, useGenerateBoardAiSummary } from '@/hooks/useBoards';
import { formatActivityAction } from '@/lib/board-themes';
import { formatFullDateTime, formatShortDate } from '@/lib/date';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/permissions/use-permissions';
import { getApiErrorMessage } from '@/services/api';
import type { BoardAiSummaryRecord, CardStatus } from '@/types/board.types';

interface BoardAiSummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  boardId: string;
  boardTitle: string;
}

const STATUS_LABELS: Record<CardStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  DONE: 'Done',
};

function getSeverityBadgeClass(severity: 'low' | 'medium' | 'high') {
  if (severity === 'high') return 'border-rose-200 bg-rose-50 text-rose-700';
  if (severity === 'medium') return 'border-amber-200 bg-amber-50 text-amber-800';
  return '';
}

function getClientTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

function SummaryReportContent({ summary }: { summary: BoardAiSummaryRecord }) {
  const { metrics, narrative } = summary;

  return (
    <div className="space-y-6 text-sm text-[#171A21]">
      {/* A. Executive Summary */}
      <section aria-labelledby="ai-section-executive" className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0084FF]" />
          <h3 id="ai-section-executive" className="font-display text-base font-bold">
            Executive Summary
          </h3>
        </div>
        <div className="grid gap-3 rounded-2xl border border-black/[0.08] bg-white/80 p-4 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
              Project Overview
            </p>
            <p className="leading-relaxed text-[#171A21]">
              {narrative.executiveSummary.projectOverview}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
              Overall Progress
            </p>
            <p className="leading-relaxed text-[#171A21]">
              {narrative.executiveSummary.overallProgress}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
              Recent Developments
            </p>
            <p className="leading-relaxed text-[#171A21]">
              {narrative.executiveSummary.recentDevelopments}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
              Project Condition
            </p>
            <p className="leading-relaxed text-[#171A21]">
              {narrative.executiveSummary.projectCondition}
            </p>
          </div>
        </div>
      </section>

      <Separator />

      {/* B. Progress Overview */}
      <section aria-labelledby="ai-section-progress" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0084FF]" />
            <h3 id="ai-section-progress" className="font-display text-base font-bold">
              Progress Overview
            </h3>
          </div>
          <span className="text-xs font-medium text-[#667085]">
            {metrics.completionPercentage}% complete
            {metrics.archivedCardsCount > 0
              ? ` • ${metrics.archivedCardsCount} archived excluded`
              : ''}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-black/[0.08] bg-white/80 p-3">
            <p className="text-xs font-medium text-[#667085]">Total Cards</p>
            <p className="mt-1 font-display text-2xl font-bold">{metrics.totalCards}</p>
          </div>
          <div className="rounded-xl border border-black/[0.08] bg-white/80 p-3">
            <p className="text-xs font-medium text-[#667085]">Completed</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
              {metrics.completedCards}
            </p>
          </div>
          <div className="rounded-xl border border-black/[0.08] bg-white/80 p-3">
            <p className="text-xs font-medium text-[#667085]">In Progress</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#0084FF]">
              {metrics.inProgressCards}
            </p>
          </div>
          <div className="rounded-xl border border-black/[0.08] bg-white/80 p-3">
            <p className="text-xs font-medium text-[#667085]">Pending</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#171A21]">
              {metrics.pendingCards}
            </p>
          </div>
        </div>

        <div className="space-y-1.5 rounded-xl border border-black/[0.08] bg-white/80 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#171A21]">Overall Completion</span>
            <span className="font-semibold text-[#0084FF]">
              {metrics.completionPercentage}%
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={metrics.completionPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Board completion percentage"
          >
            <div
              className="h-full rounded-full bg-[#0084FF] transition-all duration-300"
              style={{ width: `${metrics.completionPercentage}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {(Object.keys(STATUS_LABELS) as CardStatus[]).map((statusKey) => (
              <Badge key={statusKey} variant="outline" className="text-[11px]">
                {STATUS_LABELS[statusKey]}: {metrics.statusBreakdown[statusKey]}
              </Badge>
            ))}
          </div>
        </div>

        {metrics.progressByList.length > 0 && (
          <div className="space-y-2 rounded-xl border border-black/[0.08] bg-white/80 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
              Progress by List
            </p>
            <div className="space-y-2">
              {metrics.progressByList.map((list) => (
                <div
                  key={list.listId}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[#171A21]">{list.listTitle}</span>
                  <div className="flex items-center gap-3 text-[#667085]">
                    <span>
                      {list.completedCards}/{list.totalCards} done
                    </span>
                    <span className="w-10 text-right font-semibold text-[#171A21]">
                      {list.completionPercentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <Separator />

      {/* C. Overdue & Upcoming Tasks */}
      <section aria-labelledby="ai-section-schedule" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#0084FF]" />
            <h3 id="ai-section-schedule" className="font-display text-base font-bold">
              Overdue &amp; Upcoming Tasks
            </h3>
          </div>
          <span className="text-xs text-[#667085]">Timezone: {metrics.timeZone}</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                Overdue Tasks
              </span>
              <Badge
                variant="outline"
                className="border-rose-200 bg-rose-50 text-[11px] text-rose-700"
              >
                {metrics.overdueTasks.length}
              </Badge>
            </div>
            {metrics.overdueTasks.length === 0 ? (
              <p className="text-xs text-[#667085]">No overdue incomplete tasks.</p>
            ) : (
              <ul className="space-y-2">
                {metrics.overdueTasks.map((task) => (
                  <li
                    key={task.cardId}
                    className="rounded-lg border border-rose-200/70 bg-white/90 p-2.5 text-xs space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#171A21]">{task.title}</span>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {STATUS_LABELS[task.status]}
                      </Badge>
                    </div>
                    <p className="text-[#667085]">
                      Due {formatShortDate(task.dueDate)} •{' '}
                      {task.assigneeName ?? 'Unassigned'} • {task.listTitle}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-black/[0.08] bg-white/80 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#667085]">
                Upcoming (Next 7 Days)
              </span>
              <Badge variant="secondary" className="text-[11px]">
                {metrics.upcomingTasks.length}
              </Badge>
            </div>
            {metrics.upcomingTasks.length === 0 ? (
              <p className="text-xs text-[#667085]">No tasks due within the next 7 days.</p>
            ) : (
              <ul className="space-y-2">
                {metrics.upcomingTasks.map((task) => (
                  <li
                    key={task.cardId}
                    className="rounded-lg border border-black/[0.07] bg-white p-2.5 text-xs space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#171A21]">{task.title}</span>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {STATUS_LABELS[task.status]}
                      </Badge>
                    </div>
                    <p className="text-[#667085]">
                      Due {formatShortDate(task.dueDate)} •{' '}
                      {task.assigneeName ?? 'Unassigned'} • {task.listTitle}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <Separator />

      {/* D. Blockers & Risks */}
      <section aria-labelledby="ai-section-blockers" className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#FF801E]" />
          <h3 id="ai-section-blockers" className="font-display text-base font-bold">
            Blockers &amp; Risks
          </h3>
        </div>

        <p className="text-xs leading-relaxed text-[#667085]">
          {narrative.blockersAndRisks.summaryNote}
        </p>

        {narrative.blockersAndRisks.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/[0.12] bg-white/60 p-4 text-xs text-[#667085]">
            No confirmed blockers or significant risks were identified from current board data.
          </div>
        ) : (
          <div className="space-y-2.5">
            {narrative.blockersAndRisks.items.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="rounded-xl border border-black/[0.08] bg-white/85 p-3.5 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#171A21]">{item.title}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={
                        item.status === 'confirmed_fact' ? 'outline' : 'secondary'
                      }
                      className="text-[10px]"
                    >
                      {item.status === 'confirmed_fact'
                        ? 'Confirmed Fact'
                        : 'Potential Risk'}
                    </Badge>
                    <Badge
                      variant={item.severity === 'low' ? 'secondary' : 'outline'}
                      className={cn('text-[10px] capitalize', getSeverityBadgeClass(item.severity))}
                    >
                      {item.severity}
                    </Badge>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#667085]">{item.evidence}</p>
                {item.affectedTasks.length > 0 && (
                  <p className="text-[11px] text-[#667085]">
                    Affected: {item.affectedTasks.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* E. Team Workload */}
      <section aria-labelledby="ai-section-workload" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0084FF]" />
            <h3 id="ai-section-workload" className="font-display text-base font-bold">
              Team Workload
            </h3>
          </div>
          {narrative.workloadObservations.imbalanceDetected && (
            <Badge variant="warning" className="gap-1 text-[11px]">
              <AlertTriangle className="h-3 w-3" />
              <span>Workload imbalance flagged</span>
            </Badge>
          )}
        </div>

        <p className="text-xs leading-relaxed text-[#667085]">
          {narrative.workloadObservations.summary}
        </p>
        {narrative.workloadObservations.details && (
          <p className="rounded-xl border border-amber-200/80 bg-amber-50/50 px-3 py-2 text-xs text-amber-900">
            {narrative.workloadObservations.details}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.teamWorkload.map((member) => (
            <div
              key={member.memberId}
              className="rounded-xl border border-black/[0.08] bg-white/80 p-3 space-y-1.5"
            >
              <p className="truncate font-semibold text-[#171A21]">{member.memberName}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                <span>{member.totalAssigned} total</span>
                <span>•</span>
                <span className="text-emerald-700">{member.completed} done</span>
                <span>•</span>
                <span>{member.incomplete} open</span>
                {member.overdue > 0 && (
                  <>
                    <span>•</span>
                    <span className="font-medium text-rose-700">{member.overdue} overdue</span>
                  </>
                )}
              </div>
            </div>
          ))}

          <div className="rounded-xl border border-dashed border-black/[0.12] bg-white/60 p-3 space-y-1.5">
            <p className="font-semibold text-[#171A21]">Unassigned Tasks</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
              <span>{metrics.unassignedWorkload.total} total</span>
              <span>•</span>
              <span>{metrics.unassignedWorkload.incomplete} open</span>
              {metrics.unassignedWorkload.overdue > 0 && (
                <>
                  <span>•</span>
                  <span className="font-medium text-rose-700">
                    {metrics.unassignedWorkload.overdue} overdue
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <Separator />

      {/* F. Recent Activity */}
      <section aria-labelledby="ai-section-activity" className="space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#0084FF]" />
          <h3 id="ai-section-activity" className="font-display text-base font-bold">
            Recent Activity
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-[#667085]">
          {narrative.recentActivitySummary.summary}
        </p>

        {metrics.recentActivity.length === 0 ? (
          <p className="text-xs text-[#667085]">No activity records found on this board.</p>
        ) : (
          <ul className="space-y-2 rounded-xl border border-black/[0.08] bg-white/80 p-3.5">
            {metrics.recentActivity.slice(0, 6).map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/[0.05] pb-2 text-xs last:border-b-0 last:pb-0"
              >
                <span className="text-[#171A21]">
                  <strong className="font-medium">{entry.actorName}</strong>{' '}
                  <span className="text-[#667085]">
                    {formatActivityAction(entry.action, entry.description)}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-[#667085]">
                  {formatFullDateTime(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Separator />

      {/* G. Recommended Next Actions */}
      <section aria-labelledby="ai-section-actions" className="space-y-3">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-[#0084FF]" />
          <h3 id="ai-section-actions" className="font-display text-base font-bold">
            Recommended Next Actions
          </h3>
        </div>
        <ol className="space-y-2.5">
          {narrative.recommendedNextActions.map((item) => (
            <li
              key={`${item.priorityRank}-${item.action}`}
              className="flex gap-3 rounded-xl border border-black/[0.08] bg-white/85 p-3.5"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0084FF]/10 font-display text-xs font-bold text-[#0084FF]">
                {item.priorityRank}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold text-[#171A21]">{item.action}</p>
                <p className="text-xs leading-relaxed text-[#667085]">{item.rationale}</p>
                {item.targetTasks.length > 0 && (
                  <p className="text-[11px] text-[#667085]">
                    Related cards: {item.targetTasks.join(', ')}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export function BoardAiSummaryDialog({
  open,
  onOpenChange,
  boardId,
  boardTitle,
}: BoardAiSummaryDialogProps) {
  const { canGenerateAiSummary } = usePermissions();
  const persistedQuery = useBoardAiSummary(boardId, open);
  const generateMutation = useGenerateBoardAiSummary(boardId);
  const {
    mutate: triggerGenerate,
    reset: resetGenerate,
    isPending: isGenerating,
    isError: hasGenerateError,
    data: generatedData,
    error: generateError,
  } = generateMutation;
  const autoRequestedForOpenRef = useRef(false);
  const wasOpenRef = useRef(false);

  const timeZone = getClientTimeZone();

  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        autoRequestedForOpenRef.current = false;
        resetGenerate();
      }
      return;
    }

    wasOpenRef.current = true;

    if (
      canGenerateAiSummary &&
      persistedQuery.isSuccess &&
      persistedQuery.data === null &&
      !autoRequestedForOpenRef.current &&
      !isGenerating &&
      !hasGenerateError
    ) {
      autoRequestedForOpenRef.current = true;
      triggerGenerate({ refresh: false, timeZone });
    }
  }, [
    open,
    canGenerateAiSummary,
    persistedQuery.isSuccess,
    persistedQuery.data,
    isGenerating,
    hasGenerateError,
    resetGenerate,
    triggerGenerate,
    timeZone,
  ]);

  const activeSummary = generatedData ?? persistedQuery.data ?? null;
  const isInitialLoading =
    persistedQuery.isLoading || (isGenerating && !activeSummary);
  const isRefreshing = isGenerating && Boolean(activeSummary);

  const errorSource = generateError ?? persistedQuery.error;
  const errorMessage = errorSource
    ? getApiErrorMessage(errorSource, 'Unable to generate AI board summary.')
    : null;

  const handleRefresh = () => {
    if (!canGenerateAiSummary || isGenerating) return;
    triggerGenerate({ refresh: true, timeZone });
  };

  const handleRetry = () => {
    if (persistedQuery.isError && !persistedQuery.data) {
      void persistedQuery.refetch();
      return;
    }
    if (canGenerateAiSummary) {
      triggerGenerate({ refresh: true, timeZone });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[95vw] max-w-4xl flex-col overflow-hidden p-0">
        <div className="border-b border-black/[0.08] px-6 py-4">
          <DialogHeader>
            <div className="flex flex-col gap-3 pr-8 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold text-[#171A21]">
                  <Sparkles className="h-4 w-4 text-[#0084FF]" />
                  <span>AI Board Summary</span>
                </DialogTitle>
                <DialogDescription className="text-xs text-[#667085]">
                  Structured status, risks, workload, and action plan for {boardTitle}
                </DialogDescription>
              </div>

              {canGenerateAiSummary && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={isInitialLoading || isGenerating}
                >
                  {isRefreshing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>{isRefreshing ? 'Refreshing...' : 'Refresh Summary'}</span>
                </Button>
              )}
            </div>

            {activeSummary && (
              <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] text-[#667085]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>
                    Last generated {formatFullDateTime(activeSummary.generatedAt)}
                  </span>
                </span>
                {activeSummary.generatedBy && (
                  <span>by {activeSummary.generatedBy.name}</span>
                )}
                <Badge variant="outline" className="text-[10px]">
                  {activeSummary.model}
                </Badge>
                {activeSummary.isStale && (
                  <Badge variant="warning" className="text-[10px]">
                    Board updated since last summary
                  </Badge>
                )}
              </div>
            )}
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isInitialLoading ? (
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="space-y-5 py-2"
            >
              <div className="flex items-center gap-2.5 text-sm font-medium text-[#171A21]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0084FF]" />
                <span>Analyzing board lists, tasks, dates, and activity...</span>
              </div>
              <Skeleton className="h-28 w-full rounded-2xl" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
              <Skeleton className="h-36 w-full rounded-2xl" />
            </div>
          ) : errorMessage && !activeSummary ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/50 px-6 py-10 text-center"
            >
              <AlertCircle className="h-7 w-7 text-destructive" />
              <div className="space-y-1">
                <p className="font-display text-base font-semibold text-[#171A21]">
                  Could not load AI summary
                </p>
                <p className="max-w-md text-xs leading-relaxed text-[#667085]">
                  {errorMessage}
                </p>
              </div>
              <Button type="button" size="sm" onClick={handleRetry}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </Button>
            </div>
          ) : !activeSummary ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-black/[0.12] px-6 py-10 text-center">
              <Sparkles className="h-6 w-6 text-[#0084FF]" />
              <p className="font-display text-sm font-semibold text-[#171A21]">
                No AI summary generated yet
              </p>
              <p className="max-w-md text-xs text-[#667085]">
                {canGenerateAiSummary
                  ? 'Click Refresh Summary to generate an up-to-date board report.'
                  : 'Only workspace Owners and Members can generate or refresh AI board summaries.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {errorMessage && (
                <div
                  role="alert"
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-900'
                  )}
                >
                  <span>Refresh failed: {errorMessage}</span>
                  {canGenerateAiSummary && (
                    <Button type="button" variant="outline" size="sm" onClick={handleRetry}>
                      Retry
                    </Button>
                  )}
                </div>
              )}
              <SummaryReportContent summary={activeSummary} />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
