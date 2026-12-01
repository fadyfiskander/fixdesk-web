"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Plus } from "lucide-react"

import AppShell from "@/components/app-shell"
import { PageContainer, PageHeader } from "@/components/data-view"
import { Button } from "@/components/ui/button"

import { TicketDetailDialog } from "./_components/ticket-detail"
import { TicketsTable } from "./_components/tickets-table"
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
    <PageContainer>
      <PageHeader
        title="Repair tickets"
        description="Track every device from reception to delivery."
        actions={
          <Button
            type="button"
            className="h-9 px-3.5"
            onClick={() => setOpenDialogIsOpen(true)}
          >
            <Plus className="size-4" />
            Open ticket
          </Button>
        }
      />

      <TicketsTable
        tickets={list.visibleTickets}
        filter={list.filter}
        counts={list.counts}
        searchTerm={list.searchTerm}
        isLoading={list.isLoading}
        showSkeleton={list.showSkeleton}
        isRefreshing={list.isRefreshing}
        loadError={list.loadError}
        onFilterChange={list.setFilter}
        onSearchChange={list.setSearchTerm}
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
    </PageContainer>
  )
}

export default function Page() {
  return (
    <AppShell>
      <TicketsPage />
    </AppShell>
  )
}
