"use client"

import { useEffect, useMemo, useState } from "react"
import type { FormEvent } from "react"
import {
  Hash,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Tag,
  Tags,
  Trash2,
  UserRound,
} from "lucide-react"

import AppShell from "@/components/app-shell"
import {
  ConfirmDialog,
  DataList,
  DataRow,
  DetailFooter,
  DetailIdentity,
  DetailInfoList,
  DetailInfoRow,
  DetailMessage,
  DetailPanel,
  DetailPlaceholder,
  FormDialog,
  InitialsAvatar,
  InlineAlert,
  ListToolbar,
  MasterDetail,
  PageContainer,
  PageHeader,
  StatusBadge,
} from "@/components/data-view"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useAsyncData } from "@/lib/hooks/use-async-data"
import { useRecordDetails } from "@/lib/hooks/use-record-details"
import { getErrorMessage } from "@/lib/tickets"
import { GetActiveBrands } from "@/services/Brands/brandServices"
import { GetActiveCategories } from "@/services/Categories/categoryServices"
import { GetCustomers } from "@/services/Customers/customerServices"
import {
  CreateDevice,
  DeleteDevice,
  GetDeviceById,
  GetDevices,
  GetDevicesByCustomer,
  RestoreDevice,
  UpdateDevice,
} from "@/services/Devices/deviceServices"

type DeviceFormValues = {
  model: string
  serialNumber: string
  brandId: string
  categoryId: string
  customerId: string
}

type DeviceListItem = {
  id: string
  model: string
  serialNumber: string | null
  brandName: string
  categoryName: string
  customerId: string
  customerName: string
  isDeleted: boolean
}

const emptyForm: DeviceFormValues = {
  model: "",
  serialNumber: "",
  brandId: "",
  categoryId: "",
  customerId: "",
}

function toListItem(device: Device | DeviceSummary): DeviceListItem {
  return {
    id: device.id,
    model: device.model,
    serialNumber: device.serialNumber,
    brandName: device.brandName,
    categoryName: device.categoryName,
    customerId: device.customerId,
    customerName: device.customerName,
    isDeleted: device.isDeleted ?? false,
  }
}

function toFormValues(device: Device): DeviceFormValues {
  return {
    model: device.model,
    serialNumber: device.serialNumber ?? "",
    brandId: device.brandId,
    categoryId: device.categoryId,
    customerId: device.customerId,
  }
}

function DevicePanel({
  device,
  isLoading,
  error,
  restoring,
  onEdit,
  onDelete,
  onRestore,
}: {
  device: Device | null
  isLoading: boolean
  error: string | null
  restoring: boolean
  onEdit: (device: Device) => void
  onDelete: (device: Device) => void
  onRestore: (device: Device) => void
}) {
  if (!device) {
    if (isLoading) {
      return (
        <div className="space-y-3 p-6">
          <Skeleton className="h-14 w-14 rounded-full" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )
    }

    return (
      <DetailMessage destructive>{error ?? "Device not found."}</DetailMessage>
    )
  }

  return (
    <DetailPanel>
      <DetailIdentity
        leading={
          <InitialsAvatar
            name={device.model}
            icon={Smartphone}
            size="lg"
            muted={device.isDeleted}
          />
        }
        title={device.model}
        description={device.customerName}
        badge={
          <StatusBadge tone={device.isDeleted ? "danger" : "success"}>
            {device.isDeleted ? "Deleted" : "Active"}
          </StatusBadge>
        }
      />

      <DetailInfoList>
        <DetailInfoRow icon={<Hash />} label="Serial number">
          {device.serialNumber ? (
            <bdi dir="ltr" className="text-start">
              {device.serialNumber}
            </bdi>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </DetailInfoRow>

        <DetailInfoRow icon={<Tag />} label="Brand">
          {device.brandName}
        </DetailInfoRow>

        <DetailInfoRow icon={<Tags />} label="Category">
          {device.categoryName}
        </DetailInfoRow>

        <DetailInfoRow icon={<UserRound />} label="Customer">
          {device.customerName}
        </DetailInfoRow>

        <DetailInfoRow icon={<Hash />} label="ID">
          <bdi className="text-xs break-all text-muted-foreground">
            {device.id}
          </bdi>
        </DetailInfoRow>
      </DetailInfoList>

      {error && (
        <p role="alert" className="px-5 pt-3 text-xs text-destructive">
          {error}
        </p>
      )}

      <DetailFooter meta={<bdi>{device.id}</bdi>}>
        {device.isDeleted ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={restoring}
            onClick={() => onRestore(device)}
          >
            {restoring ? <Loader2 className="animate-spin" /> : <RotateCcw />}
            Restore
          </Button>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isLoading}
              onClick={() => onEdit(device)}
            >
              <Pencil />
              Edit
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(device)}
            >
              <Trash2 />
              Delete
            </Button>
          </>
        )}
      </DetailFooter>
    </DetailPanel>
  )
}

function DevicesPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [lookupsError, setLookupsError] = useState<string | null>(null)
  const [lookupReloadToken, setLookupReloadToken] = useState(0)

  const [customerFilter, setCustomerFilter] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)

  const [formIsOpen, setFormIsOpen] = useState(false)
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null)
  const [formValues, setFormValues] = useState<DeviceFormValues>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [loadingDeviceId, setLoadingDeviceId] = useState<string | null>(null)

  const [deviceToDelete, setDeviceToDelete] = useState<DeviceListItem | null>(
    null
  )
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [restoringId, setRestoringId] = useState<string | null>(null)

  useEffect(() => {
    let isCancelled = false

    Promise.all([GetCustomers(), GetActiveCategories(), GetActiveBrands()])
      .then(([customerData, categoryData, brandData]) => {
        if (isCancelled) return

        setCustomers(customerData)
        setCategories(categoryData)
        setBrands(brandData)
        setLookupsError(null)
      })
      .catch((error) => {
        if (isCancelled) return

        setLookupsError(
          getErrorMessage(error, "Failed to load form options. Please retry.")
        )
      })

    return () => {
      isCancelled = true
    }
  }, [lookupReloadToken])

  const devicesQuery = useAsyncData(
    async () => {
      const data = customerFilter
        ? await GetDevicesByCustomer(customerFilter)
        : await GetDevices()

      return data.map(toListItem)
    },
    [customerFilter],
    {
      initialData: [] as DeviceListItem[],
      errorMessage: "Failed to load devices. Please try again.",
      resetOnError: true,
    }
  )

  const details = useRecordDetails<Device>(GetDeviceById, {
    notFoundMessage: "Device not found.",
    errorMessage: "Failed to load device details.",
  })

  const selectedDevice =
    details.record?.id === details.selectedId ? details.record : null

  const visibleDevices = useMemo(() => {
    const term = searchInput.trim().toLowerCase()
    if (!term) return devicesQuery.data

    return devicesQuery.data.filter((device) =>
      [
        device.model,
        device.serialNumber,
        device.brandName,
        device.categoryName,
        device.customerName,
      ].some((value) => value?.toLowerCase().includes(term))
    )
  }, [devicesQuery.data, searchInput])

  const retryLookups = () => {
    setLookupsError(null)
    setLookupReloadToken((token) => token + 1)
  }

  const openCreateDialog = () => {
    setEditingDeviceId(null)
    setFormValues({ ...emptyForm, customerId: customerFilter })
    setFormError(null)
    setActionError(null)
    setFormIsOpen(true)
  }

  const openEditDialog = async (device: DeviceListItem) => {
    if (loadingDeviceId) return

    setActionError(null)
    setLoadingDeviceId(device.id)

    try {
      const fullDevice = await GetDeviceById(device.id)

      if (!fullDevice) {
        setActionError("Device not found.")
        return
      }

      setEditingDeviceId(fullDevice.id)
      setFormValues(toFormValues(fullDevice))
      setFormError(null)
      setFormIsOpen(true)
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Failed to load device. Please try again.")
      )
    } finally {
      setLoadingDeviceId(null)
    }
  }

  const updateFormValue = (field: keyof DeviceFormValues, value: string) => {
    setFormValues((current) => ({ ...current, [field]: value }))
  }

  const handleSaveDevice = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    const input: DeviceInput = {
      model: formValues.model.trim(),
      brandId: formValues.brandId,
      categoryId: formValues.categoryId,
      customerId: formValues.customerId,
      serialNumber: formValues.serialNumber.trim() || null,
    }

    if (!input.model) {
      setFormError("Please enter the device model.")
      return
    }

    if (!input.brandId || !input.categoryId || !input.customerId) {
      setFormError("Please select a brand, category, and customer.")
      return
    }

    setIsSaving(true)
    setFormError(null)

    try {
      if (editingDeviceId) {
        await UpdateDevice(editingDeviceId, input)

        if (details.selectedId === editingDeviceId) {
          try {
            const fresh = await GetDeviceById(editingDeviceId)
            if (fresh) details.setRecord(fresh)
          } catch {
            // The list reload below still refreshes the summary row.
          }
        }
      } else {
        await CreateDevice(input)
      }

      setFormIsOpen(false)
      devicesQuery.reload()
    } catch (error) {
      setFormError(
        getErrorMessage(error, "Failed to save device. Please try again.")
      )
    } finally {
      setIsSaving(false)
    }
  }

  const setDeletedState = (id: string, isDeleted: boolean) => {
    devicesQuery.setData((current) =>
      current.map((device) =>
        device.id === id ? { ...device, isDeleted } : device
      )
    )

    details.setRecord((current) =>
      current && current.id === id ? { ...current, isDeleted } : current
    )
  }

  const handleDeleteDevice = async () => {
    if (!deviceToDelete || isDeleting) return

    const { id } = deviceToDelete

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await DeleteDevice(id)
      setDeletedState(id, true)
      setDeviceToDelete(null)
    } catch (error) {
      setDeleteError(
        getErrorMessage(error, "Failed to delete device. Please try again.")
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const handleRestoreDevice = async (device: { id: string }) => {
    if (restoringId) return

    setRestoringId(device.id)
    setActionError(null)

    try {
      await RestoreDevice(device.id)
      setDeletedState(device.id, false)
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Failed to restore device. Please try again.")
      )
    } finally {
      setRestoringId(null)
    }
  }

  const askToDelete = (device: DeviceListItem) => {
    setDeleteError(null)
    setDeviceToDelete(device)
  }

  const customerOptions = customers.map((customer) => ({
    value: customer.id,
    label: `${customer.name} — ${customer.phoneNumber}`,
  }))

  const brandOptions = [
    ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
    ...(formValues.brandId &&
    !brands.some((brand) => brand.id === formValues.brandId)
      ? [
          {
            value: formValues.brandId,
            label: `${
              devicesQuery.data.find((device) => device.id === editingDeviceId)
                ?.brandName ?? "Current brand"
            } (inactive)`,
          },
        ]
      : []),
  ]

  const categoryOptions = [
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
    })),
    ...(formValues.categoryId &&
    !categories.some((category) => category.id === formValues.categoryId)
      ? [
          {
            value: formValues.categoryId,
            label: `${
              devicesQuery.data.find((device) => device.id === editingDeviceId)
                ?.categoryName ?? "Current category"
            } (inactive)`,
          },
        ]
      : []),
  ]

  const detailPanel = (
    <DevicePanel
      device={selectedDevice}
      isLoading={details.isLoading}
      error={details.error}
      restoring={restoringId === details.selectedId}
      onEdit={(device) =>
        openEditDialog({
          id: device.id,
          model: device.model,
          serialNumber: device.serialNumber,
          brandName: device.brandName,
          categoryName: device.categoryName,
          customerId: device.customerId,
          customerName: device.customerName,
          isDeleted: device.isDeleted,
        })
      }
      onDelete={askToDelete}
      onRestore={handleRestoreDevice}
    />
  )

  return (
    <PageContainer>
      <PageHeader
        title="Devices"
        description="Manage customer devices and their details."
        actions={
          <Button
            type="button"
            className="h-9 px-3.5"
            onClick={openCreateDialog}
            disabled={Boolean(lookupsError)}
          >
            <Plus className="size-4" />
            Add device
          </Button>
        }
      />

      <MasterDetail
        hasSelection={details.selectedId !== null}
        onCloseDetail={details.close}
        title="Device details"
        description="Full information for this device."
        detail={detailPanel}
        placeholder={
          <DetailPlaceholder icon={Smartphone}>
            Select a device to see its details.
          </DetailPlaceholder>
        }
      >
        <DataList
          ariaLabel="Devices"
          items={visibleDevices}
          getKey={(device) => device.id}
          selectedKey={details.selectedId}
          isLoading={devicesQuery.isLoading}
          showSkeleton={devicesQuery.showSkeleton}
          isRefreshing={devicesQuery.isRefreshing}
          error={devicesQuery.error}
          onRetry={devicesQuery.retry}
          skeletonRows={3}
          banner={
            <>
              {lookupsError && (
                <InlineAlert
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={retryLookups}
                    >
                      <RefreshCw />
                      Retry
                    </Button>
                  }
                >
                  {lookupsError}
                </InlineAlert>
              )}

              {actionError && <InlineAlert>{actionError}</InlineAlert>}
            </>
          }
          toolbar={
            <ListToolbar
              search={{
                value: searchInput,
                onChange: setSearchInput,
                onClear: searchInput ? () => setSearchInput("") : undefined,
                placeholder: "Search devices, serial, customer…",
                ariaLabel: "Search devices",
              }}
              summary={
                devicesQuery.isLoading
                  ? "Loading…"
                  : `${visibleDevices.length} ${
                      visibleDevices.length === 1 ? "device" : "devices"
                    }`
              }
            >
              <Select
                items={[
                  { value: null, label: "All customers" },
                  ...customerOptions,
                ]}
                value={customerFilter || null}
                onValueChange={(value) => setCustomerFilter(value ?? "")}
              >
                <SelectTrigger
                  aria-label="Filter devices by customer"
                  className="h-9 w-full sm:w-64"
                >
                  <SelectValue placeholder="All customers" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value={null}>All customers</SelectItem>

                  {customers.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.name} — {customer.phoneNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ListToolbar>
          }
          empty={{
            icon: Smartphone,
            title: searchInput.trim()
              ? "No devices match your search."
              : customerFilter
                ? "No devices found for this customer."
                : "No devices yet.",
            action:
              !searchInput.trim() && !lookupsError ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={openCreateDialog}
                  disabled={Boolean(lookupsError)}
                >
                  <Plus />
                  Add device
                </Button>
              ) : undefined,
          }}
          renderRow={(device, { selected }) => (
            <DataRow
              selected={selected}
              onSelect={() => details.open(device.id)}
              leading={
                <InitialsAvatar
                  name={device.model}
                  icon={Smartphone}
                  muted={device.isDeleted}
                />
              }
              title={device.model}
              muted={device.isDeleted}
              description={
                <>
                  <bdi dir="ltr">{device.serialNumber ?? "—"}</bdi>
                  <span className="hidden truncate sm:inline">
                    {device.brandName} · {device.categoryName}
                  </span>
                  <span className="hidden truncate md:inline">
                    {device.customerName}
                  </span>
                </>
              }
              trailing={
                <StatusBadge tone={device.isDeleted ? "danger" : "success"}>
                  {device.isDeleted ? "Deleted" : "Active"}
                </StatusBadge>
              }
              actionsReveal={!device.isDeleted}
              actions={
                device.isDeleted ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={restoringId === device.id}
                    onClick={() => handleRestoreDevice(device)}
                  >
                    {restoringId === device.id ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <RotateCcw />
                    )}
                    Restore
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="text-muted-foreground"
                      disabled={loadingDeviceId === device.id}
                      aria-label={`Edit ${device.model}`}
                      title="Edit"
                      onClick={() => openEditDialog(device)}
                    >
                      {loadingDeviceId === device.id ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Pencil />
                      )}
                    </Button>

                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Delete ${device.model}`}
                      title="Delete"
                      onClick={() => askToDelete(device)}
                    >
                      <Trash2 />
                    </Button>
                  </>
                )
              }
            />
          )}
        />
      </MasterDetail>

      <FormDialog
        open={formIsOpen}
        onOpenChange={(open) => {
          setFormIsOpen(open)
          if (!open) setFormError(null)
        }}
        title={editingDeviceId ? "Edit device" : "Add device"}
        description={
          editingDeviceId
            ? "Update this device's details."
            : "Add a device to a customer's record."
        }
        error={formError}
        isSaving={isSaving}
        submitLabel={editingDeviceId ? "Save changes" : "Create device"}
        onSubmit={handleSaveDevice}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="device-model">Model</FieldLabel>

            <Input
              id="device-model"
              value={formValues.model}
              onChange={(event) => updateFormValue("model", event.target.value)}
              placeholder="Device model"
              disabled={isSaving}
              aria-invalid={formError ? true : undefined}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="device-serial">Serial number</FieldLabel>

            <Input
              id="device-serial"
              value={formValues.serialNumber}
              onChange={(event) =>
                updateFormValue("serialNumber", event.target.value)
              }
              placeholder="Optional"
              disabled={isSaving}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="device-brand">Brand</FieldLabel>

            <Select
              items={brandOptions}
              value={formValues.brandId || null}
              onValueChange={(value) => updateFormValue("brandId", value ?? "")}
              disabled={isSaving}
            >
              <SelectTrigger
                id="device-brand"
                aria-invalid={formError ? true : undefined}
              >
                <SelectValue placeholder="Select a brand" />
              </SelectTrigger>

              <SelectContent>
                {brandOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="device-category">Category</FieldLabel>

            <Select
              items={categoryOptions}
              value={formValues.categoryId || null}
              onValueChange={(value) =>
                updateFormValue("categoryId", value ?? "")
              }
              disabled={isSaving}
            >
              <SelectTrigger
                id="device-category"
                aria-invalid={formError ? true : undefined}
              >
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>

              <SelectContent>
                {categoryOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="device-customer">Customer</FieldLabel>

            <Select
              items={customerOptions}
              value={formValues.customerId || null}
              onValueChange={(value) =>
                updateFormValue("customerId", value ?? "")
              }
              disabled={isSaving}
            >
              <SelectTrigger
                id="device-customer"
                aria-invalid={formError ? true : undefined}
              >
                <SelectValue placeholder="Select a customer" />
              </SelectTrigger>

              <SelectContent>
                {customerOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={deviceToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeviceToDelete(null)
            setDeleteError(null)
          }
        }}
        title="Delete device"
        description={
          <>
            Are you sure you want to delete “{deviceToDelete?.model}”? This is a
            soft delete: the device can be restored later.
          </>
        }
        confirmLabel="Delete"
        onConfirm={handleDeleteDevice}
        isConfirming={isDeleting}
        error={deleteError}
      />
    </PageContainer>
  )
}

export default function Page() {
  return (
    <AppShell>
      <DevicesPage />
    </AppShell>
  )
}
