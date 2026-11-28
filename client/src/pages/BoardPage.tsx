import { useEffect, useMemo, useRef, useState } from 'react';
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Activity,
  AlertCircle,
  Calendar,
  ChevronRight,
  Eye,
  Loader2,
  Lock,
  Plus,
  SearchX,
  Settings,
  Sparkles,
  Star,
  Tag,
  Users,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BoardActivityPanel } from '@/components/boards/BoardActivityPanel';
import { BoardAiSummaryDialog } from '@/components/boards/BoardAiSummaryDialog';
import { BoardFilterBar } from '@/components/boards/BoardFilterBar';
import { BoardLabelsDialog } from '@/components/boards/BoardLabelsDialog';
import { BoardListColumn } from '@/components/boards/BoardListColumn';
import { BoardSettingsDialog } from '@/components/boards/BoardSettingsDialog';
import { BoardTaskCard } from '@/components/boards/BoardTaskCard';
import { CardDetailsModal } from '@/components/boards/CardDetailsModal';
import { EmptyState } from '@/components/common/EmptyState';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useBoardDetails, useToggleBoardStar } from '@/hooks/useBoards';
import { useMoveCard } from '@/hooks/useCards';
import { useCreateList, useReorderList } from '@/hooks/useLists';
import { getBoardTheme } from '@/lib/board-themes';
import { formatShortDate } from '@/lib/date';
import { cn, getInitials } from '@/lib/utils';
import { PermissionProvider } from '@/permissions/permission-context';
import { usePermissions } from '@/permissions/use-permissions';
import { listFormSchema, type ListFormValues } from '@/schemas/board.schema';
import { getApiErrorMessage } from '@/services/api';
import type { BoardDetails, BoardFilterParams, BoardList, CardSummary } from '@/types/board.types';

type ActiveDragState =
  | { type: 'list'; list: BoardList }
  | { type: 'card'; card: CardSummary }
  | null;

interface BoardContentProps {
  board: BoardDetails;
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  filters: BoardFilterParams;
  onFilterChange: (patch: Partial<BoardFilterParams>) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

function BoardContent({
  board,
  searchInput,
  onSearchInputChange,
  filters,
  onFilterChange,
  onClearFilters,
  hasActiveFilters,
}: BoardContentProps) {
  const navigate = useNavigate();
  const {
    isViewer,
    canManageLists,
    canMoveCard,
    canUpdateCard,
    canManageLabels,
    canManageBoard,
    canModerateComments,
    canViewActivity,
  } = usePermissions();

  const toggleStar = useToggleBoardStar();
  const createList = useCreateList(board.id);
  const reorderList = useReorderList(board.id);
  const moveCard = useMoveCard(board.id);

  const [localLists, setLocalLists] = useState<BoardList[]>(board.lists);
  const [activeDrag, setActiveDrag] = useState<ActiveDragState>(null);
  const dragOriginRef = useRef<{ listId: string; position: number } | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [labelsOpen, setLabelsOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [aiSummaryOpen, setAiSummaryOpen] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [isAddingList, setIsAddingList] = useState(false);

  useEffect(() => {
    if (!activeDrag) {
      setLocalLists(board.lists);
    }
  }, [board.lists, activeDrag]);

  const dndEnabled = (canMoveCard || canManageLists) && !hasActiveFilters;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: dndEnabled ? 6 : 99999 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const listForm = useForm<ListFormValues>({
    resolver: zodResolver(listFormSchema),
    defaultValues: { title: '' },
  });

  const totalMatchingCards = useMemo(
    () => localLists.reduce((sum, list) => sum + list.cards.length, 0),
    [localLists]
  );

  const theme = getBoardTheme(board.background);

  const findListIndexByCardDndId = (lists: BoardList[], cardDndId: string): number => {
    const rawId = cardDndId.replace(/^card:/, '');
    return lists.findIndex((list) => list.cards.some((c) => c.id === rawId));
  };

  const resolveOverListId = (
    lists: BoardList[],
    overId: string,
    overData: Record<string, unknown> | undefined
  ): string | null => {
    if (overData?.type === 'list' && overData.list) {
      return (overData.list as BoardList).id;
    }
    if (overData?.type === 'list-container' && typeof overData.listId === 'string') {
      return overData.listId;
    }
    if (overId.startsWith('list-drop:')) {
      return overId.replace(/^list-drop:/, '');
    }
    if (overId.startsWith('list:')) {
      return overId.replace(/^list:/, '');
    }
    if (overId.startsWith('card:')) {
      const idx = findListIndexByCardDndId(lists, overId);
      return idx !== -1 ? lists[idx].id : null;
    }
    return null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    if (!dndEnabled) return;
    const data = event.active.data.current as
      | { type: 'list'; list: BoardList }
      | { type: 'card'; card: CardSummary }
      | undefined;

    if (!data) return;

    if (data.type === 'list' && canManageLists) {
      setActiveDrag({ type: 'list', list: data.list });
      dragOriginRef.current = null;
      return;
    }

    if (data.type === 'card' && canMoveCard) {
      setActiveDrag({ type: 'card', card: data.card });
      const listIndex = localLists.findIndex((l) =>
        l.cards.some((c) => c.id === data.card.id)
      );
      const cardIndex =
        listIndex !== -1
          ? localLists[listIndex].cards.findIndex((c) => c.id === data.card.id)
          : 0;
      if (listIndex !== -1) {
        dragOriginRef.current = {
          listId: localLists[listIndex].id,
          position: cardIndex,
        };
      }
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over || activeDrag?.type !== 'card' || !canMoveCard) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const activeRawId = activeId.replace(/^card:/, '');

    setLocalLists((prevLists) => {
      const sourceListIndex = findListIndexByCardDndId(prevLists, activeId);
      const targetListId = resolveOverListId(
        prevLists,
        overId,
        over.data.current as Record<string, unknown> | undefined
      );

      if (sourceListIndex === -1 || !targetListId) {
        return prevLists;
      }

      const targetListIndex = prevLists.findIndex((l) => l.id === targetListId);
      if (targetListIndex === -1 || sourceListIndex === targetListIndex) {
        return prevLists;
      }

      const sourceList = prevLists[sourceListIndex];
      const targetList = prevLists[targetListIndex];
      const movingCard = sourceList.cards.find((c) => c.id === activeRawId);
      if (!movingCard) return prevLists;

      let insertIndex = targetList.cards.length;
      if (overId.startsWith('card:')) {
        const overRawId = overId.replace(/^card:/, '');
        const overCardIdx = targetList.cards.findIndex((c) => c.id === overRawId);
        if (overCardIdx !== -1) {
          insertIndex = overCardIdx;
        }
      }

      const nextSourceCards = sourceList.cards.filter((c) => c.id !== activeRawId);
      const nextTargetCards = [...targetList.cards];
      nextTargetCards.splice(insertIndex, 0, { ...movingCard, listId: targetList.id });

      return prevLists.map((list, idx) => {
        if (idx === sourceListIndex) {
          return { ...list, cards: nextSourceCards };
        }
        if (idx === targetListIndex) {
          return { ...list, cards: nextTargetCards };
        }
        return list;
      });
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const currentDrag = activeDrag;
    const origin = dragOriginRef.current;

    setActiveDrag(null);
    dragOriginRef.current = null;

    if (!over || !currentDrag) {
      setLocalLists(board.lists);
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    if (currentDrag.type === 'list' && canManageLists) {
      const activeListId = activeId.replace(/^list:/, '');
      const targetListId = resolveOverListId(
        localLists,
        overId,
        over.data.current as Record<string, unknown> | undefined
      );
      if (!targetListId || activeListId === targetListId) return;

      const oldIndex = localLists.findIndex((l) => l.id === activeListId);
      const newIndex = localLists.findIndex((l) => l.id === targetListId);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

      setLocalLists((prev) => arrayMove(prev, oldIndex, newIndex));
      reorderList.mutate({ listId: activeListId, position: newIndex });
      return;
    }

    if (currentDrag.type === 'card' && canMoveCard) {
      const cardId = activeId.replace(/^card:/, '');
      const currentListIndex = findListIndexByCardDndId(localLists, activeId);
      if (currentListIndex === -1) {
        setLocalLists(board.lists);
        return;
      }

      const currentList = localLists[currentListIndex];
      const currentCardIndex = currentList.cards.findIndex((c) => c.id === cardId);
      let finalPosition = currentCardIndex;

      if (overId.startsWith('card:')) {
        const overRawId = overId.replace(/^card:/, '');
        const overCardIndex = currentList.cards.findIndex((c) => c.id === overRawId);
        if (overCardIndex !== -1 && overCardIndex !== currentCardIndex) {
          finalPosition = overCardIndex;
          setLocalLists((prev) =>
            prev.map((list, idx) =>
              idx === currentListIndex
                ? { ...list, cards: arrayMove(list.cards, currentCardIndex, overCardIndex) }
                : list
            )
          );
        }
      }

      const changed =
        !origin ||
        origin.listId !== currentList.id ||
        origin.position !== finalPosition;

      if (changed) {
        moveCard.mutate({
          cardId,
          payload: {
            targetListId: currentList.id,
            position: finalPosition,
          },
        });
      }
    }
  };

  const handleDragCancel = () => {
    setActiveDrag(null);
    dragOriginRef.current = null;
    setLocalLists(board.lists);
  };

  const handleCreateList = async (values: ListFormValues) => {
    await createList.mutateAsync({ title: values.title });
    listForm.reset();
    setIsAddingList(false);
  };

  const listSortableIds = localLists.map((list) => `list:${list.id}`);

  return (
    <div className="space-y-4">
      {/* Board header */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className={cn('h-1.5 w-full', theme.accentBarClass)} />
        <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1 text-xs text-[#667085]"
            >
              <Link to="/dashboard" className="transition-colors hover:text-[#171A21]">
                Dashboard
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link
                to={`/workspaces/${board.workspace.id}`}
                className="truncate transition-colors hover:text-[#171A21]"
              >
                {board.workspace.name}
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="truncate font-medium text-[#171A21]">{board.title}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#171A21]">
                {board.title}
              </h1>
              {board.visibility === 'PRIVATE' && (
                <Badge variant="outline" className="gap-1 text-xs">
                  <Lock className="h-3 w-3" />
                  <span>Private</span>
                </Badge>
              )}
              {isViewer && (
                <Badge variant="outline" className="gap-1 text-xs">
                  <Eye className="h-3 w-3" />
                  <span>Read-only</span>
                </Badge>
              )}
            </div>

            {board.description && (
              <p className="max-w-2xl text-sm text-muted-foreground">{board.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
              <span>Owner: {board.createdBy.name}</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>Created {formatShortDate(board.createdAt)}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Members summary */}
            <div className="flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white/80 px-2.5 py-1.5 backdrop-blur-sm">
              <Users className="h-3.5 w-3.5 text-[#0084FF]" />
              <div className="flex -space-x-1.5">
                {board.members.slice(0, 4).map((member) => (
                  <Avatar key={member.id} className="h-6 w-6 border-white">
                    <AvatarFallback className="text-[10px]">
                      {getInitials(member.user.name)}
                    </AvatarFallback>
                  </Avatar>
                ))}
              </div>
              <span className="text-xs font-medium text-[#667085]">{board.members.length}</span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={board.isStarred ? 'Unstar board' : 'Star board'}
              onClick={() =>
                toggleStar.mutate({ boardId: board.id, starred: !board.isStarred })
              }
            >
              <Star
                className={cn(
                  'h-4 w-4',
                  board.isStarred ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground'
                )}
              />
              <span>{board.isStarred ? 'Starred' : 'Star'}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLabelsOpen(true)}
            >
              <Tag className="h-4 w-4" />
              <span>Labels</span>
            </Button>

            {canViewActivity && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActivityOpen(true)}
              >
                <Activity className="h-4 w-4" />
                <span>Activity</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAiSummaryOpen(true)}
            >
              <Sparkles className="h-4 w-4 text-[#0084FF]" />
              <span>AI Summary</span>
            </Button>

            {canManageBoard && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <BoardFilterBar
        searchInput={searchInput}
        onSearchInputChange={onSearchInputChange}
        filters={filters}
        labels={board.labels}
        onFilterChange={onFilterChange}
        onClearFilters={onClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {hasActiveFilters && totalMatchingCards === 0 && (
        <EmptyState
          icon={SearchX}
          title="No cards match these filters"
          description="Try adjusting your search text, priority, label, or due date filters."
          action={
            <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
              Clear all filters
            </Button>
          }
        />
      )}

      {/* Horizontal lists canvas with dnd-kit */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div
          className={cn(
            'flex min-h-[28rem] items-start gap-4 overflow-x-auto rounded-2xl border border-black/[0.08] p-4 scroll-smooth shadow-[inset_0_1px_1px_rgba(255,255,255,0.6)]',
            theme.canvasBgClass
          )}
        >
          <SortableContext
            items={listSortableIds}
            strategy={horizontalListSortingStrategy}
          >
            {localLists.map((list, index) => (
              <BoardListColumn
                key={list.id}
                boardId={board.id}
                list={list}
                index={index}
                totalLists={localLists.length}
                canEdit={canUpdateCard}
                dndEnabled={dndEnabled}
                isActiveCardDrag={activeDrag?.type === 'card'}
                onSelectCard={setSelectedCardId}
              />
            ))}
          </SortableContext>

          {canManageLists && !hasActiveFilters && (
            <div className="w-72 shrink-0">
              {isAddingList ? (
                <form
                  onSubmit={listForm.handleSubmit(handleCreateList)}
                  className="glass-panel space-y-2 rounded-2xl p-3"
                  noValidate
                >
                  <Input
                    autoFocus
                    placeholder="Enter list title..."
                    aria-label="New list title"
                    aria-invalid={Boolean(listForm.formState.errors.title)}
                    {...listForm.register('title')}
                  />
                  {listForm.formState.errors.title && (
                    <p className="text-xs text-destructive">
                      {listForm.formState.errors.title.message}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        listForm.reset();
                        setIsAddingList(false);
                      }}
                      disabled={createList.isPending}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={createList.isPending}>
                      {createList.isPending && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Add list</span>
                    </Button>
                  </div>
                </form>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="glass-surface w-full justify-start rounded-2xl border-dashed border-black/[0.14] text-[#667085] hover:border-[#0084FF]/35 hover:text-[#171A21]"
                  onClick={() => setIsAddingList(true)}
                >
                  <Plus className="h-4 w-4 text-[#0084FF]" />
                  <span>Add another list</span>
                </Button>
              )}
            </div>
          )}

          {board.lists.length === 0 && !canManageLists && (
            <p className="text-sm text-muted-foreground">This board has no lists yet.</p>
          )}
        </div>

        <DragOverlay>
          {activeDrag?.type === 'card' ? (
            <div className="w-68">
              <BoardTaskCard
                card={activeDrag.card}
                canEdit={false}
                isOverlay
                onSelect={() => {}}
              />
            </div>
          ) : activeDrag?.type === 'list' ? (
            <BoardListColumn
              boardId={board.id}
              list={activeDrag.list}
              index={0}
              totalLists={1}
              canEdit={false}
              isOverlay
              onSelectCard={() => {}}
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      <BoardSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        board={board}
        onDeleted={(workspaceId) => navigate(`/workspaces/${workspaceId}`, { replace: true })}
      />

      <BoardLabelsDialog
        open={labelsOpen}
        onOpenChange={setLabelsOpen}
        boardId={board.id}
        labels={board.labels}
        canEdit={canManageLabels}
      />

      <BoardActivityPanel
        open={activityOpen}
        onOpenChange={setActivityOpen}
        boardId={board.id}
        canEdit={canUpdateCard}
        onSelectCard={setSelectedCardId}
      />

      <BoardAiSummaryDialog
        open={aiSummaryOpen}
        onOpenChange={setAiSummaryOpen}
        boardId={board.id}
        boardTitle={board.title}
      />

      <CardDetailsModal
        boardId={board.id}
        cardId={selectedCardId}
        lists={board.lists}
        boardLabels={board.labels}
        assignableMembers={
          board.assignableMembers ?? board.members.map((member) => member.user)
        }
        canEdit={canUpdateCard}
        canModerateComments={canModerateComments}
        onClose={() => setSelectedCardId(null)}
        onSelectCard={setSelectedCardId}
      />
    </div>
  );
}

export function BoardPage() {
  const { boardId } = useParams<{ boardId: string }>();

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState<BoardFilterParams>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setFilters((prev) => ({
        ...prev,
        q: trimmed || undefined,
      }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const hasActiveFilters = Boolean(
    filters.q || filters.priority || filters.labelId || filters.due || filters.archived
  );

  const { data: board, isLoading, isError, error, refetch } = useBoardDetails(
    boardId,
    hasActiveFilters ? filters : undefined
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-full" />
        <div className="flex gap-4 overflow-x-auto pb-2">
          <Skeleton className="h-80 w-72 shrink-0" />
          <Skeleton className="h-80 w-72 shrink-0" />
          <Skeleton className="h-80 w-72 shrink-0" />
        </div>
      </div>
    );
  }

  if (isError || !board) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircle className="h-6 w-6 text-destructive" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">Board unavailable</p>
            <p className="text-xs text-muted-foreground">
              {getApiErrorMessage(error, 'This board could not be loaded.')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard">Back to dashboard</Link>
            </Button>
            <Button type="button" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const resolvedRole =
    board.permissions.role ??
    (board.permissions.canAdmin
      ? 'OWNER'
      : board.permissions.canEdit
        ? 'MEMBER'
        : 'VIEWER');

  return (
    <PermissionProvider
      role={resolvedRole}
      overrides={{
        ...board.permissions,
        canEditBoard: board.permissions.canEdit,
      }}
    >
      <BoardContent
        board={board}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        filters={filters}
        onFilterChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onClearFilters={() => {
          setSearchInput('');
          setFilters({});
        }}
        hasActiveFilters={hasActiveFilters}
      />
    </PermissionProvider>
  );
}
