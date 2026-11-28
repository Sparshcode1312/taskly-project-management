import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  useArchiveCard,
  useCreateCard,
  useDeleteCard,
  useDuplicateCard,
} from '@/hooks/useCards';
import { useDeleteList, useReorderList, useUpdateList } from '@/hooks/useLists';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/permissions/use-permissions';
import {
  cardCreateSchema,
  listFormSchema,
  type CardCreateFormValues,
  type ListFormValues,
} from '@/schemas/board.schema';
import type { BoardList } from '@/types/board.types';
import { BoardTaskCard } from './BoardTaskCard';

interface BoardListColumnProps {
  boardId: string;
  list: BoardList;
  index: number;
  totalLists: number;
  canEdit: boolean;
  dndEnabled?: boolean;
  isOverlay?: boolean;
  isActiveCardDrag?: boolean;
  onSelectCard: (cardId: string) => void;
}

export function BoardListColumn({
  boardId,
  list,
  index,
  totalLists,
  canEdit,
  dndEnabled = false,
  isOverlay = false,
  isActiveCardDrag = false,
  onSelectCard,
}: BoardListColumnProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [confirmDeleteList, setConfirmDeleteList] = useState(false);

  const updateList = useUpdateList(boardId);
  const deleteList = useDeleteList(boardId);
  const reorderList = useReorderList(boardId);
  const createCard = useCreateCard(boardId);
  const duplicateCard = useDuplicateCard(boardId);
  const archiveCard = useArchiveCard(boardId);
  const deleteCard = useDeleteCard(boardId);
  const {
    canManageLists,
    canCreateCard,
    canMoveCard,
    canArchiveCard,
    canDeleteCard,
  } = usePermissions();

  const {
    attributes,
    listeners,
    setNodeRef: setSortableNodeRef,
    transform,
    transition,
    isDragging: isListDragging,
  } = useSortable({
    id: `list:${list.id}`,
    disabled: !dndEnabled || !canManageLists || isOverlay,
    data: {
      type: 'list',
      list,
    },
  });

  const { setNodeRef: setDropZoneRef, isOver: isOverDropZone } = useDroppable({
    id: `list-drop:${list.id}`,
    disabled: !dndEnabled || !canMoveCard || isOverlay,
    data: {
      type: 'list-container',
      listId: list.id,
    },
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Translate.toString(transform),
        transition,
      };

  const renameForm = useForm<ListFormValues>({
    resolver: zodResolver(listFormSchema),
    defaultValues: { title: list.title },
  });

  const cardForm = useForm<CardCreateFormValues>({
    resolver: zodResolver(cardCreateSchema),
    defaultValues: { title: '', priority: 'MEDIUM' },
  });

  const handleRenameSubmit = async (values: ListFormValues) => {
    if (values.title === list.title) {
      setIsRenaming(false);
      return;
    }
    await updateList.mutateAsync({ listId: list.id, payload: { title: values.title } });
    setIsRenaming(false);
  };

  const handleCreateCardSubmit = async (values: CardCreateFormValues) => {
    await createCard.mutateAsync({
      listId: list.id,
      payload: {
        title: values.title,
        priority: values.priority,
      },
    });
    cardForm.reset({ title: '', priority: 'MEDIUM' });
    setIsAddingCard(false);
  };

  const cardSortableIds = list.cards.map((card) => `card:${card.id}`);

  return (
    <section
      ref={isOverlay ? undefined : setSortableNodeRef}
      style={style}
      aria-label={`List ${list.title}`}
      className={cn(
        'glass-surface flex max-h-[calc(100vh-16rem)] w-72 shrink-0 flex-col rounded-2xl transition-all duration-200',
        isListDragging && 'opacity-40 ring-1 ring-[#0084FF]/40',
        isOverlay && 'shadow-2xl ring-2 ring-[#0084FF]/30',
        isActiveCardDrag &&
          isOverDropZone &&
          'border-[#0084FF]/50 bg-[#0084FF]/[0.05] ring-2 ring-[#0084FF]/25'
      )}
    >
      {/* List header */}
      <div className="flex items-center justify-between gap-1.5 px-2.5 py-2.5">
        {isRenaming ? (
          <form
            onSubmit={renameForm.handleSubmit(handleRenameSubmit)}
            className="flex flex-1 flex-col gap-1"
          >
            <div className="flex items-center gap-1.5">
              <Input
                autoFocus
                className="h-8 text-sm font-medium"
                aria-label="List title"
                aria-invalid={Boolean(renameForm.formState.errors.title)}
                {...renameForm.register('title')}
              />
              <Button
                type="submit"
                size="sm"
                className="h-8 px-2"
                disabled={updateList.isPending}
              >
                Save
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => {
                  renameForm.reset({ title: list.title });
                  setIsRenaming(false);
                }}
                aria-label="Cancel rename"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
            {renameForm.formState.errors.title && (
              <p className="text-[11px] text-destructive">
                {renameForm.formState.errors.title.message}
              </p>
            )}
          </form>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              {dndEnabled && canManageLists && (
                <button
                  type="button"
                  {...attributes}
                  {...listeners}
                  aria-label={`Drag list ${list.title}`}
                  className="shrink-0 rounded p-1 text-muted-foreground/70 hover:bg-card hover:text-foreground cursor-grab active:cursor-grabbing touch-manipulation"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </button>
              )}
              <h2 className="truncate text-sm font-semibold text-foreground">{list.title}</h2>
              <Badge variant="outline" className="px-1.5 py-0 text-[11px]">
                {list.cards.length}
              </Badge>
            </div>

            {canManageLists && !isOverlay && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground"
                    aria-label={`Actions for ${list.title}`}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() => {
                      renameForm.reset({ title: list.title });
                      setIsRenaming(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Rename list</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={index === 0 || reorderList.isPending}
                    onSelect={() =>
                      reorderList.mutate({ listId: list.id, position: index - 1 })
                    }
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Move left</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={index >= totalLists - 1 || reorderList.isPending}
                    onSelect={() =>
                      reorderList.mutate({ listId: list.id, position: index + 1 })
                    }
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>Move right</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setConfirmDeleteList(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete list</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        )}
      </div>

      {confirmDeleteList && (
        <div className="mx-2.5 mb-2 flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-2.5 py-2 text-xs">
          <span className="font-medium text-destructive">Delete list & cards?</span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={() => setConfirmDeleteList(false)}
              disabled={deleteList.isPending}
            >
              No
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-6 px-2 text-xs"
              disabled={deleteList.isPending}
              onClick={() => deleteList.mutate(list.id)}
            >
              Yes
            </Button>
          </div>
        </div>
      )}

      {/* Cards stack / drop zone */}
      <div
        ref={isOverlay ? undefined : setDropZoneRef}
        className="flex-1 space-y-2 overflow-y-auto px-2.5 pb-2 min-h-[3.5rem]"
      >
        <SortableContext items={cardSortableIds} strategy={verticalListSortingStrategy}>
          {list.cards.length === 0 ? (
            <div
              className={cn(
                'rounded-md border border-dashed px-3 py-5 text-center text-xs transition-colors',
                isActiveCardDrag && isOverDropZone
                  ? 'border-primary bg-primary/10 text-primary font-medium'
                  : 'border-border/80 bg-card/50 text-muted-foreground'
              )}
            >
              {isActiveCardDrag ? 'Drop card here' : 'No cards in this list'}
            </div>
          ) : (
            list.cards.map((card) => (
              <BoardTaskCard
                key={card.id}
                card={card}
                canEdit={canEdit}
                dndEnabled={dndEnabled && canMoveCard}
                onSelect={onSelectCard}
                onDuplicate={
                  canCreateCard ? (id) => duplicateCard.mutate({ cardId: id }) : undefined
                }
                onArchive={
                  canArchiveCard
                    ? (id, archived) => archiveCard.mutate({ cardId: id, archived })
                    : undefined
                }
                onDelete={canDeleteCard ? (id) => deleteCard.mutate(id) : undefined}
              />
            ))
          )}
        </SortableContext>
      </div>

      {/* Add card composer */}
      {canCreateCard && !isOverlay && (
        <div className="border-t border-black/[0.06] p-2.5">
          {isAddingCard ? (
            <form
              onSubmit={cardForm.handleSubmit(handleCreateCardSubmit)}
              className="space-y-2 rounded-xl border border-black/[0.08] bg-white/95 p-2.5 shadow-xs"
              noValidate
            >
              <Input
                autoFocus
                placeholder="Enter card title..."
                aria-label="Card title"
                aria-invalid={Boolean(cardForm.formState.errors.title)}
                {...cardForm.register('title')}
              />
              {cardForm.formState.errors.title && (
                <p className="text-xs text-destructive">
                  {cardForm.formState.errors.title.message}
                </p>
              )}

              <div className="flex items-center justify-between gap-2">
                <Select
                  aria-label="Card priority"
                  className="h-8 w-28 text-xs"
                  {...cardForm.register('priority')}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </Select>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2"
                    onClick={() => {
                      cardForm.reset();
                      setIsAddingCard(false);
                    }}
                    disabled={createCard.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="h-8"
                    disabled={createCard.isPending}
                  >
                    {createCard.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Add</span>
                  </Button>
                </div>
              </div>
            </form>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start rounded-xl text-[#667085] hover:bg-white/90 hover:text-[#171A21]"
              onClick={() => setIsAddingCard(true)}
            >
              <Plus className="h-4 w-4" />
              <span>Add a card</span>
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
