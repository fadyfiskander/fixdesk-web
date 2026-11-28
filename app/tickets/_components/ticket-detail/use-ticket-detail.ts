"use client"

import { useCallback, useEffect, useState } from "react"

import { GetTicketById } from "@/services/RepairTickets/repairTicketServices"
import { getErrorMessage } from "@/lib/tickets"

// Runs a mutation, refreshes the ticket and tells the list. Resolves to
// `true` on success so callers can close their prompt or clear their form.
export type RunAction = (
  key: string,
  action: () => Promise<unknown>
) => Promise<boolean>

// What every tab receives.
export type TicketPanelProps = {
  ticket: RepairTicket
  closed: boolean
  busy: boolean
  pending: string | null
  run: RunAction
}

type Options = {
  ticketId: string | null
  onChanged: () => void
}

export function useTicketDetail({ ticketId, onChanged }: Options) {
  const [ticket, setTicket] = useState<RepairTicket | null>(null)
  const [isLoading, setIsLoading] = useState(ticketId !== null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    if (!ticketId) return

    let isCancelled = false

    GetTicketById(ticketId)
      .then((data) => {
        if (isCancelled) return

        if (!data) {
          setLoadError("Ticket not found.")
          return
        }

        setTicket(data)
        setLoadError(null)
      })
      .catch((error) => {
        if (isCancelled) return
        setLoadError(
          getErrorMessage(error, "Couldn't load the ticket. Try again.")
        )
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [ticketId, reloadToken])

  const run: RunAction = useCallback(
    async (key, action) => {
      if (pending) return false

      setPending(key)
      setActionError(null)

      try {
        await action()
        setReloadToken((token) => token + 1)
        onChanged()
        return true
      } catch (error) {
        setActionError(
          getErrorMessage(error, "The action failed. Try again.")
        )
        return false
      } finally {
        setPending(null)
      }
    },
    [pending, onChanged]
  )

  const retry = () => {
    setLoadError(null)
    setIsLoading(true)
    setReloadToken((token) => token + 1)
  }

  // A failed refresh after a save shouldn't replace the whole dialog, so once
  // a ticket is on screen the load error is shown as a banner instead.
  const banner = actionError ?? (ticket ? loadError : null)

  const dismissBanner = () => {
    setActionError(null)
    setLoadError(null)
  }

  return {
    ticket,
    isLoading,
    loadError,
    banner,
    dismissBanner,
    retry,
    pending,
    busy: pending !== null,
    run,
  }
}
