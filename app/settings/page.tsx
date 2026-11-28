"use client"

//#region imports
import { useEffect, useMemo, useRef, useState } from "react"
import type { FormEvent } from "react"
import {
  BadgeCheck,
  Banknote,
  Check,
  ClipboardCheck,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Store,
  Wrench,
} from "lucide-react"

import AppShell from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  GetShopSettings,
  SaveShopSettings,
} from "@/services/Settings/shopSettingsServices"
//#endregion

//#region types & helpers

type ShopSettingsFormValues = {
  shopName: string
  phoneNumber: string
  address: string
  inspectionFeeEnabled: boolean
  inspectionFee: string
}

const emptyForm: ShopSettingsFormValues = {
  shopName: "",
  phoneNumber: "",
  address: "",
  inspectionFeeEnabled: false,
  inspectionFee: "",
}

// Amounts arrive as integer cents from the API, so the form edits them in
// whole currency units and converts back on save.
const centsToAmount = (cents: number | null) =>
  cents === null ? "" : (cents / 100).toFixed(2)

const amountToCents = (amount: string): number | null => {
  const trimmed = amount.trim()

  if (!trimmed) return null

  const parsed = Number(trimmed)

  if (!Number.isFinite(parsed)) return null

  return Math.round(parsed * 100)
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

function formatUpdatedAt(value: string | null) {
  if (!value) return null

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

//#endregion

//#region toggle

function SettingsToggle({
  id,
  checked,
  disabled,
  onChange,
}: {
  id: string
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent p-0.5 transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${
        checked ? "bg-emerald-500" : "bg-muted"
      }`}
    >
      <span
        className={`size-4 rounded-full bg-white shadow-xs transition-transform dark:bg-foreground ${
          checked ? "translate-x-4 rtl:-translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  )
}

//#endregion

//#region section shell

function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Store
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" strokeWidth={1.8} />
        </span>

        <div>
          <h2 className="font-heading text-sm font-medium">{title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="space-y-5 px-5 py-5">{children}</div>
    </section>
  )
}

//#endregion

//#region shop preview

function ShopPreviewCard({
  values,
}: {
  values: ShopSettingsFormValues
}) {
  const shopName = values.shopName.trim()
  const fee = amountToCents(values.inspectionFee)

  return (
    <aside className="lg:sticky lg:top-6">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="border-b border-border bg-muted/40 px-5 py-3.5">
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground">
            Customer receipt
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            How your shop appears on tickets and receipts.
          </p>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Store className="size-5" strokeWidth={1.8} />
            </span>

            <div className="min-w-0">
              <p className="truncate font-heading text-base font-medium">
                {shopName || "Your shop name"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Repair &amp; maintenance
              </p>
            </div>
          </div>

          <dl className="divide-y divide-border rounded-lg border border-border text-sm">
            <div className="flex items-center gap-3 px-3.5 py-2.5">
              <Phone className="size-4 shrink-0 text-muted-foreground" />
              <dt className="sr-only">Phone number</dt>
              <dd className="min-w-0 truncate">
                {values.phoneNumber.trim() ? (
                  <bdi dir="ltr">{values.phoneNumber.trim()}</bdi>
                ) : (
                  <span className="text-muted-foreground">No phone number</span>
                )}
              </dd>
            </div>

            <div className="flex items-start gap-3 px-3.5 py-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <dt className="sr-only">Address</dt>
              <dd className="min-w-0 whitespace-pre-line wrap-break-word">
                {values.address.trim() ? (
                  values.address.trim()
                ) : (
                  <span className="text-muted-foreground">No address</span>
                )}
              </dd>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2.5">
              <Banknote className="size-4 shrink-0 text-muted-foreground" />
              <dt className="min-w-0 flex-1 text-muted-foreground">
                Inspection fee
              </dt>
              <dd className="shrink-0 font-medium tabular-nums">
                {values.inspectionFeeEnabled ? (
                  fee !== null ? (
                    (fee / 100).toFixed(2)
                  ) : (
                    <span className="text-muted-foreground">Not set</span>
                  )
                ) : (
                  <span className="text-muted-foreground">Waived</span>
                )}
              </dd>
            </div>
          </dl>

          <div
            className={`flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-xs ${
              values.inspectionFeeEnabled
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "bg-muted text-muted-foreground"
            }`}
          >
            <ClipboardCheck className="mt-px size-4 shrink-0" />
            <span>
              {values.inspectionFeeEnabled
                ? "An inspection fee is charged when a device is checked."
                : "Devices are inspected free of charge."}
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}

//#endregion

function SettingsPage() {
  //#region state

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [values, setValues] = useState<ShopSettingsFormValues>(emptyForm)
  const [baseline, setBaseline] = useState<ShopSettingsFormValues>(emptyForm)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [hasSavedSettings, setHasSavedSettings] = useState(false)

  const latestRequestId = useRef(0)
  const [reloadToken, setReloadToken] = useState(0)

  const updatedLabel = formatUpdatedAt(savedAt)
  const isDirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(baseline),
    [values, baseline]
  )

  //#endregion

  //#region data loading

  useEffect(() => {
    const requestId = ++latestRequestId.current

    GetShopSettings()
      .then((settings) => {
        if (requestId !== latestRequestId.current) return

        if (settings) {
          const loaded: ShopSettingsFormValues = {
            shopName: settings.shopName,
            phoneNumber: settings.phoneNumber ?? "",
            address: settings.address ?? "",
            inspectionFeeEnabled: settings.inspectionFeeEnabled,
            inspectionFee: centsToAmount(
              settings.defaultInspectionFeeInCents
            ),
          }

          setValues(loaded)
          setBaseline(loaded)
          setSavedAt(settings.updatedAtUtc)
          setHasSavedSettings(true)
        } else {
          // GET answers 404 before the first save; start from a blank form.
          setValues(emptyForm)
          setBaseline(emptyForm)
          setSavedAt(null)
          setHasSavedSettings(false)
        }

        setLoadError(null)
      })
      .catch((error) => {
        if (requestId !== latestRequestId.current) return

        setLoadError(
          getErrorMessage(error, "Failed to load settings. Please try again.")
        )
      })
      .finally(() => {
        if (requestId === latestRequestId.current) {
          setIsLoading(false)
        }
      })
  }, [reloadToken])

  const retryLoad = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
  }

  //#endregion

  //#region form handling

  const updateValue = <Key extends keyof ShopSettingsFormValues>(
    key: Key,
    value: ShopSettingsFormValues[Key]
  ) => {
    setValues((current) => ({ ...current, [key]: value }))
    setSaveError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    const shopName = values.shopName.trim()

    if (!shopName) {
      setSaveError("Please enter a shop name.")
      return
    }

    const feeCents = values.inspectionFeeEnabled
      ? amountToCents(values.inspectionFee)
      : 0

    if (
      values.inspectionFeeEnabled &&
      (feeCents === null || feeCents < 0)
    ) {
      setSaveError("Enter a valid inspection fee of zero or more.")
      return
    }

    setIsSaving(true)
    setSaveError(null)

    try {
      await SaveShopSettings({
        shopName,
        phoneNumber: values.phoneNumber.trim() || null,
        address: values.address.trim() || null,
        inspectionFeeEnabled: values.inspectionFeeEnabled,
        defaultInspectionFeeInCents: feeCents,
      })

      const saved: ShopSettingsFormValues = { ...values, shopName }

      setValues(saved)
      setBaseline(saved)
      setSavedAt(new Date().toISOString())
      setHasSavedSettings(true)
    } catch (error) {
      setSaveError(
        getErrorMessage(error, "Failed to save settings. Please try again.")
      )
    } finally {
      setIsSaving(false)
    }
  }

  //#endregion

  //#region loading state

  if (isLoading) {
    return (
      <div className="h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
        <div className="mb-6">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="mt-2 h-4 w-72" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-6">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-52 rounded-xl" />
          </div>

          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your shop profile and inspection policy.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-5 py-14 text-center shadow-xs">
          <span className="text-sm text-destructive">{loadError}</span>

          <Button type="button" variant="outline" size="sm" onClick={retryLoad}>
            <RefreshCw />
            Try again
          </Button>
        </div>
      </div>
    )
  }

  //#endregion

  return (
    <div className="h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
      {/* ───────── Region: Page header ───────── */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your shop profile and inspection policy.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {updatedLabel ? (
            <>
              <BadgeCheck className="size-4 text-emerald-500" />
              <span className="tabular-nums">Saved {updatedLabel}</span>
            </>
          ) : (
            <span>Not saved yet</span>
          )}
        </div>
      </div>

      {!hasSavedSettings && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
          <Wrench className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            Your shop has no saved settings yet. Fill in the details below and
            save to set up how FixDesk represents your business.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
      >
        <div className="space-y-6">
          {/* ───────── Region: Shop details ───────── */}
          <SettingsSection
            icon={Store}
            title="Shop details"
            description="Shown on tickets, receipts, and customer-facing documents."
          >
            <Field>
              <FieldLabel htmlFor="shop-name">Shop name</FieldLabel>
              <Input
                id="shop-name"
                name="shopName"
                value={values.shopName}
                onChange={(event) =>
                  updateValue("shopName", event.target.value)
                }
                placeholder="e.g. Downtown FixDesk"
                autoComplete="organization"
                disabled={isSaving}
                aria-invalid={saveError ? true : undefined}
              />
              <FieldDescription>
                The name customers see on their receipt.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="shop-phone">
                Phone number
                <span className="text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Input
                id="shop-phone"
                name="phoneNumber"
                type="tel"
                dir="ltr"
                value={values.phoneNumber}
                onChange={(event) =>
                  updateValue("phoneNumber", event.target.value)
                }
                placeholder="+213 000 00 00 00"
                autoComplete="tel"
                disabled={isSaving}
              />
              <FieldDescription>
                A contact number for customers to reach you.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="shop-address">
                Address
                <span className="text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Textarea
                id="shop-address"
                name="address"
                rows={3}
                value={values.address}
                onChange={(event) =>
                  updateValue("address", event.target.value)
                }
                placeholder="Street, city, and any landmark"
                disabled={isSaving}
              />
            </Field>
          </SettingsSection>

          {/* ───────── Region: Inspection policy ───────── */}
          <SettingsSection
            icon={ClipboardCheck}
            title="Inspection policy"
            description="Control whether checking a device carries a fee."
          >
            <div className="flex items-start justify-between gap-4 rounded-lg border border-border px-4 py-3.5">
              <div className="min-w-0">
                <label
                  htmlFor="inspection-fee-enabled"
                  className="text-sm font-medium"
                >
                  Charge an inspection fee
                </label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  When on, a fee is added to tickets that include an
                  inspection.
                </p>
              </div>

              <SettingsToggle
                id="inspection-fee-enabled"
                checked={values.inspectionFeeEnabled}
                disabled={isSaving}
                onChange={(next) => updateValue("inspectionFeeEnabled", next)}
              />
            </div>

            <Field
              data-disabled={!values.inspectionFeeEnabled || undefined}
              className={
                values.inspectionFeeEnabled
                  ? undefined
                  : "pointer-events-none opacity-50"
              }
            >
              <FieldLabel htmlFor="inspection-fee">
                Default inspection fee
              </FieldLabel>
              <Input
                id="inspection-fee"
                name="defaultInspectionFeeInCents"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                dir="ltr"
                value={values.inspectionFee}
                onChange={(event) =>
                  updateValue("inspectionFee", event.target.value)
                }
                placeholder="0.00"
                disabled={isSaving || !values.inspectionFeeEnabled}
                aria-invalid={saveError ? true : undefined}
              />
              <FieldDescription>
                Applied to new tickets by default. Each ticket can override it.
              </FieldDescription>
            </Field>
          </SettingsSection>
        </div>

        <ShopPreviewCard values={values} />

        {/* ───────── Region: Save bar ───────── */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-xs lg:col-span-2">
          <div className="min-w-0">
            {saveError ? (
              <FieldError>{saveError}</FieldError>
            ) : isDirty ? (
              <p className="text-xs text-muted-foreground">
                You have unsaved changes.
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Check className="size-3.5 text-emerald-500" />
                All changes saved.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving || !isDirty}
              onClick={() => {
                setValues(baseline)
                setSaveError(null)
              }}
            >
              Discard
            </Button>

            <Button type="submit" disabled={isSaving || !isDirty}>
              {isSaving && <Loader2 className="animate-spin" />}
              Save changes
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default function Page() {
  return (
    <AppShell>
      <SettingsPage />
    </AppShell>
  )
}
