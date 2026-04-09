import { cn } from "@/lib/utils";

const ROW_WIDTHS = [
  "w-32",
  "w-24",
  "w-24",
  "w-20",
  "w-16",
  "w-20",
  "w-16",
  "w-12",
] as const;
const HEAD_WIDTHS = [
  "w-24",
  "w-20",
  "w-20",
  "w-16",
  "w-12",
  "w-20",
  "w-16",
  "w-12",
] as const;

const COLUMN_IDS = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const ROW_IDS = [
  "r1",
  "r2",
  "r3",
  "r4",
  "r5",
  "r6",
  "r7",
  "r8",
  "r9",
  "r10",
] as const;

interface SkeletonRowProps {
  columns: number;
}

function SkeletonRow({ columns }: SkeletonRowProps) {
  return (
    <div className="flex gap-4 items-center py-3 border-b border-border/50">
      {COLUMN_IDS.slice(0, columns).map((id, i) => (
        <div
          key={id}
          className={cn(
            "h-3 rounded-sm bg-muted animate-pulse",
            ROW_WIDTHS[i] ?? "w-20",
          )}
        />
      ))}
    </div>
  );
}

interface LoadingStateProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export function LoadingState({
  rows = 6,
  columns = 5,
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn("w-full", className)}
      aria-label="Loading data"
      data-ocid="loading-state"
    >
      <div className="flex gap-4 items-center py-3 border-b border-border mb-1">
        {COLUMN_IDS.slice(0, columns).map((id, i) => (
          <div
            key={id}
            className={cn(
              "h-2.5 rounded-sm bg-muted-foreground/20",
              HEAD_WIDTHS[i] ?? "w-20",
            )}
          />
        ))}
      </div>
      {ROW_IDS.slice(0, rows).map((id) => (
        <SkeletonRow key={id} columns={columns} />
      ))}
    </div>
  );
}

interface CardSkeletonProps {
  className?: string;
}

export function CardSkeleton({ className }: CardSkeletonProps) {
  return (
    <div
      className={cn("device-card p-4 space-y-3 animate-pulse", className)}
      data-ocid="card-skeleton"
    >
      <div className="h-3 w-32 bg-muted rounded-sm" />
      <div className="h-6 w-16 bg-muted/70 rounded-sm" />
      <div className="flex gap-3">
        <div className="h-2.5 w-20 bg-muted/50 rounded-sm" />
        <div className="h-2.5 w-16 bg-muted/50 rounded-sm" />
      </div>
    </div>
  );
}
