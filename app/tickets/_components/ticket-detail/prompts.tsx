"use client"

import { useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  centsToAmountInput,
  formatMoney,
  parseAmountToCents,
} from "@/lib/tickets"

import { InlineError } from "./ui"

// Small confirmation dialogs that replace window.prompt / window.confirm.
// Mount one to open it; it asks for its own input and reports back.

type ShellProps = {
  title: string
  description?: string
  confirmLabel: string
  busy: boolean
  confirmDisabled?: boolean
  onCancel: () => void
  onConfirm: () => void
  children: ReactNode
}

function PromptShell({
  title,
  description,
  confirmLabel,
  busy,
  confirmDisabled,
  onCancel,
  onConfirm,
  children,
}: ShellProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onConfirm()
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !busy) onCancel()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>

          {children}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy || confirmDisabled}>
              {busy && <Loader2 className="animate-spin" />}
              {confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

//#region deliver

export function DeliverTicketDialog({
  remainingInCents,
  busy,
  onCancel,
  onConfirm,
}: {
  remainingInCents: number
  busy: boolean
  onCancel: () => void
  onConfirm: (warrantyDays: number, allowOutstandingBalance: boolean) => void
}) {
  const [days, setDays] = useState("0")
  const [allowOutstanding, setAllowOutstanding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const hasBalance = remainingInCents > 0

  const confirm = () => {
    const parsed = Number(days)

    if (!Number.isInteger(parsed) || parsed < 0) {
      setError("Enter 0 or a whole number of days.")
      return
    }

    onConfirm(parsed, allowOutstanding)
  }

  return (
    <PromptShell
      title="Deliver this device"
      description="Delivering closes the ticket. It can't be changed afterwards."
      confirmLabel="Deliver"
      busy={busy}
      confirmDisabled={hasBalance && !allowOutstanding}
      onCancel={onCancel}
      onConfirm={confirm}
    >
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="deliver-warranty">Warranty (days)</FieldLabel>
        <Input
          id="deliver-warranty"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          dir="ltr"
          value={days}
          onChange={(event) => {
            setDays(event.target.value)
            setError(null)
          }}
          disabled={busy}
          className="text-start"
          aria-invalid={error ? true : undefined}
        />
        <InlineError>{error}</InlineError>
      </Field>

      {hasBalance && (
        <label className="flex items-start gap-2.5 rounded-lg bg-destructive/10 p-3 text-sm">
          <input
            type="checkbox"
            checked={allowOutstanding}
            onChange={(event) => setAllowOutstanding(event.target.checked)}
            disabled={busy}
            className="mt-0.5 size-4 accent-primary"
          />
          <span>
            <span className="font-medium text-destructive tabular-nums">
              {formatMoney(remainingInCents)}
            </span>{" "}
            is still unpaid. Deliver anyway.
          </span>
        </label>
      )}
    </PromptShell>
  )
}

//#endregion

//#region quotes & payments

export function RejectQuoteDialog({
  busy,
  onCancel,
  onConfirm,
}: {
  busy: boolean
  onCancel: () => void
  onConfirm: (reason: string | null) => void
}) {
  const [reason, setReason] = useState("")

  return (
    <PromptShell
      title="Reject this quote"
      confirmLabel="Reject quote"
      busy={busy}
      onCancel={onCancel}
      onConfirm={() => onConfirm(reason.trim() || null)}
    >
      <Field>
        <FieldLabel htmlFor="reject-reason">Reason (optional)</FieldLabel>
        <Textarea
          id="reject-reason"
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          disabled={busy}
        />
      </Field>
    </PromptShell>
  )
}

export function ReversePaymentDialog({
  amountInCents,
  busy,
  onCancel,
  onConfirm,
}: {
  amountInCents: number
  busy: boolean
  onCancel: () => void
  onConfirm: (amountInCents: number) => void
}) {
  const [amount, setAmount] = useState(centsToAmountInput(amountInCents))
  const [error, setError] = useState<string | null>(null)

  const confirm = () => {
    const cents = parseAmountToCents(amount)

    if (cents === null || cents <= 0) {
      setError("Enter an amount greater than zero.")
      return
    }

    onConfirm(cents)
  }

  return (
    <PromptShell
      title="Reverse payment"
      description={`Original payment: ${formatMoney(amountInCents)}. Lower the amount for a partial reversal.`}
      confirmLabel="Reverse"
      busy={busy}
      onCancel={onCancel}
      onConfirm={confirm}
    >
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="reverse-amount">Amount to reverse</FieldLabel>
        <Input
          id="reverse-amount"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          dir="ltr"
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value)
            setError(null)
          }}
          disabled={busy}
          className="text-start"
          aria-invalid={error ? true : undefined}
        />
        <InlineError>{error}</InlineError>
      </Field>
    </PromptShell>
  )
}

//#endregion
