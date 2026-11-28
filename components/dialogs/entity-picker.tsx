"use client"

import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { Check, ChevronsUpDown, Loader2, Plus, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { getErrorMessage } from "@/lib/tickets"

export type PickerOption = {
  id: string
  label: string
  sublabel?: string | null
}

export type EntityPickerProps = {
  value: string | null
  onChange: (id: string | null, option: PickerOption) => void
  // Server-side search loader. Called with "" on open, then with the debounced
  // term. Must support cancellation via the provided AbortSignal.
  loadOptions: (
    term: string,
    signal: AbortSignal
  ) => Promise<PickerOption[]>
  // Changes reload the list (e.g. after an inline create).
  reloadToken?: number
  // The currently selected option, so the trigger can show its label even when
  // it is not part of the latest server page.
  selectedOption?: PickerOption | null
  placeholder: string
  searchPlaceholder?: string
  emptyText?: string
  // Shown when the search box is empty (e.g. a picker that needs a term).
  promptText?: string
  disabled?: boolean
  addLabel?: string
  onAdd?: () => void
  autoFocusTrigger?: boolean
}

const DEBOUNCE_MS = 300

// Reusable async picker: debounced server-side search, local loading states,
// and an optional inline "+" action that opens a create dialog.
export function EntityPicker({
  value,
  onChange,
  loadOptions,
  reloadToken = 0,
  selectedOption = null,
  placeholder,
  searchPlaceholder = "Search…",
  emptyText = "No matches.",
  promptText,
  disabled = false,
  addLabel,
  onAdd,
  autoFocusTrigger = false,
}: EntityPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [term, setTerm] = useState("")
  const [options, setOptions] = useState<PickerOption[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const requestId = useRef(0)

  // Load on open and whenever the debounced term or reload token change.
  useEffect(() => {
    if (!isOpen) return

    const id = ++requestId.current
    const controller = new AbortController()

    const handle = setTimeout(
      () => {
        setIsLoading(true)
        setError(null)

        loadOptions(term.trim(), controller.signal)
          .then((data) => {
            if (id !== requestId.current) return
            setOptions(data)
          })
          .catch((err) => {
            if (controller.signal.aborted || id !== requestId.current) return
            setOptions([])
            setError(getErrorMessage(err, "Failed to load options."))
          })
          .finally(() => {
            if (id === requestId.current) setIsLoading(false)
          })
      },
      term ? DEBOUNCE_MS : 0
    )

    return () => {
      clearTimeout(handle)
      controller.abort()
    }
  }, [isOpen, term, reloadToken, loadOptions])

  const handleOpenChange = (next: boolean) => {
    if (disabled) return
    setIsOpen(next)

    if (!next) {
      setTerm("")
      setError(null)
    }
  }

  const select = (option: PickerOption) => {
    onChange(option.id, option)
    setIsOpen(false)
    setTerm("")
  }

  const triggerLabel = selectedOption?.label ?? placeholder

  const body: ReactNode = (
    <div className="flex max-h-72 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-2.5 py-2">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={searchPlaceholder}
          className="h-7 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          autoFocus
        />
        {isLoading && (
          <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-1">
        {error ? (
          <p className="px-2.5 py-6 text-center text-xs text-destructive">
            {error}
          </p>
        ) : !isLoading && options.length === 0 ? (
          <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
            {!term.trim() && promptText ? promptText : emptyText}
          </p>
        ) : (
          options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => select(option)}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-sm outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate">{option.label}</span>
                {option.sublabel && (
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {option.sublabel}
                  </span>
                )}
              </span>

              {option.id === value && (
                <Check className="size-4 shrink-0 text-emerald-500" />
              )}
            </button>
          ))
        )}
      </div>
    </div>
  )

  return (
    <div className="flex w-full min-w-0 items-center gap-1.5">
      <Popover open={isOpen} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              autoFocus={autoFocusTrigger}
              disabled={disabled}
              className="h-9 min-w-0 flex-1 shrink justify-between font-normal"
            />
          }
        >
          <span
            className={`min-w-0 truncate ${selectedOption ? "" : "text-muted-foreground"}`}
          >
            {triggerLabel}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={4}
          className="w-(--anchor-width) min-w-64 p-0"
        >
          {body}
        </PopoverContent>
      </Popover>

      {onAdd && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={disabled}
          onClick={onAdd}
          aria-label={addLabel ?? "Add new"}
          className="shrink-0"
        >
          <Plus />
        </Button>
      )}
    </div>
  )
}
