"use client"

import { useEffect, useState } from "react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { GetActiveBrands } from "@/services/Brands/brandServices"
import { GetActiveCategories } from "@/services/Categories/categoryServices"
import { CreateDevice } from "@/services/Devices/deviceServices"
import { getErrorMessage } from "@/lib/tickets"

export type DeviceDialogProps = {
  open: boolean
  onClose: () => void
  // Fired after a successful create, with the full new device.
  onSuccess: (device: Device) => void
  // A device always belongs to a customer.
  customerId: string
  initialModel?: string
}

// Reusable device creator. Owns its own API calls (create + active lookups)
// and returns the new entity to the caller.
export function DeviceDialog({
  open,
  onClose,
  onSuccess,
  customerId,
  initialModel = "",
}: DeviceDialogProps) {
  const [model, setModel] = useState(initialModel)
  const [serialNumber, setSerialNumber] = useState("")
  const [brandId, setBrandId] = useState<string | null>(null)
  const [categoryId, setCategoryId] = useState<string | null>(null)

  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoadingLookups, setIsLoadingLookups] = useState(true)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [lookupReloadToken, setLookupReloadToken] = useState(0)

  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!open) return

    let isCancelled = false

    Promise.all([GetActiveBrands(), GetActiveCategories()])
      .then(([brandsData, categoriesData]) => {
        if (isCancelled) return

        setBrands(brandsData)
        setCategories(categoriesData)
      })
      .catch((err) => {
        if (isCancelled) return

        setLookupError(
          getErrorMessage(err, "Failed to load brands and categories.")
        )
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingLookups(false)
      })

    return () => {
      isCancelled = true
    }
  }, [open, lookupReloadToken])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    const trimmedModel = model.trim()

    if (!trimmedModel) {
      setError("Please enter the device model.")
      return
    }

    if (!brandId) {
      setError("Please choose a brand.")
      return
    }

    if (!categoryId) {
      setError("Please choose a category.")
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const created = await CreateDevice({
        model: trimmedModel,
        brandId,
        categoryId,
        customerId,
        serialNumber: serialNumber.trim() || null,
      })

      onSuccess(created)
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create device. Please try again."))
    } finally {
      setIsSaving(false)
    }
  }

  const disabled = isSaving

  const brandOptions = brands.map((brand) => ({
    value: brand.id,
    label: brand.name,
  }))

  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: category.name,
  }))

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
            <DialogTitle>Add device</DialogTitle>
            <DialogDescription>
              Register a new device for this customer.
            </DialogDescription>
          </DialogHeader>

          {lookupError ? (
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-destructive/5 px-4 py-3">
              <p className="text-sm text-destructive">{lookupError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => {
                  setIsLoadingLookups(true)
                  setLookupReloadToken((token) => token + 1)
                }}
              >
                Try again
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="dd-model">Model</FieldLabel>
                <Input
                  id="dd-model"
                  value={model}
                  onChange={(event) => {
                    setModel(event.target.value)
                    setError(null)
                  }}
                  placeholder="e.g. Galaxy S23"
                  autoComplete="off"
                  autoFocus
                  disabled={disabled}
                  aria-invalid={error ? true : undefined}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="dd-brand">Brand</FieldLabel>
                {isLoadingLookups ? (
                  <Skeleton className="h-8 w-full rounded-lg" />
                ) : (
                  <Select
                    items={brandOptions}
                    value={brandId}
                    onValueChange={(value) => {
                      setBrandId(value)
                      setError(null)
                    }}
                    disabled={disabled}
                  >
                    <SelectTrigger id="dd-brand">
                      <SelectValue placeholder="Choose a brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {brands.map((brand) => (
                        <SelectItem key={brand.id} value={brand.id}>
                          {brand.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="dd-category">Category</FieldLabel>
                {isLoadingLookups ? (
                  <Skeleton className="h-8 w-full rounded-lg" />
                ) : (
                  <Select
                    items={categoryOptions}
                    value={categoryId}
                    onValueChange={(value) => {
                      setCategoryId(value)
                      setError(null)
                    }}
                    disabled={disabled}
                  >
                    <SelectTrigger id="dd-category">
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="dd-serial">Serial number</FieldLabel>
                <Input
                  id="dd-serial"
                  dir="ltr"
                  value={serialNumber}
                  onChange={(event) => setSerialNumber(event.target.value)}
                  placeholder="Optional"
                  disabled={disabled}
                  className="text-start"
                />
              </Field>
            </div>
          )}

          <FieldError>{error}</FieldError>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={disabled || isLoadingLookups}>
              {isSaving && <Loader2 className="animate-spin" />}
              Create device
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
