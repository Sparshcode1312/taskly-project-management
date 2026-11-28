import { Filter, X } from 'lucide-react';
import { SearchInput } from '@/components/common/SearchInput';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import type {
  BoardFilterParams,
  BoardLabel,
  CardPriority,
  DueFilter,
} from '@/types/board.types';

interface BoardFilterBarProps {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  filters: BoardFilterParams;
  labels: BoardLabel[];
  onFilterChange: (patch: Partial<BoardFilterParams>) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export function BoardFilterBar({
  searchInput,
  onSearchInputChange,
  filters,
  labels,
  onFilterChange,
  onClearFilters,
  hasActiveFilters,
}: BoardFilterBarProps) {
  return (
    <div className="glass-surface flex flex-wrap items-center gap-2.5 rounded-2xl p-3">
      <SearchInput
        value={searchInput}
        onChange={onSearchInputChange}
        placeholder="Search cards by title..."
        aria-label="Search cards by title"
        containerClassName="min-w-[200px] flex-1 sm:max-w-xs"
        className="h-8 text-xs"
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
          <Filter className="h-3.5 w-3.5" />
          <span>Filters:</span>
        </span>

        <Select
          aria-label="Filter by priority"
          className="h-8 w-32 text-xs"
          value={filters.priority ?? ''}
          onChange={(e) =>
            onFilterChange({
              priority: (e.target.value || undefined) as CardPriority | undefined,
            })
          }
        >
          <option value="">All priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="URGENT">Urgent</option>
        </Select>

        <Select
          aria-label="Filter by label"
          className="h-8 w-36 text-xs"
          value={filters.labelId ?? ''}
          onChange={(e) =>
            onFilterChange({ labelId: e.target.value || undefined })
          }
        >
          <option value="">All labels</option>
          {labels.map((label) => (
            <option key={label.id} value={label.id}>
              {label.name}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filter by due date"
          className="h-8 w-32 text-xs"
          value={filters.due ?? ''}
          onChange={(e) =>
            onFilterChange({
              due: (e.target.value || undefined) as DueFilter | undefined,
            })
          }
        >
          <option value="">Any due date</option>
          <option value="overdue">Overdue</option>
          <option value="today">Due today</option>
          <option value="week">Due this week</option>
          <option value="none">No due date</option>
        </Select>

        <Select
          aria-label="Filter by status"
          className="h-8 w-32 text-xs"
          value={filters.archived ? 'archived' : 'active'}
          onChange={(e) =>
            onFilterChange({ archived: e.target.value === 'archived' })
          }
        >
          <option value="active">Active cards</option>
          <option value="archived">Archived cards</option>
        </Select>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={onClearFilters}
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear filters</span>
          </Button>
        )}

        {hasActiveFilters && (
          <Badge variant="secondary" className="text-[11px]">
            Filtered (drag disabled)
          </Badge>
        )}
      </div>
    </div>
  );
}

