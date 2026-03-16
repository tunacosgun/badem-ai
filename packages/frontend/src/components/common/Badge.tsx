"use client";

import { cn } from "@/lib/utils";
import { ProjectStatus } from "@/types";

interface BadgeProps {
  status: ProjectStatus;
  className?: string;
}

const statusConfig: Record<ProjectStatus, { label: string; classes: string }> = {
  pending: {
    label: "Pending",
    classes: "bg-muted/20 text-muted border-muted/30",
  },
  generating: {
    label: "Generating",
    classes: "bg-primary/20 text-primary-light border-primary/30 animate-pulse",
  },
  building: {
    label: "Building",
    classes: "bg-warning/20 text-warning border-warning/30 animate-pulse",
  },
  running: {
    label: "Running",
    classes: "bg-success/20 text-success border-success/30",
  },
  planning: {
    label: "Planning",
    classes: "bg-primary/20 text-primary-light border-primary/30 animate-pulse",
  },
  completed: {
    label: "Completed",
    classes: "bg-success/20 text-success border-success/30",
  },
  stopped: {
    label: "Stopped",
    classes: "bg-muted/20 text-muted border-muted/30",
  },
  error: {
    label: "Error",
    classes: "bg-danger/20 text-danger border-danger/30",
  },
  failed: {
    label: "Failed",
    classes: "bg-danger/20 text-danger border-danger/30",
  },
  deployed: {
    label: "Deployed",
    classes: "bg-accent/20 text-accent border-accent/30",
  },
};

export function Badge({ status, className }: BadgeProps) {
  const config = statusConfig[status] || { label: status, classes: "bg-muted/20 text-muted border-muted/30" };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border",
        config.classes,
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {config.label}
    </span>
  );
}
