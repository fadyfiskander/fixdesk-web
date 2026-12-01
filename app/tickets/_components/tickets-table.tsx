"use client"

import { Loader2, Plus, RefreshCw, Wrench } from "lucide-react"

import {
  DataList,
  DataRow,
  FilterTabs,
  InitialsAvatar,
  ListToolbar,
} from "@/components/data-view"
import { Button } from "@/components/ui/button"
import { formatDateTime, formatMoney } from "@/lib/tickets"
import { cn } from "@/lib/utils"

import { StateBadge } from "./state-badge"
import type { TicketFilter } from "./use-tickets"

const FILTERS: { value: TicketFilter; label: string }[] = [
  { value: "wip", label: "In progress" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
]

function emptyMessage(filter: TicketFilter, searching: boolean) {
  if (searching) return "No tickets match your search."
  if (filter === "closed") return "No closed tickets yet."
  if (filter === "wip") return "No tickets in progress."
  return "No tickets yet."
}

type TicketsTableProps = {
  tickets: RepairTicketSummary[]
  filter: TicketFilter
  counts: Record<TicketFilter, number>
  searchTerm: string
  isLoading: boolean
  showSkeleton: boolean
  isRefreshing: boolean
  loadError: string | null
  onFilterChange: (filter: TicketFilter) => void
  onSearchChange: (term: string) => void
  onRefresh: () => void
  onSelect: (ticketId: string) => void
  onCreate: () => void
}

// Tickets keep their dedicated detail dialog, but the list, toolbar and states
// now come from the shared data-view layer like every other screen.
export function TicketsTable({
  tickets,
  filter,
  counts,
  searchTerm,
  isLoading,
  showSkeleton,
  isRefreshing,
  loadError,
  onFilterChange,
  onSearchChange,
  onRefresh,
  onSelect,
  onCreate,
}: TicketsTableProps) {
  const outstanding = tickets.reduce(
    (sum, ticket) => sum + ticket.remainingAmountInCents,
    0
  )

  const filterOptions = FILTERS.map((option) => ({
    ...option,
    count: counts[option.value],
  }))

  return (
    <DataList
      ariaLabel="Repair tickets"
      items={tickets}
      getKey={(ticket) => ticket.id}
      isLoading={isLoading}
      showSkeleton={showSkeleton}
      isRefreshing={isRefreshing}
      skeletonRows={5}
      error={loadError}
      onRetry={onRefresh}
      toolbar={
        <ListToolbar
          search={{
            value: searchTerm,
            onChange: onSearchChange,
            onClear: searchTerm ? () => onSearchChange("") : undefined,
            placeholder: "Search by number, customer, device…",
            ariaLabel: "Search tickets",
          }}
          actions={
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isLoading}
              onClick={onRefresh}
            >
              {isLoading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              Refresh
            </Button>
          }
          summary={
            showSkeleton ? (
              "Loading…"
            ) : (
              <>
                {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
                {outstanding > 0 && (
                  <>
                    {" · Outstanding "}
                    <span className="font-medium text-destructive">
                      {formatMoney(outstanding)}
                    </span>
                  </>
                )}
              </>
            )
          }
        >
          <FilterTabs
            options={filterOptions}
            value={filter}
            onChange={onFilterChange}
            ariaLabel="Filter tickets"
          />
        </ListToolbar>
      }
      empty={{
        icon: Wrench,
        title: emptyMessage(filter, searchTerm.trim() !== ""),
        action:
          filter === "all" && !searchTerm.trim() ? (
            <Button type="button" size="sm" onClick={onCreate}>
              <Plus />
              Open the first ticket
            </Button>
          ) : undefined,
      }}
      renderRow={(ticket) => (
        <DataRow
          onSelect={() => onSelect(ticket.id)}
          leading={
            <InitialsAvatar
              name={ticket.customerName}
              icon={Wrench}
              muted={ticket.ticketState === "Cancelled"}
            />
          }
          title={
            <span className="flex items-center gap-2">
              <span className="tabular-nums">{ticket.ticketNumberDisplay}</span>
              <span className="hidden truncate font-normal text-muted-foreground sm:inline">
                {ticket.customerName}
              </span>
            </span>
          }
          description={
            <>
              <span className="font-medium text-foreground sm:hidden">
                {ticket.customerName}
              </span>

              <bdi dir="ltr" className="hidden sm:inline">
                {ticket.customerPhoneNumber}
              </bdi>

              <span className="hidden truncate md:inline">
                {ticket.deviceModel}
              </span>

              <span className="hidden truncate lg:inline">
                {ticket.expectedDeliveryAtUtc
                  ? `Due ${formatDateTime(ticket.expectedDeliveryAtUtc)}`
                  : "No expected date"}
              </span>
            </>
          }
          trailing={
            <div className="flex items-center gap-3">
              <div className="hidden text-end sm:block">
                <p className="text-sm tabular-nums">
                  {formatMoney(ticket.dueAmountInCents)}
                </p>

                <p
                  className={cn(
                    "text-xs tabular-nums",
                    ticket.remainingAmountInCents > 0
                      ? "font-medium text-destructive"
                      : "text-muted-foreground"
                  )}
                >
                  {ticket.remainingAmountInCents > 0
                    ? `${formatMoney(ticket.remainingAmountInCents)} left`
                    : "Paid"}
                </p>
              </div>

              <StateBadge state={ticket.ticketState} />
            </div>
          }
        />
      )}
    />
  )
}
