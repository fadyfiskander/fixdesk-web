"use client"

import type { ReactNode } from "react"
import { Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export type FilterOption<T extends string> = {
  value: T
  label: ReactNode
  count?: number
}

export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: readonly FilterOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("inline-flex rounded-lg bg-muted p-0.5", className)}
    >
      {options.map((option) => {
        const isActive = option.value === value

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md px-3 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}

            {option.count !== undefined && (
              <span className="ms-1.5 tabular-nums opacity-70">
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export type SearchFieldProps = {
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
  onClear?: () => void
  // Hide the Clear button even when a handler is supplied (e.g. live search).
  showClear?: boolean
  placeholder?: string
  ariaLabel?: string
  className?: string
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  onClear,
  showClear = true,
  placeholder = "Search…",
  ariaLabel,
  className,
}: SearchFieldProps) {
  const content = (
    <>
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute inset-s-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />

        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          autoComplete="off"
          className="h-9 ps-8"
        />
      </div>

      {onSubmit && (
        <Button type="submit" size="sm" variant="outline">
          Search
        </Button>
      )}

      {onClear && showClear && (
        <Button type="button" size="sm" variant="ghost" onClick={onClear}>
          <X />
          Clear
        </Button>
      )}
    </>
  )

  if (onSubmit) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
        className={cn(
          "flex min-w-0 flex-1 flex-wrap items-center gap-2",
          className
        )}
      >
        {content}
      </form>
    )
  }

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-wrap items-center gap-2",
        className
      )}
    >
      {content}
    </div>
  )
}

export type ListToolbarProps = {
  search?: SearchFieldProps
  // Filters or any custom controls shown under the search row.
  children?: ReactNode
  summary?: ReactNode
  actions?: ReactNode
  className?: string
}

// The toolbar above a list. Search lives on its own row; filters and the count
// share the second row. Both rows are optional, so a screen can use only the
// pieces it needs.
export function ListToolbar({
  search,
  children,
  summary,
  actions,
  className,
}: ListToolbarProps) {
  const hasTopRow = Boolean(search || actions)
  const hasBottomRow = Boolean(children || summary)

  return (
    <div
      className={cn("space-y-3 border-b border-border px-4 py-3.5", className)}
    >
      {hasTopRow && (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {search && <SearchField {...search} />}
          {actions}
        </div>
      )}

      {hasBottomRow && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {children}
          </div>

          {summary && (
            <span
              aria-live="polite"
              className="text-xs text-muted-foreground tabular-nums"
            >
              {summary}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
