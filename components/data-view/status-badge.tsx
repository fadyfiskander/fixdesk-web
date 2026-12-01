import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export type BadgeTone =
  | "success"
  | "muted"
  | "danger"
  | "warning"
  | "info"
  | "violet"
  | "primary"
  | "neutral"

const TONE_CLASSES: Record<BadgeTone, { container: string; dot: string }> = {
  success: {
    container: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  muted: {
    container: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/50",
  },
  danger: {
    container: "bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
  warning: {
    container: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  info: {
    container: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    dot: "bg-sky-500",
  },
  violet: {
    container: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    dot: "bg-violet-500",
  },
  primary: {
    container: "bg-primary/10 text-primary",
    dot: "bg-primary",
  },
  neutral: {
    container: "bg-muted text-foreground",
    dot: "bg-foreground/40",
  },
}

export type StatusBadgeProps = {
  tone?: BadgeTone
  dot?: boolean
  className?: string
  children: ReactNode
}

// The single badge used for statuses across the app. Tones describe meaning
// (success / danger / …) rather than a specific entity, so new screens only
// pick the meaning and inherit the styling.
export function StatusBadge({
  tone = "muted",
  dot = true,
  className,
  children,
}: StatusBadgeProps) {
  const classes = TONE_CLASSES[tone]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        classes.container,
        className
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", classes.dot)} />}
      {children}
    </span>
  )
}

export function ActiveStatusBadge({
  active,
  activeLabel = "Active",
  inactiveLabel = "Inactive",
}: {
  active: boolean
  activeLabel?: string
  inactiveLabel?: string
}) {
  return (
    <StatusBadge tone={active ? "success" : "muted"}>
      {active ? activeLabel : inactiveLabel}
    </StatusBadge>
  )
}
