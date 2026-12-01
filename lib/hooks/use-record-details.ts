"use client"

import { useEffect, useRef, useState } from "react"

import { getErrorMessage } from "@/lib/tickets"

type UseRecordDetailsOptions = {
  notFoundMessage?: string
  errorMessage?: string
}

// Shared selected-record loader for master/detail screens. The list owns the
// summary rows; this hook only fetches the richer record for the open panel.
export function useRecordDetails<T>(
  loadById: (id: string) => Promise<T | null>,
  {
    notFoundMessage = "Record not found.",
    errorMessage = "Failed to load the details. Please try again.",
  }: UseRecordDetailsOptions = {}
) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [record, setRecord] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Bumped on every open so clicking the already-selected row retries.
  const [requestToken, setRequestToken] = useState(0)

  const latestRequestId = useRef(0)
  const loadRef = useRef(loadById)

  // Keep the latest loader without reloading when the caller re-renders.
  useEffect(() => {
    loadRef.current = loadById
  })

  useEffect(() => {
    if (!selectedId) return

    const requestId = ++latestRequestId.current
    let isCancelled = false

    loadRef
      .current(selectedId)
      .then((next) => {
        if (isCancelled || requestId !== latestRequestId.current) return

        if (next) {
          setRecord(next)
          setError(null)
        } else {
          setRecord(null)
          setError(notFoundMessage)
        }
      })
      .catch((loadError: unknown) => {
        if (isCancelled || requestId !== latestRequestId.current) return

        setRecord(null)
        setError(getErrorMessage(loadError, errorMessage))
      })
      .finally(() => {
        if (!isCancelled && requestId === latestRequestId.current) {
          setIsLoading(false)
        }
      })

    return () => {
      isCancelled = true
    }
    // The loader is read through a ref; only the selection should reload it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, requestToken])

  const open = (id: string) => {
    if (id === selectedId && !error) return

    setRequestToken((token) => token + 1)
    setRecord(null)
    setError(null)
    setIsLoading(true)
    setSelectedId(id)
  }

  const close = () => {
    latestRequestId.current += 1
    setSelectedId(null)
    setRecord(null)
    setError(null)
    setIsLoading(false)
  }

  return {
    selectedId,
    record,
    setRecord,
    isLoading,
    error,
    open,
    close,
  }
}
