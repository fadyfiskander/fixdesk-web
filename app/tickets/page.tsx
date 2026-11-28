"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Plus } from "lucide-react"

import AppShell from "@/components/app-shell"
import { Button } from "@/components/ui/button"

import { TicketDetailDialog } from "./_components/ticket-detail"
import { TicketsTable } from "./_components/tickets-table"
import { TicketsToolbar } from "./_components/tickets-toolbar"
import { useTickets } from "./_components/use-tickets"

// The create dialog is only needed once it's opened, so it's code-split.
const OpenTicketDialog = dynamic(
  () => import("./_components/open-ticket").then((m) => m.OpenTicketDialog),
  { ssr: false }
)

function TicketsPage() {
  const list = useTickets()

  const [openDialogIsOpen, setOpenDialogIsOpen] = useState(false)
  const [detailTicketId, setDetailTicketId] = useState<string | null>(null)

  const handleTicketOpened = (ticket: RepairTicket) => {
    setOpenDialogIsOpen(false)
    list.refresh()
    // Jump straight into the new ticket.
    setDetailTicketId(ticket.id)
  }

  return (
    <div className="h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Repair tickets
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track every device from reception to delivery.
          </p>
        </div>

        <Button className="h-9 px-3.5" onClick={() => setOpenDialogIsOpen(true)}>
          <Plus className="size-4" />
          Open ticket
        </Button>
      </header>

      <TicketsToolbar
        filter={list.filter}
        counts={list.counts}
        searchTerm={list.searchTerm}
        onFilterChange={list.setFilter}
        onSearchChange={list.setSearchTerm}
      />

      <TicketsTable
        tickets={list.visibleTickets}
        filter={list.filter}
        searchTerm={list.searchTerm}
        isLoading={list.isLoading}
        showSkeleton={list.showSkeleton}
        isRefreshing={list.isRefreshing}
        loadError={list.loadError}
        onRefresh={list.retry}
        onSelect={setDetailTicketId}
        onCreate={() => setOpenDialogIsOpen(true)}
      />

      {openDialogIsOpen && (
        <OpenTicketDialog
          open={openDialogIsOpen}
          onClose={() => setOpenDialogIsOpen(false)}
          onSuccess={handleTicketOpened}
        />
      )}

      <TicketDetailDialog
        ticketId={detailTicketId}
        onClose={() => setDetailTicketId(null)}
        onChanged={list.refresh}
      />
    </div>
  )
}

export default function Page() {
  return (
    <AppShell>
      <TicketsPage />
    </AppShell>
  )
}
