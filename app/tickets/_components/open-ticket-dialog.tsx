"use client"

import { useCallback, useMemo, useState } from "react"
import type { FormEvent } from "react"
import dynamic from "next/dynamic"
import { Loader2, Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { EntityPicker } from "@/components/dialogs/entity-picker"
import type { PickerOption } from "@/components/dialogs/entity-picker"
import { SearchCustomers } from "@/services/Customers/customerServices"
import { GetDevicesByCustomer } from "@/services/Devices/deviceServices"
import { OpenTicket } from "@/services/RepairTickets/repairTicketServices"
import {
  getErrorMessage,
  localInputToUtc,
  parseAmountToCents,
} from "@/lib/tickets"

// The create dialogs are only needed once the user opens them, so they are
// code-split out of the initial page bundle.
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

type AccessoryRow = {
  id: string
  name: string
  description: string
}

let accessorySeq = 0
const newAccessoryRow = (): AccessoryRow => ({
  id: `acc-${++accessorySeq}`,
  name: "",
  description: "",
})

function customerToOption(customer: CustomerSummary): PickerOption {
  return {
    id: customer.id,
    label: customer.name,
    sublabel: customer.phoneNumber,
  }
}

export function OpenTicketDialog({
  open,
  onClose,
  onSuccess,
}: OpenTicketDialogProps) {
  const [customer, setCustomer] = useState<PickerOption | null>(null)
  const [device, setDevice] = useState<PickerOption | null>(null)

  const [reportedIssue, setReportedIssue] = useState("")
  const [physicalStatus, setPhysicalStatus] = useState("")
  const [defectDescription, setDefectDescription] = useState("")
  const [expectedDelivery, setExpectedDelivery] = useState("")
  const [inspectionFee, setInspectionFee] = useState("")
  const [accessories, setAccessories] = useState<AccessoryRow[]>([])

  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Inline create dialogs.
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false)
  const [deviceDialogOpen, setDeviceDialogOpen] = useState(false)

  // Bumping these tokens refreshes the matching picker list in place.
  const [customerReload, setCustomerReload] = useState(0)
  const [deviceReload, setDeviceReload] = useState(0)

  //#region pickers

  const loadCustomers = useCallback(
    async (term: string, signal: AbortSignal): Promise<PickerOption[]> => {
      if (!term) return []

      const data = await SearchCustomers(term)

      if (signal.aborted) return []

      return data.map(customerToOption)
    },
    []
  )

  const loadDevices = useCallback(
    async (term: string, signal: AbortSignal): Promise<PickerOption[]> => {
      if (!customer) return []

      const data = await GetDevicesByCustomer(customer.id)

      if (signal.aborted) return []

      const lower = term.toLowerCase()

      return data
        .filter(
          (item) =>
            !lower ||
            item.model.toLowerCase().includes(lower) ||
            (item.serialNumber ?? "").toLowerCase().includes(lower)
        )
        .map((item) => ({
          id: item.id,
          label: item.model,
          sublabel: item.serialNumber
            ? `${item.brandName} • ${item.serialNumber}`
            : item.brandName,
        }))
    },
    [customer]
  )

  const handleCustomerChange = (id: string | null, option: PickerOption) => {
    setCustomer(id ? option : null)
    // A device belongs to one customer, so switching customer clears it.
    setDevice(null)
    setError(null)
  }

  const handleDeviceChange = (id: string | null, option: PickerOption) => {
    setDevice(id ? option : null)
    setError(null)
  }

  // After an inline create: refresh the picker list, then auto-select the new
  // entity so the user never has to search for what they just added.
  const handleCustomerCreated = (created: Customer) => {
    setCustomer(customerToOption(created))
    setDevice(null)
    setCustomerDialogOpen(false)
    setCustomerReload((token) => token + 1)
  }

  const handleDeviceCreated = (created: Device) => {
    setDevice({
      id: created.id,
      label: created.model,
      sublabel: created.serialNumber
        ? `${created.brandName} • ${created.serialNumber}`
        : created.brandName,
    })
    setDeviceDialogOpen(false)
    setDeviceReload((token) => token + 1)
  }

  //#endregion

  //#region accessories

  const addAccessoryRow = () =>
    setAccessories((current) => [...current, newAccessoryRow()])

  const updateAccessoryRow = (
    id: string,
    patch: Partial<Pick<AccessoryRow, "name" | "description">>
  ) =>
    setAccessories((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row))
    )

  const removeAccessoryRow = (id: string) =>
    setAccessories((current) => current.filter((row) => row.id !== id))

  //#endregion

  const validationMessage = useMemo(() => {
    if (!customer) return "Select a customer."
    if (!device) return "Select the device."
    if (!reportedIssue.trim()) return "Describe the reported issue."
    if (!physicalStatus.trim()) return "Describe the device's physical status."
    if (!defectDescription.trim()) return "Describe the defect."
    return null
  }, [customer, device, reportedIssue, physicalStatus, defectDescription])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    if (validationMessage || !customer || !device) {
      setError(validationMessage ?? "Please complete the required fields.")
      return
    }

    const feeCents = inspectionFee.trim()
      ? parseAmountToCents(inspectionFee)
      : null

    if (inspectionFee.trim() && (feeCents === null || feeCents < 0)) {
      setError("Enter a valid inspection fee of zero or more.")
      return
    }

    const cleanedAccessories = accessories
      .map((row) => ({
        name: row.name.trim(),
        description: row.description.trim(),
      }))
      .filter((row) => row.name)

    setIsSaving(true)
    setError(null)

    try {
      const created = await OpenTicket({
        customerId: customer.id,
        deviceId: device.id,
        reportedIssue: reportedIssue.trim(),
        physicalStatus: physicalStatus.trim(),
        defectDescription: defectDescription.trim(),
        accessories: cleanedAccessories,
        expectedDeliveryAtUtc: localInputToUtc(expectedDelivery),
        inspectionFeeInCents: feeCents,
      })

      onSuccess(created)
    } catch (err) {
      setError(
        getErrorMessage(err, "Failed to open the ticket. Please try again.")
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && isSaving) return
          if (!next) onClose()
        }}
      >
        <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <DialogHeader>
              <DialogTitle>Open a repair ticket</DialogTitle>
              <DialogDescription>
                Register a device for repair. The ticket starts as{" "}
                <span className="font-medium text-foreground">Received</span>.
              </DialogDescription>
            </DialogHeader>

            {/* Parties */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Customer</FieldLabel>
                <EntityPicker
                  value={customer?.id ?? null}
                  onChange={handleCustomerChange}
                  loadOptions={loadCustomers}
                  reloadToken={customerReload}
                  selectedOption={customer}
                  placeholder="Search customers"
                  searchPlaceholder="Search by name or phone…"
                  promptText="Type a name or phone to search."
                  emptyText="No customers found."
                  disabled={isSaving}
                  addLabel="Add customer"
                  onAdd={() => setCustomerDialogOpen(true)}
                />
                <FieldDescription>
                  Search, or add a new customer with “+”.
                </FieldDescription>
              </Field>

              <Field>
                <FieldLabel>Device</FieldLabel>
                <EntityPicker
                  key={customer?.id ?? "no-customer"}
                  value={device?.id ?? null}
                  onChange={handleDeviceChange}
                  loadOptions={loadDevices}
                  reloadToken={deviceReload}
                  selectedOption={device}
                  placeholder={
                    customer ? "Choose a device" : "Select a customer first"
                  }
                  searchPlaceholder="Search devices…"
                  emptyText={
                    customer
                      ? "No devices for this customer."
                      : "Select a customer first."
                  }
                  disabled={isSaving || !customer}
                  addLabel="Add device"
                  onAdd={() => setDeviceDialogOpen(true)}
                />
                <FieldDescription>
                  {customer
                    ? "Pick a device, or add a new one with “+”."
                    : "Devices are listed per customer."}
                </FieldDescription>
              </Field>
            </div>

            <Separator />

            {/* Condition */}
            <div className="grid gap-4">
              <Field>
                <FieldLabel htmlFor="ot-issue">Reported issue</FieldLabel>
                <Textarea
                  id="ot-issue"
                  rows={2}
                  value={reportedIssue}
                  onChange={(event) => {
                    setReportedIssue(event.target.value)
                    setError(null)
                  }}
                  placeholder="What the customer says is wrong"
                  disabled={isSaving}
                  aria-invalid={error ? true : undefined}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="ot-physical">Physical status</FieldLabel>
                  <Input
                    id="ot-physical"
                    value={physicalStatus}
                    onChange={(event) => {
                      setPhysicalStatus(event.target.value)
                      setError(null)
                    }}
                    placeholder="e.g. Cracked screen, scratches"
                    disabled={isSaving}
                    aria-invalid={error ? true : undefined}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="ot-defect">Defect description</FieldLabel>
                  <Input
                    id="ot-defect"
                    value={defectDescription}
                    onChange={(event) => {
                      setDefectDescription(event.target.value)
                      setError(null)
                    }}
                    placeholder="e.g. Does not power on"
                    disabled={isSaving}
                    aria-invalid={error ? true : undefined}
                  />
                </Field>
              </div>
            </div>

            <Separator />

            {/* Accessories */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Accessories</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Items received with the device (charger, case, SIM…).
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSaving}
                  onClick={addAccessoryRow}
                >
                  <Plus />
                  Add
                </Button>
              </div>

              {accessories.length > 0 && (
                <div className="space-y-2">
                  {accessories.map((row) => (
                    <div key={row.id} className="flex items-start gap-2">
                      <Input
                        value={row.name}
                        onChange={(event) =>
                          updateAccessoryRow(row.id, {
                            name: event.target.value,
                          })
                        }
                        placeholder="Accessory name"
                        disabled={isSaving}
                        className="max-w-48"
                      />
                      <Input
                        value={row.description}
                        onChange={(event) =>
                          updateAccessoryRow(row.id, {
                            description: event.target.value,
                          })
                        }
                        placeholder="Note (optional)"
                        disabled={isSaving}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isSaving}
                        aria-label="Remove accessory"
                        onClick={() => removeAccessoryRow(row.id)}
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <X />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            {/* Scheduling + fee */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="ot-expected">Expected delivery</FieldLabel>
                <Input
                  id="ot-expected"
                  type="datetime-local"
                  dir="ltr"
                  value={expectedDelivery}
                  onChange={(event) => setExpectedDelivery(event.target.value)}
                  disabled={isSaving}
                  className="text-start"
                />
                <FieldDescription>Optional promised date.</FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="ot-fee">Inspection fee</FieldLabel>
                <Input
                  id="ot-fee"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  dir="ltr"
                  value={inspectionFee}
                  onChange={(event) => setInspectionFee(event.target.value)}
                  placeholder="Use shop default"
                  disabled={isSaving}
                  className="text-start"
                />
                <FieldDescription>
                  Leave blank to use the shop default, or set 0 to waive it.
                </FieldDescription>
              </Field>
            </div>

            <FieldError>{error}</FieldError>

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
                Open ticket
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Lazy shared dialogs (rendered only when opened) */}
      {customerDialogOpen && (
        <CustomerDialog
          open={customerDialogOpen}
          onClose={() => setCustomerDialogOpen(false)}
          onSuccess={handleCustomerCreated}
        />
      )}

      {deviceDialogOpen && customer && (
        <DeviceDialog
          open={deviceDialogOpen}
          onClose={() => setDeviceDialogOpen(false)}
          onSuccess={handleDeviceCreated}
          customerId={customer.id}
        />
      )}
    </>
  )
}
