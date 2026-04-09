import { cn } from "@/lib/utils";

type StatusType = "Active" | "Expired" | "Disabled" | "Online" | "Offline";

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
}

const STATUS_CONFIG: Record<
  StatusType,
  { dot: string; label: string; bg: string; text: string }
> = {
  Active: {
    dot: "bg-[oklch(0.72_0.17_145)]",
    label: "Active",
    bg: "bg-[oklch(0.72_0.17_145/0.12)]",
    text: "text-[oklch(0.72_0.17_145)]",
  },
  Expired: {
    dot: "bg-[oklch(0.78_0.16_75)]",
    label: "Expired",
    bg: "bg-[oklch(0.78_0.16_75/0.12)]",
    text: "text-[oklch(0.78_0.16_75)]",
  },
  Disabled: {
    dot: "bg-destructive",
    label: "Disabled",
    bg: "bg-destructive/10",
    text: "text-destructive",
  },
  Online: {
    dot: "bg-[oklch(0.75_0.15_200)]",
    label: "Online",
    bg: "bg-[oklch(0.75_0.15_200/0.12)]",
    text: "text-[oklch(0.75_0.15_200)]",
  },
  Offline: {
    dot: "bg-muted-foreground",
    label: "Offline",
    bg: "bg-muted/40",
    text: "text-muted-foreground",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-mono font-medium",
        config.bg,
        config.text,
        className,
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", config.dot)} />
      {config.label}
    </span>
  );
}
