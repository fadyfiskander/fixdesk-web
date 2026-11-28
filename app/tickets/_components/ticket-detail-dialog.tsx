"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  ClipboardList,
  History,
  Loader2,
  Package,
  Paperclip,
  Pencil,
  RotateCcw,
  Save,
  StickyNote,
  Wrench,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogDescription,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { EntityPicker } from "@/components/dialogs/entity-picker"
import type { PickerOption } from "@/components/dialogs/entity-picker"
import { GetActiveTechnicians } from "@/services/Technicians/technicianServices"
import {
  AddTicketAccessory,
  AddTicketNote,
  AddTicketPayment,
  AddTicketPaymentReversal,
  ApproveTicketQuote,
  AssignTicketTechnician,
  GetTicketById,
  RejectTicketQuote,
  RemoveTicketAccessory,
  SetTicketExpectedDelivery,
  SetTicketInspectionFee,
  SetTicketReceptionCondition,
  SubmitTicketQuote,
  TransitionTicket,
  UpdateTicketDiagnosis,
  UpdateTicketReportedIssue,
} from "@/services/RepairTickets/repairTicketServices"
import {
  ALLOWED_TRANSITIONS,
  centsToAmountInput,
  formatDateTime,
  formatMoney,
  getErrorMessage,
  isTicketClosed,
  localInputToUtc,
  parseAmountToCents,
  ticketStateLabel,
  ticketStateTone,
  utcToLocalInput,
} from "@/lib/tickets"

export type TicketDetailDialogProps = {
  ticketId: string | null
  onClose: () => void
  // Fired after any mutation so the list can refresh its rows.
  onChanged: () => void
}

//#region small shared pieces

function StateBadge({ state }: { state: RepairTicketState }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${ticketStateTone(
        state
      )}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {ticketStateLabel(state)}
    </span>
  )
}

function SectionCard({
  icon: Icon,
  title,
  action,
  children,
}: {
  icon: typeof Wrench
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-border">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-medium">{title}</h3>
        </div>
        {action}
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="min-w-0 text-end text-sm">{children}</span>
    </div>
  )
}

//#endregion

export function TicketDetailDialog({
  ticketId,
  onClose,
  onChanged,
}: TicketDetailDialogProps) {
  // Keying by ticket id remounts the body with fresh state per ticket, so the
  // data-loading effect never has to reset state synchronously.
  return (
    <TicketDetailDialogBody
      key={ticketId ?? "closed"}
      ticketId={ticketId}
      onClose={onClose}
      onChanged={onChanged}
    />
  )
}

function TicketDetailDialogBody({
  ticketId,
  onClose,
  onChanged,
}: TicketDetailDialogProps) {
  const [ticket, setTicket] = useState<RepairTicket | null>(null)
  const [isLoading, setIsLoading] = useState(ticketId !== null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [actionError, setActionError] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<string | null>(null)

  // Field-edit buffers.
  const [reportedIssue, setReportedIssue] = useState("")
  const [diagnosis, setDiagnosis] = useState("")
  const [physicalStatus, setPhysicalStatus] = useState("")
  const [defectDescription, setDefectDescription] = useState("")
  const [inspectionFee, setInspectionFee] = useState("")
  const [expectedDelivery, setExpectedDelivery] = useState("")
  const [newQuoteAmount, setNewQuoteAmount] = useState("")
  const [newQuoteReason, setNewQuoteReason] = useState("")
  const [newPaymentAmount, setNewPaymentAmount] = useState("")
  const [newNote, setNewNote] = useState("")
  const [newAccessoryName, setNewAccessoryName] = useState("")
  const [newAccessoryDescription, setNewAccessoryDescription] = useState("")
  const [technician, setTechnician] = useState<PickerOption | null>(null)

  const [reloadToken, setReloadToken] = useState(0)

  const appliedReload = useCallback(() => {
    setReloadToken((token) => token + 1)
    onChanged()
  }, [onChanged])

  //#region load

  useEffect(() => {
    if (!ticketId) return

    let isCancelled = false

    GetTicketById(ticketId)
      .then((data) => {
        if (isCancelled) return

        if (!data) {
          setLoadError("Ticket not found.")
          return
        }

        setTicket(data)
        setReportedIssue(data.reportedIssue)
        setDiagnosis(data.diagnosis ?? "")
        setPhysicalStatus(data.receptionCondition.physicalStatus)
        setDefectDescription(data.receptionCondition.defectDescription)
        setInspectionFee(centsToAmountInput(data.inspectionFeeInCents))
        setExpectedDelivery(utcToLocalInput(data.expectedDeliveryAtUtc))
        setNewQuoteAmount("")
        setNewQuoteReason("")
        setNewPaymentAmount("")
        setNewNote("")
        setNewAccessoryName("")
        setNewAccessoryDescription("")
        setTechnician(null)
      })
      .catch((error) => {
        if (isCancelled) return
        setLoadError(
          getErrorMessage(error, "Failed to load the ticket. Please try again.")
        )
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [ticketId, reloadToken])

  //#endregion

  // Resolve the assigned technician's display name once technicians are known.
  const loadTechnicians = useCallback(
    async (_term: string, signal: AbortSignal): Promise<PickerOption[]> => {
      const data = await GetActiveTechnicians()

      if (signal.aborted) return []

      // Only technicians linked to a system account can be assigned, because
      // the API stores a technician *user* id on the ticket.
      return data
        .filter((technician) => technician.userId)
        .map((technician) => ({
          id: technician.userId as string,
          label: technician.fullName,
          sublabel: technician.phoneNumber,
        }))
    },
    []
  )

  const runAction = async (
    key: string,
    action: () => Promise<unknown>
  ) => {
    if (pendingAction) return

    setPendingAction(key)
    setActionError(null)

    try {
      await action()
      appliedReload()
    } catch (error) {
      setActionError(
        getErrorMessage(error, "The action failed. Please try again.")
      )
    } finally {
      setPendingAction(null)
    }
  }

  const closed = ticket ? isTicketClosed(ticket.ticketState) : false
  const transitions = ticket ? ALLOWED_TRANSITIONS[ticket.ticketState] : []

  //#endregion

  //#region actions

  const handleTransition = (target: RepairTicketState) => {
    if (!ticket) return

    // Delivering records the warranty + lets the owner override the balance rule.
    if (target === "Delivered") {
      const days = window.prompt(
        "Warranty days for this delivery? (0 for none)",
        "0"
      )
      if (days === null) return

      const parsed = Number(days)
      const warrantyDays = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0

      const allowOutstanding =
        ticket.remainingAmountInCents > 0
          ? window.confirm(
              `This ticket still has ${formatMoney(
                ticket.remainingAmountInCents
              )} outstanding. Deliver anyway?`
            )
          : false

      runAction(`transition-${target}`, () =>
        TransitionTicket(ticket.id, target, {
          warrantyDays,
          allowOutstandingBalance: allowOutstanding,
        })
      )
      return
    }

    runAction(`transition-${target}`, () =>
      TransitionTicket(ticket.id, target)
    )
  }

  const handleSaveReportedIssue = () => {
    if (!ticket) return
    const value = reportedIssue.trim()
    if (!value) {
      setActionError("Reported issue cannot be empty.")
      return
    }
    runAction("reported-issue", () =>
      UpdateTicketReportedIssue(ticket.id, value)
    )
  }

  const handleSaveDiagnosis = () => {
    if (!ticket) return
    const value = diagnosis.trim()
    if (!value) {
      setActionError("Diagnosis cannot be empty.")
      return
    }
    runAction("diagnosis", () => UpdateTicketDiagnosis(ticket.id, value))
  }

  const handleSaveReception = () => {
    if (!ticket) return
    if (!physicalStatus.trim() || !defectDescription.trim()) {
      setActionError("Both physical status and defect description are required.")
      return
    }
    runAction("reception", () =>
      SetTicketReceptionCondition(
        ticket.id,
        physicalStatus.trim(),
        defectDescription.trim()
      )
    )
  }

  const handleSaveInspectionFee = () => {
    if (!ticket) return

    let cents: number | null = null
    if (inspectionFee.trim()) {
      cents = parseAmountToCents(inspectionFee)
      if (cents === null || cents < 0) {
        setActionError("Enter a valid inspection fee of zero or more.")
        return
      }
    }
    runAction("inspection-fee", () =>
      SetTicketInspectionFee(ticket.id, cents)
    )
  }

  const handleSaveExpectedDelivery = () => {
    if (!ticket) return
    runAction("expected-delivery", () =>
      SetTicketExpectedDelivery(ticket.id, localInputToUtc(expectedDelivery))
    )
  }

  const handleAssignTechnician = (id: string | null, option: PickerOption) => {
    if (!ticket) return
    setTechnician(id ? option : null)
    runAction("technician", () => AssignTicketTechnician(ticket.id, id))
  }

  const handleSubmitQuote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!ticket) return

    const cents = parseAmountToCents(newQuoteAmount)
    const reason = newQuoteReason.trim()

    if (cents === null || cents <= 0) {
      setActionError("Enter a quote amount greater than zero.")
      return
    }
    if (!reason) {
      setActionError("Please give a reason for the quote.")
      return
    }

    runAction("submit-quote", async () => {
      await SubmitTicketQuote(ticket.id, cents, reason)
      setNewQuoteAmount("")
      setNewQuoteReason("")
    })
  }

  const handleQuoteDecision = (
    quoteId: string,
    decision: "approve" | "reject"
  ) => {
    if (!ticket) return

    if (decision === "approve") {
      runAction(`quote-${quoteId}`, () =>
        ApproveTicketQuote(ticket.id, quoteId)
      )
      return
    }

    const reason = window.prompt("Reason for rejecting this quote?", "")
    runAction(`quote-${quoteId}`, () =>
      RejectTicketQuote(ticket.id, quoteId, reason?.trim() || null)
    )
  }

  const handleAddPayment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!ticket) return

    const cents = parseAmountToCents(newPaymentAmount)
    if (cents === null || cents <= 0) {
      setActionError("Enter a payment amount greater than zero.")
      return
    }

    runAction("add-payment", async () => {
      await AddTicketPayment(ticket.id, cents)
      setNewPaymentAmount("")
    })
  }

  const handleReversePayment = (paymentId: string, amountInCents: number) => {
    if (!ticket) return

    const input = window.prompt(
      "Reversal amount (leave as-is to reverse the full payment):",
      centsToAmountInput(amountInCents)
    )
    if (input === null) return

    const cents = parseAmountToCents(input)
    if (cents === null || cents <= 0) {
      setActionError("Enter a reversal amount greater than zero.")
      return
    }

    runAction(`reverse-${paymentId}`, () =>
      AddTicketPaymentReversal(ticket.id, paymentId, cents)
    )
  }

  const handleAddNote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!ticket) return

    const content = newNote.trim()
    if (!content) {
      setActionError("Please write a note before saving.")
      return
    }

    runAction("add-note", async () => {
      await AddTicketNote(ticket.id, content)
      setNewNote("")
    })
  }

  const handleAddAccessory = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!ticket) return

    const name = newAccessoryName.trim()
    if (!name) {
      setActionError("Please enter an accessory name.")
      return
    }

    runAction("add-accessory", async () => {
      await AddTicketAccessory(
        ticket.id,
        name,
        newAccessoryDescription.trim() || null
      )
      setNewAccessoryName("")
      setNewAccessoryDescription("")
    })
  }

  const handleRemoveAccessory = (name: string) => {
    if (!ticket) return
    runAction(`remove-accessory-${name}`, () =>
      RemoveTicketAccessory(ticket.id, name)
    )
  }

  //#endregion

  const open = ticketId !== null

  const orderedQuotes = useMemo(
    () => (ticket ? [...ticket.quotes].sort((a, b) => b.versionNumber - a.versionNumber) : []),
    [ticket]
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pendingAction) onClose()
      }}
    >
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-3xl">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : loadError ? (
          <div className="py-8 text-center">
            <p className="text-sm text-destructive">{loadError}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              <RotateCcw />
              Try again
            </Button>
          </div>
        ) : ticket ? (
          <div className="space-y-5">
            <DialogHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <DialogTitle className="text-lg tabular-nums">
                    {ticket.ticketNumberDisplay}
                  </DialogTitle>
                  <StateBadge state={ticket.ticketState} />
                </div>
              </div>
              <DialogDescription>
                {ticket.customerName} · {ticket.deviceModel} · opened{" "}
                {formatDateTime(ticket.createdAtUtc)}
              </DialogDescription>
            </DialogHeader>

            {actionError && (
              <div
                role="alert"
                className="rounded-lg bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
              >
                {actionError}
              </div>
            )}

            {/* Transitions */}
            <SectionCard icon={ArrowRight} title="Status">
              {closed ? (
                <p className="text-sm text-muted-foreground">
                  This ticket is {ticketStateLabel(ticket.ticketState).toLowerCase()} and can no
                  longer change.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {transitions.map((target) => {
                    const key = `transition-${target}`
                    return (
                      <Button
                        key={target}
                        type="button"
                        size="sm"
                        variant={target === "Delivered" ? "default" : "outline"}
                        disabled={pendingAction !== null}
                        onClick={() => handleTransition(target)}
                      >
                        {pendingAction === key && (
                          <Loader2 className="animate-spin" />
                        )}
                        Move to {ticketStateLabel(target)}
                      </Button>
                    )
                  })}
                </div>
              )}
            </SectionCard>

            {/* Summary */}
            <SectionCard icon={ClipboardList} title="Summary">
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailRow label="Customer">
                  {ticket.customerName}
                </DetailRow>
                <DetailRow label="Phone">
                  <bdi dir="ltr">{ticket.customerPhoneNumber}</bdi>
                </DetailRow>
                <DetailRow label="Device">{ticket.deviceModel}</DetailRow>
                <DetailRow label="Serial">
                  {ticket.deviceSerialNumber ? (
                    <bdi dir="ltr">{ticket.deviceSerialNumber}</bdi>
                  ) : (
                    "—"
                  )}
                </DetailRow>
                <DetailRow label="Expected delivery">
                  {formatDateTime(ticket.expectedDeliveryAtUtc)}
                </DetailRow>
                <DetailRow label="Warranty">
                  {ticket.warrantyDays
                    ? `${ticket.warrantyDays} day(s)`
                    : "—"}
                </DetailRow>
              </div>

              <Separator />

              <div className="grid gap-2 rounded-lg bg-muted/40 p-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">Due</p>
                  <p className="font-medium tabular-nums">
                    {formatMoney(ticket.dueAmountInCents)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Paid</p>
                  <p className="font-medium tabular-nums">
                    {formatMoney(ticket.totalPaidInCents)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Remaining</p>
                  <p
                    className={`font-medium tabular-nums ${
                      ticket.remainingAmountInCents > 0 ? "text-destructive" : ""
                    }`}
                  >
                    {formatMoney(ticket.remainingAmountInCents)}
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* Issue + diagnosis */}
            <SectionCard icon={Pencil} title="Issue & diagnosis">
              <Field>
                <FieldLabel htmlFor="td-issue">Reported issue</FieldLabel>
                <Textarea
                  id="td-issue"
                  rows={2}
                  value={reportedIssue}
                  onChange={(event) => setReportedIssue(event.target.value)}
                  disabled={closed || pendingAction !== null}
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={closed || pendingAction !== null}
                    onClick={handleSaveReportedIssue}
                  >
                    {pendingAction === "reported-issue" ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Save />
                    )}
                    Save issue
                  </Button>
                </div>
              </Field>

              <Field>
                <FieldLabel htmlFor="td-diagnosis">Diagnosis</FieldLabel>
                <Textarea
                  id="td-diagnosis"
                  rows={2}
                  value={diagnosis}
                  onChange={(event) => setDiagnosis(event.target.value)}
                  placeholder="Technician findings"
                  disabled={closed || pendingAction !== null}
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={closed || pendingAction !== null}
                    onClick={handleSaveDiagnosis}
                  >
                    {pendingAction === "diagnosis" ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Save />
                    )}
                    Save diagnosis
                  </Button>
                </div>
              </Field>
            </SectionCard>

            {/* Reception condition */}
            <SectionCard icon={Package} title="Reception condition">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="td-physical">Physical status</FieldLabel>
                  <Input
                    id="td-physical"
                    value={physicalStatus}
                    onChange={(event) => setPhysicalStatus(event.target.value)}
                    disabled={closed || pendingAction !== null}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="td-defect">Defect description</FieldLabel>
                  <Input
                    id="td-defect"
                    value={defectDescription}
                    onChange={(event) =>
                      setDefectDescription(event.target.value)
                    }
                    disabled={closed || pendingAction !== null}
                  />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={closed || pendingAction !== null}
                  onClick={handleSaveReception}
                >
                  {pendingAction === "reception" ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Save />
                  )}
                  Save condition
                </Button>
              </div>
            </SectionCard>

            {/* Technician + fee + delivery */}
            <SectionCard icon={Wrench} title="Assignment & fees">
              <Field>
                <FieldLabel>Assigned technician</FieldLabel>
                <EntityPicker
                  value={technician?.id ?? ticket.assignedTechnicianId}
                  onChange={handleAssignTechnician}
                  loadOptions={loadTechnicians}
                  selectedOption={technician}
                  placeholder="Unassigned"
                  searchPlaceholder="Search technicians…"
                  emptyText="No assignable technicians."
                  disabled={closed || pendingAction !== null}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Only technicians linked to a system account can be assigned.
                </p>
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="td-fee">Inspection fee</FieldLabel>
                  <div className="flex items-center gap-2">
                    <Input
                      id="td-fee"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      dir="ltr"
                      value={inspectionFee}
                      onChange={(event) =>
                        setInspectionFee(event.target.value)
                      }
                      placeholder="None"
                      disabled={closed || pendingAction !== null}
                      className="text-start"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label="Save inspection fee"
                      disabled={closed || pendingAction !== null}
                      onClick={handleSaveInspectionFee}
                      className="shrink-0"
                    >
                      {pendingAction === "inspection-fee" ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Check />
                      )}
                    </Button>
                  </div>
                </Field>

                <Field>
                  <FieldLabel htmlFor="td-expected">Expected delivery</FieldLabel>
                  <div className="flex items-center gap-2">
                    <Input
                      id="td-expected"
                      type="datetime-local"
                      dir="ltr"
                      value={expectedDelivery}
                      onChange={(event) =>
                        setExpectedDelivery(event.target.value)
                      }
                      disabled={closed || pendingAction !== null}
                      className="text-start"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label="Save expected delivery"
                      disabled={closed || pendingAction !== null}
                      onClick={handleSaveExpectedDelivery}
                      className="shrink-0"
                    >
                      {pendingAction === "expected-delivery" ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Check />
                      )}
                    </Button>
                  </div>
                </Field>
              </div>
            </SectionCard>

            {/* Quotes */}
            <SectionCard icon={Banknote} title="Quotes">
              {orderedQuotes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No quotes yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {orderedQuotes.map((quote) => (
                    <li
                      key={quote.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm">
                          <span className="font-medium tabular-nums">
                            {formatMoney(quote.amountInCents)}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}
                            · v{quote.versionNumber}
                          </span>
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {quote.reason}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            quote.status === "Approved"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : quote.status === "Rejected"
                                ? "bg-destructive/10 text-destructive"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {quote.status}
                        </span>

                        {quote.status === "Pending" && !closed && (
                          <>
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              disabled={pendingAction !== null}
                              onClick={() =>
                                handleQuoteDecision(quote.id, "approve")
                              }
                            >
                              {pendingAction === `quote-${quote.id}` ? (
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
                              disabled={pendingAction !== null}
                              onClick={() =>
                                handleQuoteDecision(quote.id, "reject")
                              }
                            >
                              <X />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {!closed && (
                <form
                  onSubmit={handleSubmitQuote}
                  className="grid gap-3 rounded-lg bg-muted/40 p-3 sm:grid-cols-[8rem_1fr_auto]"
                >
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    dir="ltr"
                    value={newQuoteAmount}
                    onChange={(event) => setNewQuoteAmount(event.target.value)}
                    placeholder="Amount"
                    disabled={pendingAction !== null}
                    className="text-start"
                  />
                  <Input
                    value={newQuoteReason}
                    onChange={(event) => setNewQuoteReason(event.target.value)}
                    placeholder="Reason for the quote"
                    disabled={pendingAction !== null}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={pendingAction !== null}
                  >
                    {pendingAction === "submit-quote" && (
                      <Loader2 className="animate-spin" />
                    )}
                    Submit quote
                  </Button>
                </form>
              )}
            </SectionCard>

            {/* Payments */}
            <SectionCard icon={Banknote} title="Payments">
              {ticket.payments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payments yet.</p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {ticket.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                    >
                      <div>
                        <span
                          className={`font-medium tabular-nums ${
                            payment.type === "Reversal" ? "text-destructive" : ""
                          }`}
                        >
                          {payment.type === "Reversal" ? "−" : "+"}
                          {formatMoney(payment.amountInCents)}
                        </span>
                        <span className="ms-2 text-xs text-muted-foreground">
                          {payment.type} · {formatDateTime(payment.createdAtUtc)}
                        </span>
                      </div>

                      {payment.type === "Payment" && !closed && (
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          className="text-muted-foreground"
                          disabled={pendingAction !== null}
                          onClick={() =>
                            handleReversePayment(
                              payment.id,
                              payment.amountInCents
                            )
                          }
                        >
                          {pendingAction === `reverse-${payment.id}` ? (
                            <Loader2 className="animate-spin" />
                          ) : (
                            <RotateCcw />
                          )}
                          Reverse
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {!closed && (
                <form
                  onSubmit={handleAddPayment}
                  className="flex items-center gap-3"
                >
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    dir="ltr"
                    value={newPaymentAmount}
                    onChange={(event) => setNewPaymentAmount(event.target.value)}
                    placeholder="Amount received"
                    disabled={pendingAction !== null}
                    className="max-w-48 text-start"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={pendingAction !== null}
                  >
                    {pendingAction === "add-payment" && (
                      <Loader2 className="animate-spin" />
                    )}
                    Add payment
                  </Button>
                </form>
              )}
            </SectionCard>

            {/* Notes */}
            <SectionCard icon={StickyNote} title="Notes">
              {ticket.notes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No notes yet.</p>
              ) : (
                <ul className="space-y-2">
                  {ticket.notes.map((note) => (
                    <li
                      key={note.id}
                      className="rounded-lg border border-border px-3 py-2.5"
                    >
                      <p className="whitespace-pre-line text-sm">
                        {note.content}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateTime(note.createdAtUtc)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleAddNote} className="space-y-2">
                <Textarea
                  rows={2}
                  value={newNote}
                  onChange={(event) => setNewNote(event.target.value)}
                  placeholder="Write a note (notes are permanent)"
                  disabled={pendingAction !== null}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={pendingAction !== null}
                  >
                    {pendingAction === "add-note" && (
                      <Loader2 className="animate-spin" />
                    )}
                    Add note
                  </Button>
                </div>
              </form>
            </SectionCard>

            {/* Accessories */}
            <SectionCard icon={Paperclip} title="Accessories">
              {ticket.accessories.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No accessories recorded.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {ticket.accessories.map((accessory) => (
                    <li
                      key={accessory.name}
                      className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs"
                    >
                      <span>{accessory.name}</span>
                      {accessory.description && (
                        <span className="text-muted-foreground">
                          · {accessory.description}
                        </span>
                      )}
                      {!closed && (
                        <button
                          type="button"
                          aria-label={`Remove ${accessory.name}`}
                          disabled={pendingAction !== null}
                          onClick={() => handleRemoveAccessory(accessory.name)}
                          className="text-muted-foreground hover:text-destructive disabled:opacity-50"
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {!closed && (
                <form
                  onSubmit={handleAddAccessory}
                  className="flex items-center gap-2"
                >
                  <Input
                    value={newAccessoryName}
                    onChange={(event) =>
                      setNewAccessoryName(event.target.value)
                    }
                    placeholder="Accessory name"
                    disabled={pendingAction !== null}
                    className="max-w-48"
                  />
                  <Input
                    value={newAccessoryDescription}
                    onChange={(event) =>
                      setNewAccessoryDescription(event.target.value)
                    }
                    placeholder="Note (optional)"
                    disabled={pendingAction !== null}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={pendingAction !== null}
                    className="shrink-0"
                  >
                    {pendingAction === "add-accessory" && (
                      <Loader2 className="animate-spin" />
                    )}
                    Add
                  </Button>
                </form>
              )}
            </SectionCard>

            {/* History */}
            <SectionCard icon={History} title="Status history">
              {ticket.statusHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No history recorded.
                </p>
              ) : (
                <ol className="relative space-y-4 border-s border-border ps-4">
                  {[...ticket.statusHistory]
                    .sort(
                      (a, b) =>
                        new Date(b.changedAtUtc).getTime() -
                        new Date(a.changedAtUtc).getTime()
                    )
                    .map((entry) => (
                      <li key={entry.id} className="relative">
                        <span className="absolute -start-[1.4rem] top-1 size-2.5 rounded-full bg-primary" />
                        <p className="text-sm">
                          {entry.fromState
                            ? `${ticketStateLabel(
                                entry.fromState
                              )} → ${ticketStateLabel(entry.toState)}`
                            : `Opened as ${ticketStateLabel(entry.toState)}`}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDateTime(entry.changedAtUtc)}
                        </p>
                      </li>
                    ))}
                </ol>
              )}
            </SectionCard>

            <div className="flex items-center justify-between gap-3">
              {ticket.totalPaidInCents > 0 && (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <BadgeCheck className="size-3.5 text-emerald-500" />
                  Paid {formatMoney(ticket.totalPaidInCents)} of{" "}
                  {formatMoney(ticket.dueAmountInCents)}
                </span>
              )}

              <Button
                type="button"
                variant="outline"
                className="ms-auto"
                disabled={pendingAction !== null}
                onClick={onClose}
              >
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
