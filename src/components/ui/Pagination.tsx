import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface OffsetPaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
  onPageChange: (page: number) => void;
}

export function OffsetPagination({
  page,
  totalPages,
  totalItems,
  perPage,
  onPageChange,
}: OffsetPaginationProps) {
  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 border-t text-xs text-muted-foreground">
      <div>
        Showing <span className="font-semibold text-foreground">{from}</span> to{' '}
        <span className="font-semibold text-foreground">{to}</span> of{' '}
        <span className="font-semibold text-foreground">{totalItems}</span> results
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="h-8 gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <span className="px-2 font-medium">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="h-8 gap-1"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

interface CursorPaginationProps {
  hasMore: boolean;
  hasPrevious?: boolean;
  onNext: () => void;
  onPrev?: () => void;
}

export function CursorPagination({ hasMore, hasPrevious, onNext, onPrev }: CursorPaginationProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t text-xs text-muted-foreground">
      <div className="flex items-center gap-1">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        Cursor Paginated Stream
      </div>
      <div className="flex items-center gap-2">
        {onPrev && (
          <Button
            variant="outline"
            size="sm"
            disabled={!hasPrevious}
            onClick={onPrev}
            className="h-8 gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous Batch
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          disabled={!hasMore}
          onClick={onNext}
          className="h-8 gap-1"
        >
          Load Next Batch
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
