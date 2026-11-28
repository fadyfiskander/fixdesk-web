// Pure, UI-agnostic helpers for the repair-ticket screens.

// All money crosses the API as integer cents (financial rule). Rendering stays
// currency-agnostic because the API never returns a currency code.
export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

// Parses a user-typed amount (whole currency units) into integer cents.
// Returns null when the input is empty or not a number.
export function parseAmountToCents(amount: string): number | null {
  const trimmed = amount.trim()

  if (!trimmed) return null

  const parsed = Number(trimmed)

  if (!Number.isFinite(parsed)) return null

  return Math.round(parsed * 100)
}

export function centsToAmountInput(cents: number | null): string {
  return cents === null ? "" : (cents / 100).toFixed(2)
}

export function formatTicketNumber(ticketNumber: number): string {
  return `FD-${String(ticketNumber).padStart(6, "0")}`
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—"

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

export function formatDate(value: string | null): string {
  if (!value) return "—"

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date)
}

// Converts a UTC ISO string to a value the datetime-local input accepts.
export function utcToLocalInput(value: string | null): string {
  if (!value) return ""

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ""

  const pad = (n: number) => String(n).padStart(2, "0")

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// Converts a datetime-local input value to a UTC ISO string (null when empty).
export function localInputToUtc(value: string): string | null {
  if (!value) return null

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return null

  return date.toISOString()
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

// ===== Ticket state metadata =====

// Mirrors the domain's AllowedTransitions map. The aggregate still enforces the
// rules server-side (approved-quote, outstanding-balance); this only drives the
// buttons we offer.
export const ALLOWED_TRANSITIONS: Record<
  RepairTicketState,
  RepairTicketState[]
> = {
  Received: ["AwaitingApproval", "Cancelled"],
  AwaitingApproval: ["InRepair", "Rejected"],
  InRepair: ["Ready", "AwaitingApproval"],
  Ready: ["Delivered"],
  Rejected: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
}

const STATE_LABELS: Record<RepairTicketState, string> = {
  Received: "Received",
  AwaitingApproval: "Awaiting approval",
  InRepair: "In repair",
  Ready: "Ready",
  Delivered: "Delivered",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
}

export function ticketStateLabel(state: RepairTicketState): string {
  return STATE_LABELS[state] ?? state
}

// Tone classes for the state badge, kept consistent with the other screens.
export function ticketStateTone(state: RepairTicketState): string {
  switch (state) {
    case "Delivered":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
    case "Ready":
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400"
    case "InRepair":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400"
    case "AwaitingApproval":
      return "bg-violet-500/10 text-violet-600 dark:text-violet-400"
    case "Rejected":
      return "bg-destructive/10 text-destructive"
    case "Cancelled":
      return "bg-muted text-muted-foreground"
    case "Received":
    default:
      return "bg-muted text-foreground"
  }
}

// A ticket is "closed" once it is delivered or cancelled and refuses edits.
export function isTicketClosed(state: RepairTicketState): boolean {
  return state === "Delivered" || state === "Cancelled"
}

// States that count as work-in-progress for the list filter.
export function isWorkInProgress(state: RepairTicketState): boolean {
  return !isTicketClosed(state)
}

export const TICKET_STATE_ORDER: RepairTicketState[] = [
  "Received",
  "AwaitingApproval",
  "InRepair",
  "Ready",
  "Rejected",
  "Delivered",
  "Cancelled",
]
