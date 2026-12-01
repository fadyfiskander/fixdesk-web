import { StatusBadge } from "@/components/data-view"
import type { BadgeTone } from "@/components/data-view"
import { ticketStateLabel } from "@/lib/tickets"

const STATE_TONES: Record<RepairTicketState, BadgeTone> = {
  Delivered: "success",
  Ready: "info",
  InRepair: "warning",
  AwaitingApproval: "violet",
  Rejected: "danger",
  Cancelled: "muted",
  Received: "neutral",
}

// Shared by the tickets list and the ticket detail dialog.
export function StateBadge({ state }: { state: RepairTicketState }) {
  return (
    <StatusBadge tone={STATE_TONES[state] ?? "muted"}>
      {ticketStateLabel(state)}
    </StatusBadge>
  )
}
