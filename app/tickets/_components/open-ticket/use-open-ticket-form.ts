"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import type { FormEvent } from "react"

import type { PickerOption } from "@/components/dialogs/entity-picker"
import { SearchCustomers } from "@/services/Customers/customerServices"
import { GetDevicesByCustomer } from "@/services/Devices/deviceServices"
import { OpenTicket } from "@/services/RepairTickets/repairTicketServices"
import {
  getErrorMessage,
  localInputToUtc,
  parseAmountToCents,
} from "@/lib/tickets"

//#region types & helpers

export type AccessoryRow = {
  id: string
  name: string
  description: string
}

type FormValues = {
  customer: PickerOption | null
  device: PickerOption | null
  reportedIssue: string
  physicalStatus: string
  defectDescription: string
  expectedDelivery: string
  inspectionFee: string
  accessories: AccessoryRow[]
}

export type FormErrors = Partial<Record<keyof FormValues, string>>

const EMPTY_VALUES: FormValues = {
  customer: null,
  device: null,
  reportedIssue: "",
  physicalStatus: "",
  defectDescription: "",
  expectedDelivery: "",
  inspectionFee: "",
  accessories: [],
}

let accessorySeq = 0
const newAccessoryRow = (name = ""): AccessoryRow => ({
  id: `acc-${++accessorySeq}`,
  name,
  description: "",
})

type DeviceLike = {
  id: string
  model: string
  serialNumber?: string | null
  brandName: string
}

export const customerToOption = (customer: CustomerSummary): PickerOption => ({
  id: customer.id,
  label: customer.name,
  sublabel: customer.phoneNumber,
})

export const deviceToOption = (device: DeviceLike): PickerOption => ({
  id: device.id,
  label: device.model,
  sublabel: device.serialNumber
    ? `${device.brandName} • ${device.serialNumber}`
    : device.brandName,
})

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}

  if (!values.customer) errors.customer = "Select a customer."
  if (!values.device) errors.device = "Select a device."
  if (!values.reportedIssue.trim())
    errors.reportedIssue = "Describe the reported issue."
  if (!values.physicalStatus.trim())
    errors.physicalStatus = "Describe the physical condition."
  if (!values.defectDescription.trim())
    errors.defectDescription = "Describe the defect."

  if (values.expectedDelivery) {
    const time = new Date(values.expectedDelivery).getTime()
    if (Number.isNaN(time) || time < Date.now())
      errors.expectedDelivery = "Choose a date and time in the future."
  }

  if (values.inspectionFee.trim()) {
    const cents = parseAmountToCents(values.inspectionFee)
    if (cents === null || cents < 0)
      errors.inspectionFee = "Enter 0 or more."
  }

  if (values.accessories.some((row) => !row.name.trim() && row.description.trim()))
    errors.accessories = "Name each accessory, or remove its row."

  return errors
}

//#endregion

type Options = {
  open: boolean
  onSuccess: (ticket: RepairTicket) => void
}

export function useOpenTicketForm({ open, onSuccess }: Options) {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES)
  const [showErrors, setShowErrors] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Bumping a token makes the matching picker reload its list.
  const [customerReload, setCustomerReload] = useState(0)
  const [deviceReload, setDeviceReload] = useState(0)

  // Start every opening from a blank form. Done during render (instead of an
  // effect) so the old values never flash on screen.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setValues(EMPTY_VALUES)
      setShowErrors(false)
      setSubmitError(null)
      setDeviceReload((token) => token + 1)
    }
  }

  const customerId = values.customer?.id ?? null

  const allErrors = useMemo(() => validate(values), [values])
  const errors: FormErrors = showErrors ? allErrors : {}

  //#region pickers

  const loadCustomers = useCallback(
    async (term: string, signal: AbortSignal): Promise<PickerOption[]> => {
      if (!term.trim()) return []

      const data = await SearchCustomers(term)
      return signal.aborted ? [] : data.map(customerToOption)
    },
    []
  )

  // A customer's devices are fetched once, then filtered locally while typing.
  const devicesCache = useRef<{
    key: string
    items: Awaited<ReturnType<typeof GetDevicesByCustomer>>
  } | null>(null)

  const loadDevices = useCallback(
    async (term: string, signal: AbortSignal): Promise<PickerOption[]> => {
      if (!customerId) return []

      const key = `${customerId}:${deviceReload}`
      let items =
        devicesCache.current?.key === key ? devicesCache.current.items : null

      if (!items) {
        items = await GetDevicesByCustomer(customerId)
        devicesCache.current = { key, items }
      }

      if (signal.aborted) return []

      const query = term.trim().toLowerCase()

      return items
        .filter(
          (item) =>
            !query ||
            item.model.toLowerCase().includes(query) ||
            (item.serialNumber ?? "").toLowerCase().includes(query)
        )
        .map(deviceToOption)
    },
    [customerId, deviceReload]
  )

  //#endregion

  //#region field updates

  const setField = useCallback(
    <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
      setValues((current) => ({ ...current, [key]: value }))
      setSubmitError(null)
    },
    []
  )

  const changeCustomer = (id: string | null, option: PickerOption) => {
    setValues((current) => ({
      ...current,
      customer: id ? option : null,
      // A device belongs to one customer, so a different customer clears it.
      device: current.customer?.id === id ? current.device : null,
    }))
    setSubmitError(null)
  }

  const changeDevice = (id: string | null, option: PickerOption) =>
    setField("device", id ? option : null)

  // After an inline create, select the new entity so nobody has to search
  // for what they just added.
  const customerCreated = (created: Customer) => {
    setValues((current) => ({
      ...current,
      customer: customerToOption(created),
      device: null,
    }))
    setCustomerReload((token) => token + 1)
  }

  const deviceCreated = (created: Device) => {
    setField("device", deviceToOption(created))
    setDeviceReload((token) => token + 1)
  }

  const addAccessory = (name = "") =>
    setField("accessories", [...values.accessories, newAccessoryRow(name)])

  const updateAccessory = (
    id: string,
    patch: Partial<Pick<AccessoryRow, "name" | "description">>
  ) =>
    setField(
      "accessories",
      values.accessories.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      )
    )

  const removeAccessory = (id: string) =>
    setField(
      "accessories",
      values.accessories.filter((row) => row.id !== id)
    )

  //#endregion

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    const { customer, device } = values

    if (Object.keys(allErrors).length > 0 || !customer || !device) {
      setShowErrors(true)

      const formElement = event.currentTarget
      requestAnimationFrame(() =>
        formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      )
      return
    }

    const feeCents = values.inspectionFee.trim()
      ? parseAmountToCents(values.inspectionFee)
      : null

    setIsSaving(true)
    setSubmitError(null)

    try {
      const created = await OpenTicket({
        customerId: customer.id,
        deviceId: device.id,
        reportedIssue: values.reportedIssue.trim(),
        physicalStatus: values.physicalStatus.trim(),
        defectDescription: values.defectDescription.trim(),
        accessories: values.accessories
          .map((row) => ({
            name: row.name.trim(),
            description: row.description.trim(),
          }))
          .filter((row) => row.name),
        expectedDeliveryAtUtc: localInputToUtc(values.expectedDelivery),
        inspectionFeeInCents: feeCents,
      })

      onSuccess(created)
    } catch (err) {
      setSubmitError(
        getErrorMessage(err, "Couldn't open the ticket. Try again.")
      )
    } finally {
      setIsSaving(false)
    }
  }

  return {
    values,
    errors,
    submitError,
    isSaving,
    customerReload,
    deviceReload,
    loadCustomers,
    loadDevices,
    setField,
    changeCustomer,
    changeDevice,
    customerCreated,
    deviceCreated,
    addAccessory,
    updateAccessory,
    removeAccessory,
    submit,
  }
}
