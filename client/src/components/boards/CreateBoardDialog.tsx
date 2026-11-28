import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Loader2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { useCreateBoard } from '@/hooks/useBoards';
import { BOARD_THEME_OPTIONS } from '@/lib/board-themes';
import { cn } from '@/lib/utils';
import { createBoardSchema, type CreateBoardFormValues } from '@/schemas/board.schema';
import type { BoardSummary } from '@/types/board.types';
import type { WorkspaceSummary } from '@/types/workspace.types';

interface CreateBoardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaces: WorkspaceSummary[];
  defaultWorkspaceId?: string;
  onCreated?: (board: BoardSummary) => void;
}

export function CreateBoardDialog({
  open,
  onOpenChange,
  workspaces,
  defaultWorkspaceId,
  onCreated,
}: CreateBoardDialogProps) {
  const createBoard = useCreateBoard();

  const editableWorkspaces = workspaces.filter((ws) => ws.currentUserRole !== 'VIEWER');
  const initialWorkspaceId =
    defaultWorkspaceId && editableWorkspaces.some((ws) => ws.id === defaultWorkspaceId)
      ? defaultWorkspaceId
      : (editableWorkspaces[0]?.id ?? '');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateBoardFormValues>({
    resolver: zodResolver(createBoardSchema),
    defaultValues: {
      workspaceId: initialWorkspaceId,
      title: '',
      description: '',
      background: 'slate',
      visibility: 'WORKSPACE',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        workspaceId: initialWorkspaceId,
        title: '',
        description: '',
        background: 'slate',
        visibility: 'WORKSPACE',
      });
    }
  }, [open, initialWorkspaceId, reset]);

  const selectedBackground = watch('background');

  const onSubmit = async (values: CreateBoardFormValues) => {
    const created = await createBoard.mutateAsync({
      workspaceId: values.workspaceId,
      payload: {
        title: values.title,
        description: values.description || null,
        background: values.background,
        visibility: values.visibility,
      },
    });
    reset();
    onOpenChange(false);
    onCreated?.(created);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create board</DialogTitle>
          <DialogDescription>
            Create a project board with lists and cards inside a workspace.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="board-workspace">Workspace</Label>
            <Select
              id="board-workspace"
              aria-invalid={Boolean(errors.workspaceId)}
              {...register('workspaceId')}
            >
              {editableWorkspaces.length === 0 ? (
                <option value="">No editable workspaces available</option>
              ) : (
                editableWorkspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))
              )}
            </Select>
            {errors.workspaceId && (
              <p className="text-xs text-destructive">{errors.workspaceId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="board-title">Board title</Label>
            <Input
              id="board-title"
              placeholder="Q4 Product Launch"
              aria-invalid={Boolean(errors.title)}
              {...register('title')}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="board-description">Description (optional)</Label>
            <Textarea
              id="board-description"
              placeholder="Track engineering milestones, QA checks, and launch tasks"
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
                      title={option.label}
                      aria-label={option.label}
                      aria-pressed={isSelected}
                      onClick={() => setValue('background', option.value)}
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-md border transition-all cursor-pointer',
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
              <Label htmlFor="board-visibility">Visibility</Label>
              <Select id="board-visibility" {...register('visibility')}>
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
              disabled={createBoard.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createBoard.isPending || editableWorkspaces.length === 0}
            >
              {createBoard.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{createBoard.isPending ? 'Creating...' : 'Create board'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

