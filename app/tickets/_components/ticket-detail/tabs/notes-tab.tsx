"use client"

import { useState } from "react"
import type { FormEvent } from "react"
import { Loader2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  AddTicketAccessory,
  AddTicketNote,
  RemoveTicketAccessory,
} from "@/services/RepairTickets/repairTicketServices"
import { formatDateTime } from "@/lib/tickets"

import { Block, EmptyText, InlineError } from "../ui"
import type { TicketPanelProps } from "../use-ticket-detail"

function NoteForm({ ticket, busy, pending, run }: TicketPanelProps) {
  const [content, setContent] = useState("")
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const text = content.trim()

    if (!text) {
      setError("Write a note before adding it.")
      return
    }

    setError(null)

    if (await run("add-note", () => AddTicketNote(ticket.id, text))) {
      setContent("")
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <Textarea
        rows={2}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Write a note"
        aria-label="New note"
        disabled={busy}
      />
      <div className="flex items-center justify-between gap-3">
        <InlineError>{error}</InlineError>
        <Button type="submit" variant="outline" className="ms-auto" disabled={busy}>
          {pending === "add-note" && <Loader2 className="animate-spin" />}
          Add note
        </Button>
      </div>
    </form>
  )
}

function AccessoryForm({ ticket, busy, pending, run }: TicketPanelProps) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const accessory = name.trim()

    if (!accessory) {
      setError("Enter the accessory name.")
      return
    }

    setError(null)

    const ok = await run("add-accessory", () =>
      AddTicketAccessory(ticket.id, accessory, description.trim() || null)
    )

    if (ok) {
      setName("")
      setDescription("")
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Accessory"
          aria-label="Accessory name"
          disabled={busy}
        />
        <Input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Note (optional)"
          aria-label="Accessory note"
          disabled={busy}
          className="order-3 col-span-2 sm:order-none sm:col-span-1"
        />
        <Button type="submit" variant="outline" disabled={busy}>
          {pending === "add-accessory" && <Loader2 className="animate-spin" />}
          Add
        </Button>
      </div>
      <InlineError>{error}</InlineError>
    </form>
  )
}

export function TicketNotesTab(props: TicketPanelProps) {
  const { ticket, closed, busy, run } = props

  return (
    <div className="space-y-8">
      <Block title="Notes" description="Notes can't be edited or deleted.">
        {ticket.notes.length === 0 ? (
          <EmptyText>No notes yet.</EmptyText>
        ) : (
          <ul className="space-y-2">
            {ticket.notes.map((note) => (
              <li
                key={note.id}
                className="rounded-lg border border-border px-4 py-3"
              >
                <p className="whitespace-pre-line text-sm">{note.content}</p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {formatDateTime(note.createdAtUtc)}
                </p>
              </li>
            ))}
          </ul>
        )}

        <NoteForm {...props} />
      </Block>

      <Block title="Accessories" description="Items received with the device.">
        {ticket.accessories.length === 0 ? (
          <EmptyText>No accessories recorded.</EmptyText>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {ticket.accessories.map((accessory) => (
              <li
                key={accessory.name}
                className="inline-flex items-center gap-1.5 rounded-full bg-muted py-1 ps-3 pe-2 text-xs"
              >
                <span className="font-medium">{accessory.name}</span>
                {accessory.description && (
                  <span className="text-muted-foreground">
                    {accessory.description}
                  </span>
                )}
                {!closed && (
                  <button
                    type="button"
                    aria-label={`Remove ${accessory.name}`}
                    disabled={busy}
                    onClick={() =>
                      run(`remove-accessory-${accessory.name}`, () =>
                        RemoveTicketAccessory(ticket.id, accessory.name)
                      )
                    }
                    className="rounded-full p-0.5 text-muted-foreground hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {!closed && <AccessoryForm {...props} />}
      </Block>
    </div>
  )
}
