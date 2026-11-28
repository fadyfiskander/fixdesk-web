"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { GetTickets } from "@/services/RepairTickets/repairTicketServices"
import { getErrorMessage, isTicketClosed } from "@/lib/tickets"

export type TicketFilter = "wip" | "closed" | "all"

// Everything the list needs: loading, the filter and search state, and the
// rows left after both are applied.
export function useTickets() {
  const [tickets, setTickets] = useState<RepairTicketSummary[]>([])
  const [filter, setFilter] = useState<TicketFilter>("wip")
  const [searchTerm, setSearchTerm] = useState("")

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const latestRequestId = useRef(0)
  const [reloadToken, setReloadToken] = useState(0)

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
          getErrorMessage(error, "Couldn't load the tickets. Try again.")
        )
      })
      .finally(() => {
        if (requestId === latestRequestId.current) setIsLoading(false)
      })
  }, [reloadToken])

  // Full reload: the table shows its loading state.
  const retry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
  }

  // Quiet reload after a change: rows are replaced in place.
  const refresh = () => setReloadToken((token) => token + 1)

  //#endregion

  //#region derived

  const visibleTickets = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()

    return tickets.filter((ticket) => {
      const closed = isTicketClosed(ticket.ticketState)

      if (filter === "wip" && closed) return false
      if (filter === "closed" && !closed) return false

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

  const counts: Record<TicketFilter, number> = useMemo(() => {
    const wip = tickets.filter((t) => !isTicketClosed(t.ticketState)).length
    return { wip, closed: tickets.length - wip, all: tickets.length }
  }, [tickets])

  //#endregion

  return {
    visibleTickets,
    counts,
    filter,
    setFilter,
    searchTerm,
    setSearchTerm,
    isLoading,
    // First load: nothing to show yet, so the table shows placeholders.
    showSkeleton: isLoading && tickets.length === 0,
    // Later reloads keep the old rows visible, dimmed.
    isRefreshing: isLoading && tickets.length > 0,
    loadError,
    retry,
    refresh,
  }
}
