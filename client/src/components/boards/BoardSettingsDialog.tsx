import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Loader2, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { useDeleteBoard, useUpdateBoard } from '@/hooks/useBoards';
import { BOARD_THEME_OPTIONS } from '@/lib/board-themes';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/permissions/use-permissions';
import { updateBoardSchema, type UpdateBoardFormValues } from '@/schemas/board.schema';
import type { BoardDetails } from '@/types/board.types';

interface BoardSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  board: BoardDetails;
  onDeleted: (workspaceId: string) => void;
}

export function BoardSettingsDialog({
  open,
  onOpenChange,
  board,
  onDeleted,
}: BoardSettingsDialogProps) {
  const { canManageBoard, canDeleteBoard } = usePermissions();
  const updateBoard = useUpdateBoard(board.id);
  const deleteBoard = useDeleteBoard();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UpdateBoardFormValues>({
    resolver: zodResolver(updateBoardSchema),
    defaultValues: {
      title: board.title,
      description: board.description ?? '',
      background: board.background,
      visibility: board.visibility,
    },
  });

  useEffect(() => {
    if (open) {
      setConfirmDelete(false);
      reset({
        title: board.title,
        description: board.description ?? '',
        background: board.background,
        visibility: board.visibility,
      });
    }
  }, [open, board, reset]);

  const selectedBackground = watch('background');

  const onSubmit = async (values: UpdateBoardFormValues) => {
    await updateBoard.mutateAsync({
      title: values.title,
      description: values.description || null,
      background: values.background,
      visibility: values.visibility,
    });
    onOpenChange(false);
  };

  const handleDelete = async () => {
    const deleted = await deleteBoard.mutateAsync(board.id);
    onOpenChange(false);
    onDeleted(deleted.workspaceId);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Board settings</DialogTitle>
          <DialogDescription>
            Update board details, theme, and visibility.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="settings-board-title">Title</Label>
            <Input
              id="settings-board-title"
              disabled={!canManageBoard}
              aria-invalid={Boolean(errors.title)}
              {...register('title')}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-board-description">Description</Label>
            <Textarea
              id="settings-board-description"
              disabled={!canManageBoard}
              aria-invalid={Boolean(errors.description)}
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Theme</Label>
              <div className="flex flex-wrap gap-2 pt-1">
                {BOARD_THEME_OPTIONS.map((option) => {
                  const isSelected = selectedBackground === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={!canManageBoard}
                      title={option.label}
                      aria-label={option.label}
                      onClick={() => setValue('background', option.value)}
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-md border transition-all cursor-pointer disabled:opacity-50',
                        option.swatchClass,
                        isSelected
                          ? 'ring-2 ring-primary ring-offset-2 border-transparent'
                          : 'border-black/10 opacity-85 hover:opacity-100'
                      )}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-board-visibility">Visibility</Label>
              <Select
                id="settings-board-visibility"
                disabled={!canManageBoard}
                {...register('visibility')}
              >
                <option value="WORKSPACE">Workspace members</option>
                <option value="PRIVATE">Private (board members only)</option>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={updateBoard.isPending}
            >
              Close
            </Button>
            {canManageBoard && (
              <Button type="submit" disabled={updateBoard.isPending}>
                {updateBoard.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{updateBoard.isPending ? 'Saving...' : 'Save changes'}</span>
              </Button>
            )}
          </DialogFooter>
        </form>

        {canDeleteBoard && (
          <>
            <Separator />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-destructive">Delete board</p>
                <p className="text-xs text-muted-foreground">
                  Permanently removes this board and all its lists and cards.
                </p>
              </div>
              {!confirmDelete ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete board</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleteBoard.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleDelete()}
                    disabled={deleteBoard.isPending}
                  >
                    {deleteBoard.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Confirm delete</span>
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

