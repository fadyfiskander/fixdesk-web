import { ticketStateLabel, ticketStateTone } from "@/lib/tickets"
import { cn } from "@/lib/utils"

// Shared by the tickets table and the ticket detail dialog.
export function StateBadge({ state }: { state: RepairTicketState }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        ticketStateTone(state)
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {ticketStateLabel(state)}
    </span>
  )
}
