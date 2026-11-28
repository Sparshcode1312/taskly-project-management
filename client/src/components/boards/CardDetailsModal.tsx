import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Activity,
  Archive,
  ArrowRightLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  Loader2,
  MessageSquare,
  Pencil,
  RotateCcw,
  Send,
  Tag,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import {
  useArchiveCard,
  useCardDetails,
  useDeleteCard,
  useDuplicateCard,
  useMoveCard,
  useUpdateCard,
} from '@/hooks/useCards';
import { useCreateComment, useDeleteComment, useUpdateComment } from '@/hooks/useComments';
import { useToggleCardLabel } from '@/hooks/useLabels';
import { formatActivityAction, getLabelColorConfig } from '@/lib/board-themes';
import { formatFullDateTime, toDateInputValue } from '@/lib/date';
import { cn, getInitials } from '@/lib/utils';
import { usePermissions } from '@/permissions/use-permissions';
import {
  cardDetailsSchema,
  commentFormSchema,
  type CardDetailsFormValues,
  type CommentFormValues,
} from '@/schemas/board.schema';
import type { BoardLabel, BoardList } from '@/types/board.types';

interface CardDetailsModalProps {
  boardId: string;
  cardId: string | null;
  lists: BoardList[];
  boardLabels: BoardLabel[];
  assignableMembers?: Array<{ id: string; name: string; email: string; avatarUrl: string | null }>;
  canEdit: boolean;
  canModerateComments: boolean;
  onClose: () => void;
  onSelectCard: (cardId: string) => void;
}

export function CardDetailsModal({
  boardId,
  cardId,
  lists,
  boardLabels,
  assignableMembers = [],
  canEdit,
  canModerateComments,
  onClose,
  onSelectCard,
}: CardDetailsModalProps) {
  const { user } = useAuth();
  const permissions = usePermissions();
  const { data: card, isLoading, isError } = useCardDetails(cardId);
  const updateCard = useUpdateCard(boardId);
  const duplicateCard = useDuplicateCard(boardId);
  const archiveCard = useArchiveCard(boardId);
  const deleteCard = useDeleteCard(boardId);
  const moveCard = useMoveCard(boardId);
  const toggleCardLabel = useToggleCardLabel(boardId, cardId ?? '');
  const createComment = useCreateComment(boardId, cardId ?? '');
  const updateComment = useUpdateComment(boardId, cardId ?? '');
  const deleteComment = useDeleteComment(boardId, cardId ?? '');

  const [targetListId, setTargetListId] = useState('');
  const [targetPosition, setTargetPosition] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = useForm<CardDetailsFormValues>({
    resolver: zodResolver(cardDetailsSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'MEDIUM',
      status: 'TODO',
      dueDate: '',
      assigneeId: '',
    },
  });

  const commentForm = useForm<CommentFormValues>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: { content: '' },
  });
  const { reset: resetCommentForm } = commentForm;

  useEffect(() => {
    setConfirmDelete(false);
    setEditingCommentId(null);
    resetCommentForm();

    if (card) {
      reset({
        title: card.title,
        description: card.description ?? '',
        priority: card.priority,
        status: card.status,
        dueDate: toDateInputValue(card.dueDate),
        assigneeId: card.assignee?.id ?? '',
      });
      setTargetListId(card.listId);
      setTargetPosition(card.position);
    }
  }, [card, reset, resetCommentForm]);

  const targetList = lists.find((l) => l.id === targetListId);
  const maxPosition = targetList
    ? targetList.id === card?.listId
      ? Math.max(0, targetList.cards.length - 1)
      : targetList.cards.length
    : 0;

  const onSave = async (values: CardDetailsFormValues) => {
    if (!card) return;

    await updateCard.mutateAsync({
      cardId: card.id,
      payload: {
        title: values.title,
        description: values.description || null,
        priority: values.priority,
        status: values.status,
        dueDate: values.dueDate ? new Date(`${values.dueDate}T12:00:00.000Z`).toISOString() : null,
        assigneeId: values.assigneeId ? values.assigneeId : null,
      },
    });
  };

  const handleMove = async () => {
    if (!card || !targetListId) return;
    await moveCard.mutateAsync({
      cardId: card.id,
      payload: {
        targetListId,
        position: Math.max(0, Math.min(targetPosition, maxPosition)),
      },
    });
  };

  const handleDuplicate = async () => {
    if (!card) return;
    const duplicated = await duplicateCard.mutateAsync({ cardId: card.id });
    onSelectCard(duplicated.id);
  };

  const handleToggleArchive = async () => {
    if (!card) return;
    await archiveCard.mutateAsync({ cardId: card.id, archived: !card.isArchived });
    if (!card.isArchived) {
      onClose();
    }
  };

  const handleDelete = async () => {
    if (!card) return;
    await deleteCard.mutateAsync(card.id);
    onClose();
  };

  const handleCreateComment = async (values: CommentFormValues) => {
    await createComment.mutateAsync(values.content);
    commentForm.reset({ content: '' });
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    const trimmed = editingCommentContent.trim();
    if (!trimmed) return;
    await updateComment.mutateAsync({ commentId, content: trimmed });
    setEditingCommentId(null);
  };

  const assignedLabelIds = new Set(card?.labels.map((l) => l.id) ?? []);

  return (
    <Dialog open={Boolean(cardId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        {isLoading ? (
          <div className="space-y-4 py-2">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        ) : isError || !card ? (
          <div className="space-y-3 py-4 text-center">
            <DialogHeader>
              <DialogTitle>Unable to load card</DialogTitle>
              <DialogDescription>
                The card could not be fetched or you may no longer have access.
              </DialogDescription>
            </DialogHeader>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            <DialogHeader>
              <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span>{card.board.workspace.name}</span>
                  <span>/</span>
                  <span>{card.board.title}</span>
                  <span>/</span>
                  <Badge variant="secondary" className="font-normal">
                    {card.list.title}
                  </Badge>
                  {card.isArchived && (
                    <Badge variant="warning" className="font-medium">
                      Archived
                    </Badge>
                  )}
                </div>
              </div>
              <DialogTitle className="sr-only">{card.title}</DialogTitle>
              <DialogDescription className="sr-only">
                Edit card details, labels, comments, and inspect activity.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSave)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="card-detail-title">Title</Label>
                <Input
                  id="card-detail-title"
                  disabled={!canEdit || card.isArchived}
                  className="text-base font-medium"
                  aria-invalid={Boolean(errors.title)}
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-xs text-destructive">{errors.title.message}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="card-detail-priority">Priority</Label>
                  <Select
                    id="card-detail-priority"
                    disabled={!canEdit || card.isArchived}
                    {...register('priority')}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="card-detail-status">Status</Label>
                  <Select
                    id="card-detail-status"
                    disabled={!canEdit || card.isArchived}
                    {...register('status')}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="card-detail-assignee">Assignee</Label>
                  <Select
                    id="card-detail-assignee"
                    disabled={!canEdit || card.isArchived}
                    {...register('assigneeId')}
                  >
                    <option value="">Unassigned</option>
                    {assignableMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="card-detail-due-date">Due date</Label>
                    {permissions.canCreateComment && !card.isArchived && (
                      <button
                        type="button"
                        onClick={() => setValue('dueDate', '', { shouldDirty: true })}
                        className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <Input
                    id="card-detail-due-date"
                    type="date"
                    disabled={!canEdit || card.isArchived}
                    {...register('dueDate')}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="card-detail-description">Description</Label>
                <Textarea
                  id="card-detail-description"
                  rows={4}
                  disabled={!canEdit || card.isArchived}
                  placeholder="Add acceptance criteria, links, or implementation notes..."
                  aria-invalid={Boolean(errors.description)}
                  {...register('description')}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description.message}</p>
                )}
              </div>

              {/* Labels section */}
              <div className="space-y-2 rounded-md border border-border bg-background p-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Labels</span>
                </div>
                {boardLabels.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No labels on this board yet. Create labels from the board toolbar.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {boardLabels.map((label) => {
                      const assigned = assignedLabelIds.has(label.id);
                      const colorCfg = getLabelColorConfig(label.color);
                      return (
                        <button
                          key={label.id}
                          type="button"
                          disabled={
                            !permissions.canAssignLabels ||
                            card.isArchived ||
                            toggleCardLabel.isPending
                          }
                          onClick={() =>
                            toggleCardLabel.mutate({ labelId: label.id, assigned })
                          }
                          className={cn(
                            'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium transition-all cursor-pointer disabled:opacity-60',
                            assigned
                              ? cn(colorCfg.badgeClass, 'ring-1 ring-primary/40')
                              : 'border-border bg-card text-muted-foreground hover:text-foreground'
                          )}
                        >
                          <span className={cn('h-2 w-2 rounded-full', colorCfg.swatchClass)} />
                          <span>{label.name}</span>
                          {assigned && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {!card.isArchived && permissions.canCreateCard && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={duplicateCard.isPending}
                        onClick={() => void handleDuplicate()}
                      >
                        {duplicateCard.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>Duplicate</span>
                      </Button>
                    )}

                    {permissions.canArchiveCard && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={archiveCard.isPending}
                        onClick={() => void handleToggleArchive()}
                      >
                        {card.isArchived ? (
                          <RotateCcw className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                        <span>{card.isArchived ? 'Restore' : 'Archive'}</span>
                      </Button>
                    )}

                    {permissions.canDeleteCard &&
                      (!confirmDelete ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => setConfirmDelete(true)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </Button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDelete(false)}
                            disabled={deleteCard.isPending}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => void handleDelete()}
                            disabled={deleteCard.isPending}
                          >
                            {deleteCard.isPending && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            <span>Confirm delete</span>
                          </Button>
                        </div>
                      ))}
                  </div>

                  {!card.isArchived && (
                    <Button type="submit" size="sm" disabled={updateCard.isPending || !isDirty}>
                      {updateCard.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{updateCard.isPending ? 'Saving...' : 'Save changes'}</span>
                    </Button>
                  )}
                </div>
              )}
            </form>

            {permissions.canMoveCard && !card.isArchived && lists.length > 0 && (
              <>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <ArrowRightLeft className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Move or reorder card</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      aria-label="Target list"
                      className="h-8 w-48 text-xs"
                      value={targetListId}
                      onChange={(e) => {
                        setTargetListId(e.target.value);
                        setTargetPosition(0);
                      }}
                    >
                      {lists.map((listOption) => (
                        <option key={listOption.id} value={listOption.id}>
                          {listOption.title}
                        </option>
                      ))}
                    </Select>

                    <Select
                      aria-label="Target position"
                      className="h-8 w-36 text-xs"
                      value={String(targetPosition)}
                      onChange={(e) => setTargetPosition(Number(e.target.value))}
                    >
                      {Array.from({ length: maxPosition + 1 }, (_, idx) => (
                        <option key={idx} value={idx}>
                          Position {idx + 1}
                        </option>
                      ))}
                    </Select>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      disabled={
                        moveCard.isPending ||
                        (targetListId === card.listId && targetPosition === card.position)
                      }
                      onClick={() => void handleMove()}
                    >
                      {moveCard.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Move card</span>
                    </Button>
                  </div>
                </div>
              </>
            )}

            <Separator />

            {/* Metadata */}
            <div className="glass-surface grid gap-2 rounded-2xl p-3 text-xs text-[#667085] sm:grid-cols-3">
              <div className="flex items-center gap-1.5">
                <UserIcon className="h-3.5 w-3.5 shrink-0 text-[#0084FF]" />
                <span className="truncate">Created by {card.creator.name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0084FF]" />
                <span className="truncate">Created {formatFullDateTime(card.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#0084FF]" />
                <span className="truncate">Updated {formatFullDateTime(card.updatedAt)}</span>
              </div>
            </div>

            {/* Comments & Activity */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="glass-surface space-y-3 rounded-2xl p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#171A21]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#0084FF]" />
                    <span>Comments ({card.comments.length})</span>
                  </div>
                </div>

                {permissions.canCreateComment && !card.isArchived && (
                  <form
                    onSubmit={commentForm.handleSubmit(handleCreateComment)}
                    className="space-y-2"
                    noValidate
                  >
                    <Textarea
                      rows={2}
                      placeholder="Write a comment..."
                      aria-label="Write a comment"
                      aria-invalid={Boolean(commentForm.formState.errors.content)}
                      {...commentForm.register('content')}
                    />
                    {commentForm.formState.errors.content && (
                      <p className="text-xs text-destructive">
                        {commentForm.formState.errors.content.message}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        size="sm"
                        className="h-7 text-xs"
                        disabled={createComment.isPending}
                      >
                        {createComment.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Send className="h-3 w-3" />
                        )}
                        <span>Post comment</span>
                      </Button>
                    </div>
                  </form>
                )}

                {card.comments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No comments yet.</p>
                ) : (
                  <ul className="max-h-56 space-y-3 overflow-y-auto pr-1">
                    {card.comments.map((comment) => {
                      const isAuthor = user?.id === comment.authorId;
                      const canDelete = isAuthor || canModerateComments;
                      const isEdited = comment.updatedAt !== comment.createdAt;
                      const isEditing = editingCommentId === comment.id;

                      return (
                        <li
                          key={comment.id}
                          className="rounded-md border border-border/70 bg-background p-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-[10px]">
                                  {getInitials(comment.author.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-foreground">
                                  {comment.author.name}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {formatFullDateTime(comment.createdAt)}
                                  {isEdited
                                    ? ` • Edited ${formatFullDateTime(comment.updatedAt)}`
                                    : ''}
                                </p>
                              </div>
                            </div>

                            {!isEditing && (isAuthor || canDelete) && (
                              <div className="flex items-center gap-1">
                                {isAuthor && (
                                  <button
                                    type="button"
                                    aria-label="Edit comment"
                                    onClick={() => {
                                      setEditingCommentId(comment.id);
                                      setEditingCommentContent(comment.content);
                                    }}
                                    className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    aria-label="Delete comment"
                                    disabled={deleteComment.isPending}
                                    onClick={() => deleteComment.mutate(comment.id)}
                                    className="rounded p-1 text-destructive hover:bg-destructive/10 cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="mt-2 space-y-2">
                              <Textarea
                                rows={2}
                                value={editingCommentContent}
                                onChange={(e) => setEditingCommentContent(e.target.value)}
                                aria-label="Edit comment content"
                              />
                              <div className="flex justify-end gap-1.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => setEditingCommentId(null)}
                                >
                                  <X className="h-3 w-3" />
                                  <span>Cancel</span>
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-7 px-2 text-xs"
                                  disabled={
                                    updateComment.isPending || !editingCommentContent.trim()
                                  }
                                  onClick={() => void handleSaveCommentEdit(comment.id)}
                                >
                                  Save
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-2 whitespace-pre-wrap text-foreground">
                              {comment.content}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="glass-surface space-y-2.5 rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#171A21]">
                  <Activity className="h-3.5 w-3.5 text-[#0084FF]" />
                  <span>Activity</span>
                </div>
                {card.activityLogs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No activity recorded yet.</p>
                ) : (
                  <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {card.activityLogs.map((entry) => (
                      <li
                        key={entry.id}
                        className="border-b border-border/50 pb-2 text-xs last:border-b-0"
                      >
                        <p className="text-foreground">
                          <span className="font-medium">{entry.actor.name}</span>{' '}
                          <span className="text-muted-foreground">
                            {formatActivityAction(entry.action, entry.description)}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatFullDateTime(entry.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
