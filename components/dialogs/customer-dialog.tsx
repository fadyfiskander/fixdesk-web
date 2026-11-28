"use client"

import { useState } from "react"
import type { FormEvent } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { CreateCustomer } from "@/services/Customers/customerServices"
import { getErrorMessage } from "@/lib/tickets"

export type CustomerDialogProps = {
  open: boolean
  onClose: () => void
  // Fired after a successful create, with the full new customer.
  onSuccess: (customer: Customer) => void
  initialName?: string
  initialPhoneNumber?: string
}

type FormValues = {
  name: string
  phoneNumber: string
  secondaryPhoneNumber: string
  email: string
  address: string
  notes: string
}

const emptyForm: FormValues = {
  name: "",
  phoneNumber: "",
  secondaryPhoneNumber: "",
  email: "",
  address: "",
  notes: "",
}

// Reusable customer creator. Owns its own API call and returns the new entity.
// The caller mounts it only while open, so state starts fresh every time.
export function CustomerDialog({
  open,
  onClose,
  onSuccess,
  initialName = "",
  initialPhoneNumber = "",
}: CustomerDialogProps) {
  const [values, setValues] = useState<FormValues>({
    ...emptyForm,
    name: initialName,
    phoneNumber: initialPhoneNumber,
  })
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const update = <Key extends keyof FormValues>(
    key: Key,
    value: FormValues[Key]
  ) => {
    setValues((current) => ({ ...current, [key]: value }))
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    const name = values.name.trim()
    const phoneNumber = values.phoneNumber.trim()

    if (!name) {
      setError("Please enter the customer's name.")
      return
    }

    if (!phoneNumber) {
      setError("Please enter a phone number.")
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const created = await CreateCustomer({
        name,
        phoneNumber,
        secondaryPhoneNumber: values.secondaryPhoneNumber.trim() || null,
        email: values.email.trim() || null,
        address: values.address.trim() || null,
        notes: values.notes.trim() || null,
      })

      onSuccess(created)
    } catch (err) {
      setError(
        getErrorMessage(err, "Failed to create customer. Please try again.")
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && isSaving) return
        if (!next) onClose()
      }}
    >
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>Add customer</DialogTitle>
            <DialogDescription>
              Add a new customer without leaving this screen.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="cd-name">Name</FieldLabel>
              <Input
                id="cd-name"
                value={values.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Customer name"
                autoComplete="name"
                autoFocus
                disabled={isSaving}
                aria-invalid={error ? true : undefined}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="cd-phone">Phone number</FieldLabel>
              <Input
                id="cd-phone"
                type="tel"
                dir="ltr"
                value={values.phoneNumber}
                onChange={(event) => update("phoneNumber", event.target.value)}
                placeholder="Phone number"
                autoComplete="tel"
                disabled={isSaving}
                aria-invalid={error ? true : undefined}
                className="text-start"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="cd-secondary">Secondary phone</FieldLabel>
              <Input
                id="cd-secondary"
                type="tel"
                dir="ltr"
                value={values.secondaryPhoneNumber}
                onChange={(event) =>
                  update("secondaryPhoneNumber", event.target.value)
                }
                placeholder="Optional"
                disabled={isSaving}
                className="text-start"
              />
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="cd-email">Email</FieldLabel>
              <Input
                id="cd-email"
                type="email"
                dir="ltr"
                value={values.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="Optional"
                autoComplete="email"
                disabled={isSaving}
                className="text-start"
              />
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="cd-address">Address</FieldLabel>
              <Input
                id="cd-address"
                value={values.address}
                onChange={(event) => update("address", event.target.value)}
                placeholder="Optional"
                disabled={isSaving}
              />
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="cd-notes">Notes</FieldLabel>
              <Textarea
                id="cd-notes"
                rows={2}
                value={values.notes}
                onChange={(event) => update("notes", event.target.value)}
                placeholder="Optional"
                disabled={isSaving}
              />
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
              Create customer
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
