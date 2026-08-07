import { cn } from '@/lib/utils';

interface DiffViewerProps {
  before: Record<string, any>;
  after: Record<string, any>;
  className?: string;
}

export function DiffViewer({ before = {}, after = {}, className }: DiffViewerProps) {
  // Collect all unique keys
  const allKeys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));

  if (allKeys.length === 0) {
    return <div className="text-sm italic text-muted-foreground">No property changes recorded.</div>;
  }

  return (
    <div className={cn('rounded-lg border overflow-hidden font-mono text-xs', className)}>
      <div className="grid grid-cols-12 bg-muted/70 px-4 py-2 border-b font-sans font-semibold text-muted-foreground">
        <div className="col-span-4">Property</div>
        <div className="col-span-4 border-l pl-3 text-rose-600 dark:text-rose-400">Previous Value (Before)</div>
        <div className="col-span-4 border-l pl-3 text-emerald-600 dark:text-emerald-400">New Value (After)</div>
      </div>
      <div className="divide-y divide-border bg-card">
        {allKeys.map((key) => {
          const prevVal = before[key];
          const newVal = after[key];
          const isChanged = JSON.stringify(prevVal) !== JSON.stringify(newVal);

          return (
            <div
              key={key}
              className={cn(
                'grid grid-cols-12 px-4 py-2.5 items-center transition-colors',
                isChanged ? 'bg-amber-500/5 dark:bg-amber-500/10' : ''
              )}
            >
              <div className="col-span-4 font-semibold text-foreground font-sans truncate pr-2" title={key}>
                {key}
              </div>
              <div className="col-span-4 border-l pl-3 text-rose-600 dark:text-rose-400 break-all">
                {prevVal !== undefined ? (
                  typeof prevVal === 'object' ? JSON.stringify(prevVal) : String(prevVal)
                ) : (
                  <span className="text-muted-foreground italic">&lt;undefined&gt;</span>
                )}
              </div>
              <div className="col-span-4 border-l pl-3 text-emerald-600 dark:text-emerald-400 break-all font-semibold">
                {newVal !== undefined ? (
                  typeof newVal === 'object' ? JSON.stringify(newVal) : String(newVal)
                ) : (
                  <span className="text-muted-foreground italic">&lt;undefined&gt;</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
