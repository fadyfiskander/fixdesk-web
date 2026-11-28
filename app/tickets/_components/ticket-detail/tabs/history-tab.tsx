"use client"

import { useMemo } from "react"

import { formatDateTime, ticketStateLabel } from "@/lib/tickets"
import { cn } from "@/lib/utils"

import { EmptyText } from "../ui"
import type { TicketPanelProps } from "../use-ticket-detail"

export function TicketHistoryTab({ ticket }: TicketPanelProps) {
  const entries = useMemo(
    () =>
      [...ticket.statusHistory].sort(
        (a, b) =>
          new Date(b.changedAtUtc).getTime() -
          new Date(a.changedAtUtc).getTime()
      ),
    [ticket.statusHistory]
  )

  if (entries.length === 0) {
    return <EmptyText>No history recorded.</EmptyText>
  }

  return (
    <ol className="relative space-y-5 border-s border-border ps-5">
      {entries.map((entry, index) => (
        <li key={entry.id} className="relative">
          {/* The filled dot marks where the ticket is now. */}
          <span
            className={cn(
              "absolute -start-[1.6rem] top-1.5 size-2.5 rounded-full",
              index === 0 ? "bg-primary" : "bg-border"
            )}
          />
          <p className={cn("text-sm", index === 0 && "font-medium")}>
            {entry.fromState
              ? `${ticketStateLabel(entry.fromState)} → ${ticketStateLabel(entry.toState)}`
              : `Opened as ${ticketStateLabel(entry.toState)}`}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatDateTime(entry.changedAtUtc)}
          </p>
        </li>
      ))}
    </ol>
  )
}
