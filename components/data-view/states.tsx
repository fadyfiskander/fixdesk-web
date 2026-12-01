import type { ElementType, ReactNode } from "react"
import { RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type EmptyStateProps = {
  icon?: ElementType
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 px-5 py-14 text-center text-muted-foreground",
        className
      )}
    >
      {Icon && <Icon className="size-8 opacity-50" />}

      <div className="space-y-1">
        <p className="text-sm">{title}</p>
        {description && <p className="text-xs">{description}</p>}
      </div>

      {action}
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: ReactNode
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 px-5 py-14 text-center",
        className
      )}
    >
      <span className="text-sm text-destructive">{message}</span>

      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw />
          Try again
        </Button>
      )}
    </div>
  )
}

export function InlineAlert({
  children,
  action,
  className,
}: {
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 border-b border-border bg-destructive/10 px-4 py-2.5 text-xs text-destructive sm:px-5",
        className
      )}
    >
      <span className="min-w-0">{children}</span>
      {action}
    </div>
  )
}
