"use client"

import { Loader2, Plus, RefreshCw, Wrench } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDateTime, formatMoney } from "@/lib/tickets"
import { cn } from "@/lib/utils"

import { StateBadge } from "./state-badge"
import type { TicketFilter } from "./use-tickets"

// Column order, alignment and placeholder size live in one place.
const COLUMNS = [
  { id: "ticket", label: "Ticket", skeleton: "w-20" },
  { id: "customer", label: "Customer", skeleton: "w-32" },
  { id: "device", label: "Device", skeleton: "w-28" },
  { id: "status", label: "Status", skeleton: "h-6 w-24 rounded-full" },
  { id: "due", label: "Due", end: true, skeleton: "w-16" },
  { id: "remaining", label: "Remaining", end: true, skeleton: "w-16" },
  { id: "expected", label: "Expected", skeleton: "w-28" },
] as const

const SKELETON_ROWS = [0, 1, 2, 3, 4]

function emptyMessage(filter: TicketFilter, searching: boolean) {
  if (searching) return "No tickets match your search."
  if (filter === "closed") return "No closed tickets yet."
  if (filter === "wip") return "No tickets in progress."
  return "No tickets yet."
}

type TicketsTableProps = {
  tickets: RepairTicketSummary[]
  filter: TicketFilter
  searchTerm: string
  isLoading: boolean
  showSkeleton: boolean
  isRefreshing: boolean
  loadError: string | null
  onRefresh: () => void
  onSelect: (ticketId: string) => void
  onCreate: () => void
}

export function TicketsTable({
  tickets,
  filter,
  searchTerm,
  isLoading,
  showSkeleton,
  isRefreshing,
  loadError,
  onRefresh,
  onSelect,
  onCreate,
}: TicketsTableProps) {
  const outstanding = tickets.reduce(
    (sum, ticket) => sum + ticket.remainingAmountInCents,
    0
  )

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      {/* Summary of what's shown, plus refresh */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-2.5">
        <p className="flex flex-wrap items-baseline gap-x-4 text-xs text-muted-foreground tabular-nums">
          <span>
            {showSkeleton
              ? "Loading…"
              : `${tickets.length} ${tickets.length === 1 ? "ticket" : "tickets"}`}
          </span>

          {!showSkeleton && outstanding > 0 && (
            <span>
              Outstanding{" "}
              <span className="font-medium text-destructive">
                {formatMoney(outstanding)}
              </span>
            </span>
          )}
        </p>

        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={isLoading}
          onClick={onRefresh}
          className="text-muted-foreground"
        >
          {isLoading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          Refresh
        </Button>
      </div>

      <div
        aria-busy={isLoading}
        className={cn(
          "overflow-x-auto transition-opacity duration-150",
          isRefreshing && "pointer-events-none opacity-50"
        )}
      >
        <table className="w-full min-w-200 border-collapse text-start">
          <caption className="sr-only">Repair tickets</caption>

          <thead>
            <tr className="bg-muted/40 text-xs font-medium text-muted-foreground">
              {COLUMNS.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn(
                    "px-5 py-3 font-medium",
                    "end" in column ? "text-end" : "text-start"
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {showSkeleton &&
              SKELETON_ROWS.map((row) => (
                <tr key={row} className="h-14 border-t border-border/70">
                  {COLUMNS.map((column) => (
                    <td key={column.id} className="px-5">
                      <Skeleton
                        className={cn(
                          "h-4",
                          column.skeleton,
                          "end" in column && "ms-auto"
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))}

            {!showSkeleton &&
              tickets.map((ticket) => (
                <TicketRow
                  key={ticket.id}
                  ticket={ticket}
                  onSelect={onSelect}
                />
              ))}

            {!showSkeleton && tickets.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="px-5 py-14 text-center">
                  {loadError ? (
                    <div className="flex flex-col items-center gap-3">
                      <p className="text-sm text-destructive">{loadError}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onRefresh}
                      >
                        <RefreshCw />
                        Try again
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-muted-foreground">
                      <Wrench className="size-8 opacity-50" />
                      <p className="text-sm">
                        {emptyMessage(filter, searchTerm.trim() !== "")}
                      </p>
                      {filter === "all" && !searchTerm.trim() && (
                        <Button type="button" size="sm" onClick={onCreate}>
                          <Plus />
                          Open the first ticket
                        </Button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function TicketRow({
  ticket,
  onSelect,
}: {
  ticket: RepairTicketSummary
  onSelect: (ticketId: string) => void
}) {
  return (
    // The whole row is clickable; the ticket number is the keyboard target.
    <tr
      className="h-14 cursor-pointer border-t border-border/70 text-sm transition-colors hover:bg-muted/30 focus-within:bg-muted/30"
      onClick={() => onSelect(ticket.id)}
    >
      <td className="px-5">
        <button
          type="button"
          className="font-medium tabular-nums hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {ticket.ticketNumberDisplay}
        </button>
      </td>

      <td className="px-5">
        <div className="flex max-w-56 flex-col">
          <span className="truncate">{ticket.customerName}</span>
          <bdi dir="ltr" className="text-start text-xs text-muted-foreground">
            {ticket.customerPhoneNumber}
          </bdi>
        </div>
      </td>

      <td className="max-w-48 px-5 text-muted-foreground">
        <span className="block truncate">{ticket.deviceModel}</span>
      </td>

      <td className="px-5">
        <StateBadge state={ticket.ticketState} />
      </td>

      <td className="px-5 text-end tabular-nums">
        {formatMoney(ticket.dueAmountInCents)}
      </td>

      <td
        className={cn(
          "px-5 text-end tabular-nums",
          ticket.remainingAmountInCents > 0
            ? "font-medium text-destructive"
            : "text-muted-foreground"
        )}
      >
        {formatMoney(ticket.remainingAmountInCents)}
      </td>

      <td className="px-5 text-xs text-muted-foreground">
        {ticket.expectedDeliveryAtUtc
          ? formatDateTime(ticket.expectedDeliveryAtUtc)
          : "—"}
      </td>
    </tr>
  )
}
