"use client"

import { Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { TicketFilter } from "./use-tickets"

const FILTERS: { value: TicketFilter; label: string }[] = [
  { value: "wip", label: "In progress" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
]

type TicketsToolbarProps = {
  filter: TicketFilter
  counts: Record<TicketFilter, number>
  searchTerm: string
  onFilterChange: (filter: TicketFilter) => void
  onSearchChange: (term: string) => void
}

export function TicketsToolbar({
  filter,
  counts,
  searchTerm,
  onFilterChange,
  onSearchChange,
}: TicketsToolbarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div
        role="group"
        aria-label="Filter tickets"
        className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1"
      >
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => onFilterChange(value)}
            className={cn(
              "h-7 rounded-md px-3 text-xs font-medium transition-colors",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              filter === value
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {label}
            <span className="ms-1.5 tabular-nums opacity-70">
              {counts[value]}
            </span>
          </button>
        ))}
      </div>

      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={searchTerm}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by number, customer, device…"
          aria-label="Search tickets"
          className="h-9 ps-8"
        />
      </div>
    </div>
  )
}
