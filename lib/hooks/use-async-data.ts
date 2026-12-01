"use client"

import { useEffect, useRef, useState } from "react"
import type { DependencyList } from "react"

import { getErrorMessage } from "@/lib/tickets"

type UseAsyncDataOptions<T> = {
  initialData: T
  errorMessage?: string
  // Lists usually want to clear stale rows after a failed load. Detail views
  // often prefer to keep whatever they already had on screen.
  resetOnError?: boolean
}

// One place for the loading / error / reload cycle used by every screen.
// `load` is read through a ref, so callers can write it inline and only pass
// the values that should actually trigger a reload in `deps`.
export function useAsyncData<T>(
  load: () => Promise<T>,
  deps: DependencyList,
  {
    initialData,
    errorMessage = "Failed to load data. Please try again.",
    resetOnError = false,
  }: UseAsyncDataOptions<T>
) {
  const [data, setData] = useState<T>(initialData)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  const latestRequestId = useRef(0)
  const loadRef = useRef(load)

  // Keep the latest loader without adding it to the dependency list: callers
  // write it inline, so it changes on every render.
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    const requestId = ++latestRequestId.current

    // Starting a request is an external sync; the loading flag has to reset
    // before the promise settles.
    /* eslint-disable react-hooks/set-state-in-effect */
    setIsLoading(true)
    setError(null)
    /* eslint-enable react-hooks/set-state-in-effect */

    loadRef
      .current()
      .then((next) => {
        if (requestId !== latestRequestId.current) return

        setData(next)
        setHasLoaded(true)
      })
      .catch((error: unknown) => {
        if (requestId !== latestRequestId.current) return

        setError(getErrorMessage(error, errorMessage))
        if (resetOnError) setData(initialData)
        setHasLoaded(true)
      })
      .finally(() => {
        if (requestId === latestRequestId.current) setIsLoading(false)
      })

    return () => {
      // Invalidate the in-flight request when deps change or we unmount.
      latestRequestId.current += 1
    }
    // `load` is intentionally read through the ref and excluded from deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadToken])

  // Quiet reload: keeps the current rows visible while the request runs.
  const reload = () => setReloadToken((token) => token + 1)

  // Full retry: show the loading state immediately, then reload.
  const retry = () => {
    setIsLoading(true)
    setError(null)
    reload()
  }

  return {
    data,
    setData,
    isLoading,
    error,
    reload,
    retry,
    showSkeleton: isLoading && !hasLoaded,
    isRefreshing: isLoading && hasLoaded,
  }
}
