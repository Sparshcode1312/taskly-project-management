import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Loader2, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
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
import { Separator } from '@/components/ui/separator';
import { useCreateLabel, useDeleteLabel, useUpdateLabel } from '@/hooks/useLabels';
import { getLabelColorConfig, LABEL_COLOR_OPTIONS } from '@/lib/board-themes';
import { cn } from '@/lib/utils';
import { labelFormSchema, type LabelFormValues } from '@/schemas/board.schema';
import type { BoardLabel, LabelColor } from '@/types/board.types';

interface BoardLabelsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  boardId: string;
  labels: BoardLabel[];
  canEdit: boolean;
}

export function BoardLabelsDialog({
  open,
  onOpenChange,
  boardId,
  labels,
  canEdit,
}: BoardLabelsDialogProps) {
  const createLabel = useCreateLabel(boardId);
  const updateLabel = useUpdateLabel(boardId);
  const deleteLabel = useDeleteLabel(boardId);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState<LabelColor>('blue');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<LabelFormValues>({
    resolver: zodResolver(labelFormSchema),
    defaultValues: {
      name: '',
      color: 'blue',
    },
  });

  const selectedColor = watch('color');

  const onCreate = async (values: LabelFormValues) => {
    await createLabel.mutateAsync(values);
    reset({ name: '', color: 'blue' });
  };

  const handleStartEdit = (label: BoardLabel) => {
    setEditingId(label.id);
    setEditName(label.name);
    setEditColor(label.color);
  };

  const handleSaveEdit = async (labelId: string) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    await updateLabel.mutateAsync({
      labelId,
      payload: { name: trimmed, color: editColor },
    });
    setEditingId(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-muted-foreground" />
            <span>Board labels</span>
          </DialogTitle>
          <DialogDescription>
            Create and manage labels to categorize cards on this board.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {labels.length === 0 ? (
            <p className="glass-surface rounded-xl border-dashed border-black/[0.12] p-4 text-center text-xs text-[#667085]">
              No labels created on this board yet.
            </p>
          ) : (
            <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {labels.map((label) => {
                const cfg = getLabelColorConfig(label.color);
                const isEditing = editingId === label.id;

                return (
                  <li
                    key={label.id}
                    className="rounded-md border border-border bg-background p-2"
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-8 text-xs"
                            aria-label="Edit label name"
                          />
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 px-2.5 text-xs"
                            disabled={updateLabel.isPending || !editName.trim()}
                            onClick={() => void handleSaveEdit(label.id)}
                          >
                            Save
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel edit"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {LABEL_COLOR_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              aria-label={opt.label}
                              onClick={() => setEditColor(opt.value)}
                              className={cn(
                                'flex h-5 w-5 items-center justify-center rounded-full cursor-pointer',
                                opt.swatchClass,
                                editColor === opt.value && 'ring-2 ring-primary ring-offset-1'
                              )}
                            >
                              {editColor === opt.value && (
                                <Check className="h-3 w-3 text-white" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium',
                            cfg.badgeClass
                          )}
                        >
                          {label.name}
                        </span>
                        {canEdit && (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground"
                              aria-label={`Edit ${label.name}`}
                              onClick={() => handleStartEdit(label)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              aria-label={`Delete ${label.name}`}
                              disabled={deleteLabel.isPending}
                              onClick={() => deleteLabel.mutate(label.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {canEdit && (
            <>
              <Separator />
              <form onSubmit={handleSubmit(onCreate)} className="space-y-3" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="new-label-name">New label</Label>
                  <Input
                    id="new-label-name"
                    placeholder="e.g. Frontend, Bug, Urgent"
                    aria-invalid={Boolean(errors.name)}
                    {...register('name')}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name.message}</p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {LABEL_COLOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        title={opt.label}
                        aria-label={`Color ${opt.label}`}
                        onClick={() => setValue('color', opt.value)}
                        className={cn(
                          'flex h-6 w-6 items-center justify-center rounded-full cursor-pointer',
                          opt.swatchClass,
                          selectedColor === opt.value && 'ring-2 ring-primary ring-offset-2'
                        )}
                      >
                        {selectedColor === opt.value && (
                          <Check className="h-3.5 w-3.5 text-white" />
                        )}
                      </button>
                    ))}
                  </div>

                  <Button type="submit" size="sm" disabled={createLabel.isPending}>
                    {createLabel.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    <span>Create</span>
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

