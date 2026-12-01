import type { ElementType, ReactNode } from "react"
import { Fragment } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { EmptyState, ErrorState } from "./states"

export function DataListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <li key={row} className="flex items-center gap-3 px-4 py-3.5">
          <Skeleton className="size-10 rounded-full" />

          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
        </li>
      ))}
    </>
  )
}

export type DataListEmptyState = {
  icon?: ElementType
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
}

export type DataListProps<T> = {
  items: readonly T[]
  getKey: (item: T) => string
  // The row renderer decides which presentation each screen needs. DataRow is
  // the ready-made row, but a screen can render anything inside the list.
  renderRow: (
    item: T,
    context: { selected: boolean; index: number }
  ) => ReactNode
  selectedKey?: string | null
  isLoading?: boolean
  showSkeleton?: boolean
  isRefreshing?: boolean
  skeletonRows?: number
  renderSkeleton?: () => ReactNode
  error?: string | null
  onRetry?: () => void
  empty: DataListEmptyState
  toolbar?: ReactNode
  banner?: ReactNode
  ariaLabel?: string
  className?: string
  listClassName?: string
  maxHeightClassName?: string
}

// Card + list shell shared by every collection screen. It owns the loading,
// empty and error framing; the screen only supplies rows and a toolbar.
export function DataList<T>({
  items,
  getKey,
  renderRow,
  selectedKey,
  isLoading = false,
  showSkeleton,
  isRefreshing = false,
  skeletonRows = 5,
  renderSkeleton,
  error,
  onRetry,
  empty,
  toolbar,
  banner,
  ariaLabel,
  className,
  listClassName,
  maxHeightClassName = "max-h-[calc(100svh-19rem)]",
}: DataListProps<T>) {
  const showPlaceholders = showSkeleton ?? (isLoading && items.length === 0)

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        className
      )}
    >
      {toolbar}
      {banner}

      <div
        aria-busy={isLoading}
        className={cn(
          "transition-opacity duration-150",
          isRefreshing && "pointer-events-none opacity-50"
        )}
      >
        <ul
          aria-label={ariaLabel}
          className={cn(
            "min-h-64 divide-y divide-border/70 overflow-y-auto",
            maxHeightClassName,
            listClassName
          )}
        >
          {showPlaceholders
            ? (renderSkeleton?.() ?? <DataListSkeleton rows={skeletonRows} />)
            : items.map((item, index) => {
                const key = getKey(item)

                return (
                  <Fragment key={key}>
                    {renderRow(item, {
                      selected: key === selectedKey,
                      index,
                    })}
                  </Fragment>
                )
              })}

          {!showPlaceholders && items.length === 0 && (
            <li>
              {error ? (
                <ErrorState message={error} onRetry={onRetry} />
              ) : (
                <EmptyState {...empty} />
              )}
            </li>
          )}
        </ul>
      </div>
    </section>
  )
}

export type DataRowProps = {
  selected?: boolean
  onSelect?: () => void
  leading?: ReactNode
  title: ReactNode
  description?: ReactNode
  trailing?: ReactNode
  actions?: ReactNode
  // Fade actions until hover/focus on larger screens.
  actionsReveal?: boolean
  muted?: boolean
  className?: string
}

// Standard Customers-style row: leading avatar, two-line content, optional
// trailing metadata, and actions kept outside the clickable area.
export function DataRow({
  selected = false,
  onSelect,
  leading,
  title,
  description,
  trailing,
  actions,
  actionsReveal = false,
  muted = false,
  className,
}: DataRowProps) {
  const content = (
    <>
      {leading}

      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block truncate text-sm font-medium",
            muted && "text-muted-foreground line-through"
          )}
        >
          {title}
        </span>

        {description && (
          <span className="mt-0.5 flex min-w-0 items-center gap-2 overflow-hidden text-xs whitespace-nowrap text-muted-foreground">
            {description}
          </span>
        )}
      </span>

      {trailing && (
        <span className="flex shrink-0 items-center gap-2">{trailing}</span>
      )}
    </>
  )

  return (
    <li
      className={cn(
        "group flex items-center gap-1 border-s-2 pe-3 transition-colors",
        selected
          ? "border-s-primary bg-muted/60"
          : "border-s-transparent hover:bg-muted/30",
        className
      )}
    >
      {onSelect ? (
        <button
          type="button"
          aria-current={selected ? "true" : undefined}
          onClick={onSelect}
          className="flex min-w-0 flex-1 items-center gap-3 py-3 ps-3.5 text-start outline-none focus-visible:bg-muted/60"
        >
          {content}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3 py-3 ps-3.5">
          {content}
        </div>
      )}

      {actions && (
        <div
          className={cn(
            "flex shrink-0 items-center gap-1",
            actionsReveal &&
              "md:opacity-0 md:transition-opacity md:group-focus-within:opacity-100 md:group-hover:opacity-100"
          )}
        >
          {actions}
        </div>
      )}
    </li>
  )
}
