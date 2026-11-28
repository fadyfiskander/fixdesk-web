"use client"

import { useState } from "react"
import type { ReactNode } from "react"
import { Loader2, RotateCcw, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { TransitionTicket } from "@/services/RepairTickets/repairTicketServices"
import {
  ALLOWED_TRANSITIONS,
  formatMoney,
  isTicketClosed,
  ticketStateLabel,
} from "@/lib/tickets"
import { cn } from "@/lib/utils"

import { StateBadge } from "../state-badge"
import { DeliverTicketDialog } from "./prompts"
import { TicketHistoryTab } from "./tabs/history-tab"
import { TicketMoneyTab } from "./tabs/money-tab"
import { TicketNotesTab } from "./tabs/notes-tab"
import { TicketOverviewTab } from "./tabs/overview-tab"
import { useTicketDetail } from "./use-ticket-detail"
import type { TicketPanelProps } from "./use-ticket-detail"

export type TicketDetailDialogProps = {
  ticketId: string | null
  onClose: () => void
  // Fired after any mutation so the list can refresh its rows.
  onChanged: () => void
}

type TabId = "overview" | "money" | "notes" | "history"

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "money", label: "Quotes and payments" },
  { id: "notes", label: "Notes and items" },
  { id: "history", label: "History" },
]

const PANELS: Record<TabId, (props: TicketPanelProps) => ReactNode> = {
  overview: (props) => <TicketOverviewTab {...props} />,
  money: (props) => <TicketMoneyTab {...props} />,
  notes: (props) => <TicketNotesTab {...props} />,
  history: (props) => <TicketHistoryTab {...props} />,
}

const CONTENT_CLASS =
  "flex h-[min(92svh,52rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"

export function TicketDetailDialog(props: TicketDetailDialogProps) {
  // Keying by ticket id remounts the body with fresh state per ticket.
  return <TicketDetailDialogBody key={props.ticketId ?? "closed"} {...props} />
}

function TicketDetailDialogBody({
  ticketId,
  onClose,
  onChanged,
}: TicketDetailDialogProps) {
  const detail = useTicketDetail({ ticketId, onChanged })
  const { ticket, isLoading, loadError, banner, busy, pending, run } = detail

  const [tab, setTab] = useState<TabId>("overview")
  const [deliverOpen, setDeliverOpen] = useState(false)

  const closed = ticket ? isTicketClosed(ticket.ticketState) : false

  const transition = (target: RepairTicketState) => {
    if (!ticket) return

    // Delivering needs a warranty and, with a balance, an explicit override.
    if (target === "Delivered") {
      setDeliverOpen(true)
      return
    }

    run(`transition-${target}`, () => TransitionTicket(ticket.id, target))
  }

  const panelProps: TicketPanelProps | null = ticket
    ? { ticket, closed, busy, pending, run }
    : null

  const pendingQuotes =
    ticket?.quotes.filter((quote) => quote.status === "Pending").length ?? 0

  return (
    <Dialog
      open={ticketId !== null}
      onOpenChange={(next) => {
        if (!next && !busy) onClose()
      }}
    >
      <DialogContent className={CONTENT_CLASS}>
        {panelProps && ticket ? (
          <>
            <DialogHeader className="gap-1 px-6 pt-5 pb-4">
              <div className="flex flex-wrap items-center gap-3 pe-8">
                <DialogTitle className="text-lg tabular-nums">
                  {ticket.ticketNumberDisplay}
                </DialogTitle>
                <StateBadge state={ticket.ticketState} />
              </div>
              <DialogDescription className="flex flex-wrap gap-x-3">
                <span className="font-medium text-foreground">
                  {ticket.customerName}
                </span>
                <span>{ticket.deviceModel}</span>
              </DialogDescription>

              <div className="pt-2">
                {closed ? (
                  <p className="text-sm text-muted-foreground">
                    This ticket is {ticketStateLabel(ticket.ticketState).toLowerCase()}{" "}
                    and can&apos;t be changed.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {ALLOWED_TRANSITIONS[ticket.ticketState].map((target) => (
                      <Button
                        key={target}
                        type="button"
                        size="sm"
                        variant={target === "Delivered" ? "default" : "outline"}
                        disabled={busy}
                        onClick={() => transition(target)}
                      >
                        {pending === `transition-${target}` && (
                          <Loader2 className="animate-spin" />
                        )}
                        Move to {ticketStateLabel(target)}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </DialogHeader>

            {/* The balance stays in view on every tab. */}
            <dl className="grid grid-cols-3 gap-4 border-y bg-muted/30 px-6 py-3">
              <Stat label="Due" value={formatMoney(ticket.dueAmountInCents)} />
              <Stat label="Paid" value={formatMoney(ticket.totalPaidInCents)} />
              <Stat
                label="Remaining"
                value={formatMoney(ticket.remainingAmountInCents)}
                alert={ticket.remainingAmountInCents > 0}
              />
            </dl>

            {banner && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 border-b bg-destructive/10 px-6 py-2.5 text-sm text-destructive"
              >
                <span>{banner}</span>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={detail.dismissBanner}
                  className="rounded p-0.5 hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}

            <div
              role="tablist"
              aria-label="Ticket sections"
              className="flex shrink-0 gap-1 overflow-x-auto border-b px-4"
            >
              {TABS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`ticket-tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls="ticket-panel"
                  onClick={() => setTab(id)}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors",
                    "hover:text-foreground aria-selected:text-foreground",
                    "after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 aria-selected:after:bg-foreground",
                    "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  )}
                >
                  {label}
                  {id === "money" && pendingQuotes > 0 && (
                    <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground">
                      {pendingQuotes}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              id="ticket-panel"
              aria-labelledby={`ticket-tab-${tab}`}
              className="min-h-0 flex-1 overflow-y-auto px-6 py-5"
            >
              {PANELS[tab](panelProps)}
            </div>

            {deliverOpen && (
              <DeliverTicketDialog
                remainingInCents={ticket.remainingAmountInCents}
                busy={busy}
                onCancel={() => setDeliverOpen(false)}
                onConfirm={async (warrantyDays, allowOutstandingBalance) => {
                  const ok = await run("transition-Delivered", () =>
                    TransitionTicket(ticket.id, "Delivered", {
                      warrantyDays,
                      allowOutstandingBalance,
                    })
                  )
                  if (ok) setDeliverOpen(false)
                }}
              />
            )}
          </>
        ) : (
          <div className="space-y-4 p-6">
            <DialogTitle className="sr-only">Ticket details</DialogTitle>
            <DialogDescription className="sr-only">
              Details of a repair ticket.
            </DialogDescription>

            {loadError ? (
              <div className="py-8 text-center">
                <p className="text-sm text-destructive">{loadError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={detail.retry}
                >
                  <RotateCcw />
                  Try again
                </Button>
              </div>
            ) : (
              isLoading && (
                <>
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-40 w-full rounded-xl" />
                </>
              )
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Stat({
  label,
  value,
  alert,
}: {
  label: string
  value: string
  alert?: boolean
}) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "text-lg font-semibold tabular-nums",
          alert && "text-destructive"
        )}
      >
        {value}
      </dd>
    </div>
  )
}
