"use client"

//#region imports
import { useEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
import {
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Wrench,
} from "lucide-react"

import AppShell from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { TicketDetailDialog } from "./_components/ticket-detail-dialog"
import { GetTickets } from "@/services/RepairTickets/repairTicketServices"
import {
  formatDateTime,
  formatMoney,
  getErrorMessage,
  isTicketClosed,
  ticketStateLabel,
  ticketStateTone,
} from "@/lib/tickets"
//#endregion

// The create dialog is code-split out of the initial bundle.
const OpenTicketDialog = dynamic(
  () => import("./_components/open-ticket-dialog").then((m) => m.OpenTicketDialog),
  { ssr: false }
)

type TicketFilter = "wip" | "closed" | "all"

const SKELETON_ROWS = [0, 1, 2, 3, 4]

const FILTERS: { value: TicketFilter; label: string }[] = [
  { value: "wip", label: "In progress" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
]

function TicketStateBadge({ state }: { state: RepairTicketState }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${ticketStateTone(
        state
      )}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {ticketStateLabel(state)}
    </span>
  )
}

function TicketsPage() {
  //#region state

  const [tickets, setTickets] = useState<RepairTicketSummary[]>([])
  const [filter, setFilter] = useState<TicketFilter>("wip")
  const [searchTerm, setSearchTerm] = useState("")

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [openDialogIsOpen, setOpenDialogIsOpen] = useState(false)
  const [detailTicketId, setDetailTicketId] = useState<string | null>(null)

  const latestRequestId = useRef(0)
  const [reloadToken, setReloadToken] = useState(0)

  //#endregion

  //#region data

  useEffect(() => {
    const requestId = ++latestRequestId.current

    GetTickets()
      .then((data) => {
        if (requestId !== latestRequestId.current) return
        setTickets(data)
        setLoadError(null)
      })
      .catch((error) => {
        if (requestId !== latestRequestId.current) return
        setTickets([])
        setLoadError(
          getErrorMessage(error, "Failed to load tickets. Please try again.")
        )
      })
      .finally(() => {
        if (requestId === latestRequestId.current) setIsLoading(false)
      })
  }, [reloadToken])

  const retryLoad = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
  }

  // Refetch rows in place (no full-page spinner) after a mutation.
  const reloadRows = () => setReloadToken((token) => token + 1)

  //#endregion

  //#region derived

  const showSkeleton = isLoading && tickets.length === 0
  const isRefreshing = isLoading && tickets.length > 0

  const visibleTickets = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()

    return tickets.filter((ticket) => {
      if (filter === "wip" && isTicketClosed(ticket.ticketState)) return false
      if (filter === "closed" && !isTicketClosed(ticket.ticketState))
        return false

      if (!term) return true

      return (
        ticket.ticketNumberDisplay.toLowerCase().includes(term) ||
        String(ticket.ticketNumber).includes(term) ||
        ticket.customerName.toLowerCase().includes(term) ||
        ticket.customerPhoneNumber.toLowerCase().includes(term) ||
        ticket.deviceModel.toLowerCase().includes(term)
      )
    })
  }, [tickets, filter, searchTerm])

  const counts = useMemo(() => {
    const wip = tickets.filter((t) => !isTicketClosed(t.ticketState)).length
    return { wip, closed: tickets.length - wip, all: tickets.length }
  }, [tickets])

  //#endregion

  //#region handlers

  const handleTicketOpened = (ticket: RepairTicket) => {
    setOpenDialogIsOpen(false)
    reloadRows()
    // Jump straight into the new ticket.
    setDetailTicketId(ticket.id)
  }

  //#endregion

  return (
    <div className="h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
      {/* ───────── Header ───────── */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Repair tickets
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track every device from reception to delivery.
          </p>
        </div>

        <Button
          className="h-9 px-3.5"
          onClick={() => setOpenDialogIsOpen(true)}
        >
          <Plus className="size-4" />
          Open ticket
        </Button>
      </div>

      {/* ───────── Filters ───────── */}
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
              onClick={() => setFilter(value)}
              className={`h-7 rounded-md px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                filter === value
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {label}
              <span className="ms-1.5 tabular-nums opacity-70">
                {counts[value]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by number, customer, device…"
            className="h-9 w-72 ps-8"
            aria-label="Search tickets"
          />
        </div>
      </div>

      {/* ───────── Table ───────── */}
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-2.5">
          <span className="text-xs text-muted-foreground tabular-nums">
            {showSkeleton
              ? "Loading…"
              : `${visibleTickets.length} ${
                  visibleTickets.length === 1 ? "ticket" : "tickets"
                }`}
          </span>

          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={isLoading}
            onClick={retryLoad}
            aria-label="Refresh tickets"
            className="text-muted-foreground"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCw />
            )}
            Refresh
          </Button>
        </div>

        <div
          aria-busy={isLoading}
          className={`overflow-x-auto transition-opacity duration-150 ${
            isRefreshing ? "pointer-events-none opacity-50" : ""
          }`}
        >
          <table className="w-full min-w-200 border-collapse text-start">
            <thead>
              <tr className="bg-muted/40 text-xs font-medium text-muted-foreground">
                <th className="px-5 py-3 text-start">Ticket</th>
                <th className="px-5 py-3 text-start">Customer</th>
                <th className="px-5 py-3 text-start">Device</th>
                <th className="px-5 py-3 text-start">Status</th>
                <th className="px-5 py-3 text-end">Due</th>
                <th className="px-5 py-3 text-end">Remaining</th>
                <th className="px-5 py-3 text-start">Expected</th>
              </tr>
            </thead>

            <tbody>
              {showSkeleton &&
                SKELETON_ROWS.map((row) => (
                  <tr
                    key={`skeleton-${row}`}
                    className="h-14 border-t border-border/70"
                  >
                    <td className="px-5">
                      <Skeleton className="h-4 w-20" />
                    </td>
                    <td className="px-5">
                      <Skeleton className="h-4 w-32" />
                    </td>
                    <td className="px-5">
                      <Skeleton className="h-4 w-28" />
                    </td>
                    <td className="px-5">
                      <Skeleton className="h-6 w-24 rounded-full" />
                    </td>
                    <td className="px-5">
                      <Skeleton className="ms-auto h-4 w-16" />
                    </td>
                    <td className="px-5">
                      <Skeleton className="ms-auto h-4 w-16" />
                    </td>
                    <td className="px-5">
                      <Skeleton className="h-4 w-28" />
                    </td>
                  </tr>
                ))}

              {!showSkeleton &&
                visibleTickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="group h-14 cursor-pointer border-t border-border/70 text-sm transition-colors hover:bg-muted/30"
                    onClick={() => setDetailTicketId(ticket.id)}
                  >
                    <td className="px-5">
                      <button
                        type="button"
                        className="font-medium tabular-nums hover:underline"
                        onClick={(event) => {
                          event.stopPropagation()
                          setDetailTicketId(ticket.id)
                        }}
                      >
                        {ticket.ticketNumberDisplay}
                      </button>
                    </td>

                    <td className="px-5">
                      <div className="flex flex-col">
                        <span className="truncate">{ticket.customerName}</span>
                        <bdi
                          dir="ltr"
                          className="text-start text-xs text-muted-foreground"
                        >
                          {ticket.customerPhoneNumber}
                        </bdi>
                      </div>
                    </td>

                    <td className="px-5 text-muted-foreground">
                      <span className="truncate">{ticket.deviceModel}</span>
                    </td>

                    <td className="px-5">
                      <TicketStateBadge state={ticket.ticketState} />
                    </td>

                    <td className="px-5 text-end tabular-nums">
                      {formatMoney(ticket.dueAmountInCents)}
                    </td>

                    <td
                      className={`px-5 text-end tabular-nums ${
                        ticket.remainingAmountInCents > 0
                          ? "font-medium text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {formatMoney(ticket.remainingAmountInCents)}
                    </td>

                    <td className="px-5 text-xs text-muted-foreground">
                      {ticket.expectedDeliveryAtUtc
                        ? formatDateTime(ticket.expectedDeliveryAtUtc)
                        : "—"}
                    </td>
                  </tr>
                ))}

              {!showSkeleton && visibleTickets.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    {loadError ? (
                      <div className="flex flex-col items-center gap-3">
                        <span className="text-sm text-destructive">
                          {loadError}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={retryLoad}
                        >
                          <RefreshCw />
                          Try again
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Wrench className="size-8 opacity-50" />
                        <p className="text-sm">
                          {searchTerm
                            ? "No tickets match your search."
                            : filter === "closed"
                              ? "No closed tickets yet."
                              : filter === "wip"
                                ? "No tickets in progress."
                                : "No tickets yet. Open your first one."}
                        </p>
                      </div>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {openDialogIsOpen && (
        <OpenTicketDialog
          open={openDialogIsOpen}
          onClose={() => setOpenDialogIsOpen(false)}
          onSuccess={handleTicketOpened}
        />
      )}

      <TicketDetailDialog
        ticketId={detailTicketId}
        onClose={() => setDetailTicketId(null)}
        onChanged={reloadRows}
      />
    </div>
  )
}

export default function Page() {
  return (
    <AppShell>
      <TicketsPage />
    </AppShell>
  )
}
