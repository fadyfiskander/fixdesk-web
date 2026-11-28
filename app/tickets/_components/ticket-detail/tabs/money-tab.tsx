"use client"

import { useMemo, useState } from "react"
import type { FormEvent } from "react"
import { Check, Loader2, RotateCcw, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AddTicketPayment,
  AddTicketPaymentReversal,
  ApproveTicketQuote,
  RejectTicketQuote,
  SubmitTicketQuote,
} from "@/services/RepairTickets/repairTicketServices"
import {
  formatDateTime,
  formatMoney,
  parseAmountToCents,
} from "@/lib/tickets"

import { RejectQuoteDialog, ReversePaymentDialog } from "../prompts"
import { Block, EmptyText, InlineError, StatusPill } from "../ui"
import type { RunAction, TicketPanelProps } from "../use-ticket-detail"

type FormProps = {
  ticketId: string
  busy: boolean
  pending: string | null
  run: RunAction
}

function QuoteForm({ ticketId, busy, pending, run }: FormProps) {
  const [amount, setAmount] = useState("")
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const cents = parseAmountToCents(amount)
    const text = reason.trim()

    if (cents === null || cents <= 0) {
      setError("Enter an amount greater than zero.")
      return
    }
    if (!text) {
      setError("Add a reason for the quote.")
      return
    }

    setError(null)

    if (await run("submit-quote", () => SubmitTicketQuote(ticketId, cents, text))) {
      setAmount("")
      setReason("")
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg bg-muted/40 p-3">
      <div className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto]">
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          dir="ltr"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Amount"
          aria-label="Quote amount"
          disabled={busy}
          className="text-start"
        />
        <Input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Reason for the quote"
          aria-label="Quote reason"
          disabled={busy}
        />
        <Button type="submit" disabled={busy}>
          {pending === "submit-quote" && <Loader2 className="animate-spin" />}
          Submit quote
        </Button>
      </div>
      <InlineError>{error}</InlineError>
    </form>
  )
}

function PaymentForm({ ticketId, busy, pending, run }: FormProps) {
  const [amount, setAmount] = useState("")
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const cents = parseAmountToCents(amount)

    if (cents === null || cents <= 0) {
      setError("Enter an amount greater than zero.")
      return
    }

    setError(null)

    if (await run("add-payment", () => AddTicketPayment(ticketId, cents))) {
      setAmount("")
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex items-center gap-3">
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          dir="ltr"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Amount received"
          aria-label="Payment amount"
          disabled={busy}
          className="max-w-48 text-start"
        />
        <Button type="submit" variant="outline" disabled={busy}>
          {pending === "add-payment" && <Loader2 className="animate-spin" />}
          Add payment
        </Button>
      </div>
      <InlineError>{error}</InlineError>
    </form>
  )
}

export function TicketMoneyTab({
  ticket,
  closed,
  busy,
  pending,
  run,
}: TicketPanelProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [reversing, setReversing] = useState<{
    id: string
    amountInCents: number
  } | null>(null)

  const quotes = useMemo(
    () => [...ticket.quotes].sort((a, b) => b.versionNumber - a.versionNumber),
    [ticket.quotes]
  )

  return (
    <div className="space-y-8">
      <Block title="Quotes">
        {quotes.length === 0 ? (
          <EmptyText>No quotes yet.</EmptyText>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {quotes.map((quote) => (
              <li
                key={quote.id}
                className="flex items-start justify-between gap-4 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="flex items-baseline gap-2">
                    <span className="text-base font-semibold tabular-nums">
                      {formatMoney(quote.amountInCents)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Version {quote.versionNumber}
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {quote.reason}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <StatusPill status={quote.status} />

                  {quote.status === "Pending" && !closed && (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          run(`quote-${quote.id}`, () =>
                            ApproveTicketQuote(ticket.id, quote.id)
                          )
                        }
                      >
                        {pending === `quote-${quote.id}` ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Check />
                        )}
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={busy}
                        onClick={() => setRejectingId(quote.id)}
                      >
                        <X />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {!closed && (
          <QuoteForm
            ticketId={ticket.id}
            busy={busy}
            pending={pending}
            run={run}
          />
        )}
      </Block>

      <Block title="Payments">
        {ticket.payments.length === 0 ? (
          <EmptyText>No payments yet.</EmptyText>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {ticket.payments.map((payment) => {
              const isReversal = payment.type === "Reversal"

              return (
                <li
                  key={payment.id}
                  className="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <div>
                    <p
                      className={`text-sm font-semibold tabular-nums ${
                        isReversal ? "text-destructive" : ""
                      }`}
                    >
                      {isReversal ? "−" : "+"}
                      {formatMoney(payment.amountInCents)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {payment.type}, {formatDateTime(payment.createdAtUtc)}
                    </p>
                  </div>

                  {payment.type === "Payment" && !closed && (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      className="text-muted-foreground"
                      disabled={busy}
                      onClick={() =>
                        setReversing({
                          id: payment.id,
                          amountInCents: payment.amountInCents,
                        })
                      }
                    >
                      {pending === `reverse-${payment.id}` ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <RotateCcw />
                      )}
                      Reverse
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {!closed && (
          <PaymentForm
            ticketId={ticket.id}
            busy={busy}
            pending={pending}
            run={run}
          />
        )}
      </Block>

      {rejectingId && (
        <RejectQuoteDialog
          busy={busy}
          onCancel={() => setRejectingId(null)}
          onConfirm={async (reason) => {
            const ok = await run(`quote-${rejectingId}`, () =>
              RejectTicketQuote(ticket.id, rejectingId, reason)
            )
            if (ok) setRejectingId(null)
          }}
        />
      )}

      {reversing && (
        <ReversePaymentDialog
          amountInCents={reversing.amountInCents}
          busy={busy}
          onCancel={() => setReversing(null)}
          onConfirm={async (cents) => {
            const ok = await run(`reverse-${reversing.id}`, () =>
              AddTicketPaymentReversal(ticket.id, reversing.id, cents)
            )
            if (ok) setReversing(null)
          }}
        />
      )}
    </div>
  )
}
