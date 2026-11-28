"use client"

import { useState } from "react"
import type { ReactNode } from "react"
import dynamic from "next/dynamic"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { EntityPicker } from "@/components/dialogs/entity-picker"

import { AccessoriesField } from "./accessories-field"
import { useOpenTicketForm } from "./use-open-ticket-form"

// Only needed once the user opens them, so they stay out of the page bundle.
const CustomerDialog = dynamic(
  () => import("@/components/dialogs/customer-dialog").then((m) => m.CustomerDialog),
  { ssr: false }
)

const DeviceDialog = dynamic(
  () => import("@/components/dialogs/device-dialog").then((m) => m.DeviceDialog),
  { ssr: false }
)

export type OpenTicketDialogProps = {
  open: boolean
  onClose: () => void
  onSuccess: (ticket: RepairTicket) => void
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}

const Optional = () => (
  <span className="font-normal text-muted-foreground">(optional)</span>
)

export function OpenTicketDialog({
  open,
  onClose,
  onSuccess,
}: OpenTicketDialogProps) {
  const form = useOpenTicketForm({ open, onSuccess })
  const { values, errors, isSaving } = form

  const [customerDialogOpen, setCustomerDialogOpen] = useState(false)
  const [deviceDialogOpen, setDeviceDialogOpen] = useState(false)

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !isSaving) onClose()
        }}
      >
        <DialogContent className="flex max-h-[92svh] flex-col gap-0 p-0 sm:max-w-2xl">
          <form
            onSubmit={form.submit}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            <DialogHeader className="border-b px-6 py-4">
              <DialogTitle>Open repair ticket</DialogTitle>
              <DialogDescription>
                The ticket starts as{" "}
                <span className="font-medium text-foreground">Received</span>.
              </DialogDescription>
            </DialogHeader>

            {/* Scrolls on its own, so the header and footer stay in view. */}
            <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-6 py-5">
              <Section title="Customer and device">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field data-invalid={!!errors.customer}>
                    <FieldLabel>Customer</FieldLabel>
                    <EntityPicker
                      value={values.customer?.id ?? null}
                      onChange={form.changeCustomer}
                      loadOptions={form.loadCustomers}
                      reloadToken={form.customerReload}
                      selectedOption={values.customer}
                      placeholder="Search customers"
                      searchPlaceholder="Search by name or phone…"
                      promptText="Type a name or phone to search."
                      emptyText="No customers found."
                      disabled={isSaving}
                      addLabel="Add customer"
                      onAdd={() => setCustomerDialogOpen(true)}
                    />
                    {errors.customer && <FieldError>{errors.customer}</FieldError>}
                  </Field>

                  <Field data-invalid={!!errors.device}>
                    <FieldLabel>Device</FieldLabel>
                    <EntityPicker
                      key={values.customer?.id ?? "no-customer"}
                      value={values.device?.id ?? null}
                      onChange={form.changeDevice}
                      loadOptions={form.loadDevices}
                      reloadToken={form.deviceReload}
                      selectedOption={values.device}
                      placeholder={
                        values.customer ? "Choose a device" : "Select a customer first"
                      }
                      searchPlaceholder="Search by model or serial…"
                      emptyText="No devices for this customer."
                      disabled={isSaving || !values.customer}
                      addLabel="Add device"
                      onAdd={() => setDeviceDialogOpen(true)}
                    />
                    {errors.device && <FieldError>{errors.device}</FieldError>}
                  </Field>
                </div>
              </Section>

              <Section title="Problem">
                <Field data-invalid={!!errors.reportedIssue}>
                  <FieldLabel htmlFor="ot-issue">Reported issue</FieldLabel>
                  <Textarea
                    id="ot-issue"
                    rows={3}
                    value={values.reportedIssue}
                    onChange={(e) => form.setField("reportedIssue", e.target.value)}
                    placeholder="What the customer says is wrong"
                    disabled={isSaving}
                    aria-invalid={!!errors.reportedIssue || undefined}
                  />
                  {errors.reportedIssue && (
                    <FieldError>{errors.reportedIssue}</FieldError>
                  )}
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field data-invalid={!!errors.physicalStatus}>
                    <FieldLabel htmlFor="ot-physical">Physical condition</FieldLabel>
                    <Input
                      id="ot-physical"
                      value={values.physicalStatus}
                      onChange={(e) => form.setField("physicalStatus", e.target.value)}
                      placeholder="e.g. Cracked screen, scratches"
                      disabled={isSaving}
                      aria-invalid={!!errors.physicalStatus || undefined}
                    />
                    {errors.physicalStatus && (
                      <FieldError>{errors.physicalStatus}</FieldError>
                    )}
                  </Field>

                  <Field data-invalid={!!errors.defectDescription}>
                    <FieldLabel htmlFor="ot-defect">Defect</FieldLabel>
                    <Input
                      id="ot-defect"
                      value={values.defectDescription}
                      onChange={(e) =>
                        form.setField("defectDescription", e.target.value)
                      }
                      placeholder="e.g. Does not power on"
                      disabled={isSaving}
                      aria-invalid={!!errors.defectDescription || undefined}
                    />
                    {errors.defectDescription && (
                      <FieldError>{errors.defectDescription}</FieldError>
                    )}
                  </Field>
                </div>
              </Section>

              <Section
                title="Received with the device"
                description="Tap what the customer handed over."
              >
                <AccessoriesField
                  rows={values.accessories}
                  disabled={isSaving}
                  error={errors.accessories}
                  onAdd={form.addAccessory}
                  onChange={form.updateAccessory}
                  onRemove={form.removeAccessory}
                />
              </Section>

              <Section title="Delivery and fee">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field data-invalid={!!errors.expectedDelivery}>
                    <FieldLabel htmlFor="ot-expected">
                      Expected delivery <Optional />
                    </FieldLabel>
                    <Input
                      id="ot-expected"
                      type="datetime-local"
                      dir="ltr"
                      value={values.expectedDelivery}
                      onChange={(e) => form.setField("expectedDelivery", e.target.value)}
                      disabled={isSaving}
                      className="text-start"
                      aria-invalid={!!errors.expectedDelivery || undefined}
                    />
                    {errors.expectedDelivery && (
                      <FieldError>{errors.expectedDelivery}</FieldError>
                    )}
                  </Field>

                  <Field data-invalid={!!errors.inspectionFee}>
                    <FieldLabel htmlFor="ot-fee">
                      Inspection fee <Optional />
                    </FieldLabel>
                    <Input
                      id="ot-fee"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      dir="ltr"
                      value={values.inspectionFee}
                      onChange={(e) => form.setField("inspectionFee", e.target.value)}
                      placeholder="Shop default"
                      disabled={isSaving}
                      className="text-start"
                      aria-invalid={!!errors.inspectionFee || undefined}
                    />
                    {errors.inspectionFee ? (
                      <FieldError>{errors.inspectionFee}</FieldError>
                    ) : (
                      <FieldDescription>
                        Leave empty for the shop default. Enter 0 to waive it.
                      </FieldDescription>
                    )}
                  </Field>
                </div>
              </Section>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p
                role="alert"
                className="min-h-5 text-sm text-destructive sm:max-w-[60%]"
              >
                {form.submitError}
              </p>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={onClose}
                >
                  Cancel
                </Button>

                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="animate-spin" />}
                  {isSaving ? "Opening…" : "Open ticket"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Kept outside the form on purpose: a submit inside these dialogs would
          otherwise bubble through React's tree and submit the ticket form. */}
      {customerDialogOpen && (
        <CustomerDialog
          open={customerDialogOpen}
          onClose={() => setCustomerDialogOpen(false)}
          onSuccess={(created) => {
            form.customerCreated(created)
            setCustomerDialogOpen(false)
          }}
        />
      )}

      {deviceDialogOpen && values.customer && (
        <DeviceDialog
          open={deviceDialogOpen}
          onClose={() => setDeviceDialogOpen(false)}
          onSuccess={(created) => {
            form.deviceCreated(created)
            setDeviceDialogOpen(false)
          }}
          customerId={values.customer.id}
        />
      )}
    </>
  )
}
