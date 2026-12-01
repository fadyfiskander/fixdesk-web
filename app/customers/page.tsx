"use client"

//#region imports
import { useMemo, useState } from "react"
import type { FormEvent } from "react"
import {
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  StickyNote,
  Trash2,
  UserRound,
  Users,
} from "lucide-react"

import AppShell from "@/components/app-shell"
import {
  ConfirmDialog,
  DataList,
  DataRow,
  DetailActionLink,
  DetailActions,
  DetailFooter,
  DetailIdentity,
  DetailInfoList,
  DetailInfoRow,
  DetailMessage,
  DetailPanel,
  DetailPlaceholder,
  FilterTabs,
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
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useAsyncData } from "@/lib/hooks/use-async-data"
import { useRecordDetails } from "@/lib/hooks/use-record-details"
import { getErrorMessage } from "@/lib/tickets"

import {
  CreateCustomer,
  DeleteCustomer,
  GetCustomerById,
  GetCustomers,
  RestoreCustomer,
  SearchCustomers,
  UpdateCustomer,
} from "@/services/Customers/customerServices"
//#endregion

//#region types & constants

type CustomerFormValues = {
  name: string
  phoneNumber: string
  secondaryPhoneNumber: string
  email: string
  address: string
  notes: string
}

type StatusFilter = "all" | "active" | "deleted"

const emptyForm: CustomerFormValues = {
  name: "",
  phoneNumber: "",
  secondaryPhoneNumber: "",
  email: "",
  address: "",
  notes: "",
}

const statusFilters: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "deleted", label: "Deleted" },
]

//#endregion

//#region helpers

function customerFromSummary(summary: CustomerSummary): Customer {
  return {
    ...summary,
    address: null,
    isDeleted: false,
  }
}

function toFormValues(customer: Customer): CustomerFormValues {
  return {
    name: customer.name,
    phoneNumber: customer.phoneNumber,
    secondaryPhoneNumber: customer.secondaryPhoneNumber ?? "",
    email: customer.email ?? "",
    address: customer.address ?? "",
    notes: customer.notes ?? "",
  }
}

// Egyptian numbers: 01xxxxxxxxx -> 201xxxxxxxxx (adjust for other countries)
function toWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "")
  if (digits.startsWith("00")) return digits.slice(2)
  if (digits.startsWith("0")) return `20${digits.slice(1)}`
  return digits
}

//#endregion

//#region detail panel

function CustomerPanel({
  customer,
  isLoading,
  error,
  restoring,
  onEdit,
  onDelete,
  onRestore,
}: {
  customer: Customer | null
  isLoading: boolean
  error: string | null
  restoring: boolean
  onEdit: (customer: Customer) => void
  onDelete: (customer: Customer) => void
  onRestore: (customer: Customer) => void
}) {
  if (!customer) {
    return (
      <DetailMessage destructive>
        {error ?? "Customer not found."}
      </DetailMessage>
    )
  }

  const hasDetails = !isLoading && !error

  return (
    <DetailPanel>
      <DetailIdentity
        leading={
          <InitialsAvatar
            name={customer.name}
            size="lg"
            muted={customer.isDeleted}
          />
        }
        title={customer.name}
        badge={
          <StatusBadge tone={customer.isDeleted ? "muted" : "success"}>
            {customer.isDeleted ? "Deleted" : "Active"}
          </StatusBadge>
        }
      />

      <DetailActions>
        <DetailActionLink href={`tel:${customer.phoneNumber}`} icon={<Phone />}>
          Call
        </DetailActionLink>

        <DetailActionLink
          href={`https://wa.me/${toWhatsAppNumber(customer.phoneNumber)}`}
          icon={<MessageCircle />}
          external
        >
          WhatsApp
        </DetailActionLink>

        {customer.email && (
          <DetailActionLink href={`mailto:${customer.email}`} icon={<Mail />}>
            Email
          </DetailActionLink>
        )}
      </DetailActions>

      <DetailInfoList>
        <DetailInfoRow icon={<Phone />} label="Phone">
          <div className="flex flex-col gap-0.5">
            <bdi dir="ltr" className="text-start">
              {customer.phoneNumber}
            </bdi>

            {customer.secondaryPhoneNumber && (
              <bdi dir="ltr" className="text-start text-muted-foreground">
                {customer.secondaryPhoneNumber}
              </bdi>
            )}
          </div>
        </DetailInfoRow>

        <DetailInfoRow icon={<Mail />} label="Email">
          {customer.email ? (
            <span className="break-all">{customer.email}</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </DetailInfoRow>

        <DetailInfoRow icon={<MapPin />} label="Address">
          {isLoading ? (
            <Skeleton className="h-4 w-40" />
          ) : (
            <span className="whitespace-pre-wrap">
              {customer.address ?? (
                <span className="text-muted-foreground">—</span>
              )}
            </span>
          )}
        </DetailInfoRow>

        <DetailInfoRow icon={<StickyNote />} label="Notes">
          {isLoading ? (
            <Skeleton className="h-4 w-56" />
          ) : (
            <span className="whitespace-pre-wrap">
              {customer.notes ?? (
                <span className="text-muted-foreground">—</span>
              )}
            </span>
          )}
        </DetailInfoRow>
      </DetailInfoList>

      {error && (
        <p role="alert" className="px-5 pt-3 text-xs text-destructive">
          {error}
        </p>
      )}

      <DetailFooter meta={<bdi>{customer.id}</bdi>}>
        {customer.isDeleted ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={restoring}
            onClick={() => onRestore(customer)}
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
              disabled={!hasDetails}
              onClick={() => onEdit(customer)}
            >
              <Pencil />
              Edit
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(customer)}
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

//#endregion

function CustomersPage() {
  //#region state

  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [actionError, setActionError] = useState<string | null>(null)

  // Create / Edit
  const [formIsOpen, setFormIsOpen] = useState(false)
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(
    null
  )
  const [formValues, setFormValues] = useState<CustomerFormValues>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [loadingCustomerId, setLoadingCustomerId] = useState<string | null>(
    null
  )

  // Delete / restore
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(
    null
  )
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [restoringId, setRestoringId] = useState<string | null>(null)

  //#endregion

  //#region data

  const customersQuery = useAsyncData(
    () =>
      searchTerm
        ? SearchCustomers(searchTerm).then((data) =>
            data.map(customerFromSummary)
          )
        : GetCustomers(),
    [searchTerm],
    {
      initialData: [] as Customer[],
      errorMessage: "Failed to load customers. Please try again.",
      resetOnError: true,
    }
  )

  const details = useRecordDetails<Customer>(GetCustomerById, {
    notFoundMessage: "Customer not found.",
    errorMessage: "Failed to load the customer details.",
  })

  const customers = customersQuery.data

  const visibleCustomers = useMemo(() => {
    if (statusFilter === "all") return customers

    return customers.filter((customer) =>
      statusFilter === "deleted" ? customer.isDeleted : !customer.isDeleted
    )
  }, [customers, statusFilter])

  // The panel shows the list data instantly, then fills in the full details.
  const selectedCustomer = useMemo(() => {
    if (!details.selectedId) return null

    return (
      (details.record?.id === details.selectedId ? details.record : null) ??
      customers.find((customer) => customer.id === details.selectedId) ??
      null
    )
  }, [details.selectedId, details.record, customers])

  //#endregion

  //#region search handlers

  const handleSearch = () => {
    const term = searchInput.trim()

    if (!term) {
      clearSearch()
      return
    }

    setActionError(null)

    if (term === searchTerm) {
      customersQuery.reload()
    } else {
      setSearchTerm(term)
    }
  }

  const clearSearch = () => {
    setSearchInput("")
    setActionError(null)

    if (searchTerm !== null) {
      setSearchTerm(null)
    }
  }

  //#endregion

  //#region create / edit handlers

  const openCreateDialog = () => {
    setEditingCustomerId(null)
    setFormValues({ ...emptyForm })
    setFormError(null)
    setActionError(null)
    setFormIsOpen(true)
  }

  const openEditDialog = async (customer: Customer) => {
    if (loadingCustomerId) return

    setActionError(null)
    setLoadingCustomerId(customer.id)

    try {
      const fullCustomer = await GetCustomerById(customer.id)

      if (!fullCustomer) {
        setActionError("Customer not found.")
        return
      }

      setEditingCustomerId(fullCustomer.id)
      setFormValues(toFormValues(fullCustomer))
      setFormError(null)
      setFormIsOpen(true)
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Failed to load the customer. Please try again.")
      )
    } finally {
      setLoadingCustomerId(null)
    }
  }

  const updateFormValue = (field: keyof CustomerFormValues, value: string) => {
    setFormValues((current) => ({ ...current, [field]: value }))
  }

  const handleSaveCustomer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    const name = formValues.name.trim()
    const phoneNumber = formValues.phoneNumber.trim()

    if (!name) {
      setFormError("Please enter the customer name.")
      return
    }

    if (!phoneNumber) {
      setFormError("Please enter the phone number.")
      return
    }

    const input: CustomerInput = {
      name,
      phoneNumber,
      secondaryPhoneNumber: formValues.secondaryPhoneNumber.trim() || null,
      email: formValues.email.trim() || null,
      address: formValues.address.trim() || null,
      notes: formValues.notes.trim() || null,
    }

    setIsSaving(true)
    setFormError(null)

    try {
      if (editingCustomerId) {
        await UpdateCustomer(editingCustomerId, input)

        // Keep the open panel in sync with the saved data.
        if (details.selectedId === editingCustomerId) {
          try {
            const fresh = await GetCustomerById(editingCustomerId)
            if (fresh) details.setRecord(fresh)
          } catch {
            // The list reload below will still refresh the basic fields.
          }
        }
      } else {
        await CreateCustomer(input)

        setSearchInput("")
        setSearchTerm(null)
      }

      setFormIsOpen(false)
      customersQuery.reload()
    } catch (error) {
      setFormError(
        getErrorMessage(error, "Failed to save the customer. Please try again.")
      )
    } finally {
      setIsSaving(false)
    }
  }

  //#endregion

  //#region delete / restore handlers

  const setDeletedState = (id: string, isDeleted: boolean) => {
    customersQuery.setData((current) =>
      current.map((customer) =>
        customer.id === id ? { ...customer, isDeleted } : customer
      )
    )

    details.setRecord((current) =>
      current && current.id === id ? { ...current, isDeleted } : current
    )
  }

  const handleDeleteCustomer = async () => {
    if (!customerToDelete || isDeleting) return

    const { id } = customerToDelete

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await DeleteCustomer(id)

      setDeletedState(id, true)
      setCustomerToDelete(null)
    } catch (error) {
      setDeleteError(
        getErrorMessage(
          error,
          "Failed to delete the customer. Please try again."
        )
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const handleRestoreCustomer = async (customer: Customer) => {
    if (restoringId) return

    setRestoringId(customer.id)
    setActionError(null)

    try {
      await RestoreCustomer(customer.id)
      setDeletedState(customer.id, false)
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Failed to restore the customer. Please try again."
        )
      )
    } finally {
      setRestoringId(null)
    }
  }

  const askToDelete = (customer: Customer) => {
    setDeleteError(null)
    setCustomerToDelete(customer)
  }

  //#endregion

  //#region UI

  const panel = (
    <CustomerPanel
      customer={selectedCustomer}
      isLoading={details.isLoading}
      error={details.error}
      restoring={restoringId === details.selectedId}
      onEdit={openEditDialog}
      onDelete={askToDelete}
      onRestore={handleRestoreCustomer}
    />
  )

  return (
    <PageContainer>
      <PageHeader
        title="Customers"
        description="Manage your customers and their contact details."
        actions={
          <Button
            type="button"
            className="h-9 px-3.5"
            onClick={openCreateDialog}
          >
            <Plus className="size-4" />
            Add customer
          </Button>
        }
      />

      <MasterDetail
        hasSelection={details.selectedId !== null}
        onCloseDetail={details.close}
        title="Customer details"
        description="Full information for this customer."
        detail={panel}
        placeholder={
          <DetailPlaceholder icon={UserRound}>
            Select a customer to see their details and contact them.
          </DetailPlaceholder>
        }
      >
        <DataList
          ariaLabel="Customers"
          items={visibleCustomers}
          getKey={(customer) => customer.id}
          selectedKey={details.selectedId}
          isLoading={customersQuery.isLoading}
          showSkeleton={customersQuery.showSkeleton}
          isRefreshing={customersQuery.isRefreshing}
          error={customersQuery.error}
          onRetry={customersQuery.retry}
          banner={
            actionError ? <InlineAlert>{actionError}</InlineAlert> : undefined
          }
          toolbar={
            <ListToolbar
              search={{
                value: searchInput,
                onChange: setSearchInput,
                onSubmit: handleSearch,
                onClear: searchTerm ? clearSearch : undefined,
                placeholder: "Search by name or phone",
                ariaLabel: "Search customers",
              }}
              summary={
                customersQuery.isLoading
                  ? "Loading…"
                  : `${visibleCustomers.length} ${
                      visibleCustomers.length === 1 ? "customer" : "customers"
                    }`
              }
            >
              <FilterTabs
                options={statusFilters}
                value={statusFilter}
                onChange={setStatusFilter}
                ariaLabel="Filter customers by status"
              />
            </ListToolbar>
          }
          empty={{
            icon: Users,
            title: searchTerm
              ? "No customers match your search."
              : statusFilter === "deleted"
                ? "No deleted customers."
                : "No customers yet. Add your first one.",
            action:
              !searchTerm && statusFilter !== "deleted" ? (
                <Button type="button" size="sm" onClick={openCreateDialog}>
                  <Plus />
                  Add customer
                </Button>
              ) : undefined,
          }}
          renderRow={(customer, { selected }) => (
            <DataRow
              selected={selected}
              onSelect={() => details.open(customer.id)}
              leading={
                <InitialsAvatar
                  name={customer.name}
                  muted={customer.isDeleted}
                />
              }
              title={customer.name}
              muted={customer.isDeleted}
              description={
                <>
                  <bdi dir="ltr">{customer.phoneNumber}</bdi>

                  {customer.email && (
                    <span className="hidden truncate sm:inline">
                      {customer.email}
                    </span>
                  )}
                </>
              }
              actions={
                customer.isDeleted ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={restoringId === customer.id}
                    onClick={() => handleRestoreCustomer(customer)}
                  >
                    {restoringId === customer.id ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <RotateCcw />
                    )}
                    Restore
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    className="text-muted-foreground"
                    disabled={loadingCustomerId === customer.id}
                    aria-label={`Edit ${customer.name}`}
                    title="Edit"
                    onClick={() => openEditDialog(customer)}
                  >
                    {loadingCustomerId === customer.id ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Pencil />
                    )}
                  </Button>
                )
              }
              actionsReveal={!customer.isDeleted}
            />
          )}
        />
      </MasterDetail>

      <FormDialog
        open={formIsOpen}
        onOpenChange={(open) => {
          setFormIsOpen(open)

          if (!open) {
            setFormError(null)
          }
        }}
        title={editingCustomerId ? "Edit customer" : "Add customer"}
        description={
          editingCustomerId
            ? "Update this customer's details."
            : "Add a new customer to your records."
        }
        error={formError}
        isSaving={isSaving}
        submitLabel={editingCustomerId ? "Save changes" : "Create customer"}
        onSubmit={handleSaveCustomer}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="customer-name">Name</FieldLabel>

            <Input
              id="customer-name"
              value={formValues.name}
              onChange={(event) => updateFormValue("name", event.target.value)}
              placeholder="Customer name"
              autoComplete="name"
              autoFocus
              disabled={isSaving}
              aria-invalid={formError ? true : undefined}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="customer-phone">Phone number</FieldLabel>

            <Input
              id="customer-phone"
              type="tel"
              value={formValues.phoneNumber}
              onChange={(event) =>
                updateFormValue("phoneNumber", event.target.value)
              }
              placeholder="Phone number"
              autoComplete="tel"
              disabled={isSaving}
              aria-invalid={formError ? true : undefined}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="customer-secondary-phone">
              Secondary phone
            </FieldLabel>

            <Input
              id="customer-secondary-phone"
              type="tel"
              value={formValues.secondaryPhoneNumber}
              onChange={(event) =>
                updateFormValue("secondaryPhoneNumber", event.target.value)
              }
              placeholder="Optional"
              autoComplete="tel"
              disabled={isSaving}
            />
          </Field>

          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="customer-email">Email</FieldLabel>

            <Input
              id="customer-email"
              type="email"
              value={formValues.email}
              onChange={(event) => updateFormValue("email", event.target.value)}
              placeholder="Optional"
              autoComplete="email"
              disabled={isSaving}
            />
          </Field>

          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="customer-address">Address</FieldLabel>

            <Textarea
              id="customer-address"
              value={formValues.address}
              onChange={(event) =>
                updateFormValue("address", event.target.value)
              }
              placeholder="Optional"
              rows={2}
              disabled={isSaving}
            />
          </Field>

          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="customer-notes">Notes</FieldLabel>

            <Textarea
              id="customer-notes"
              value={formValues.notes}
              onChange={(event) => updateFormValue("notes", event.target.value)}
              placeholder="Optional"
              rows={3}
              disabled={isSaving}
            />
          </Field>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={customerToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setCustomerToDelete(null)
            setDeleteError(null)
          }
        }}
        title="Delete customer"
        description={
          <>
            “{customerToDelete?.name}” will be soft deleted. The customer can be
            restored later.
          </>
        }
        confirmLabel="Delete"
        onConfirm={handleDeleteCustomer}
        isConfirming={isDeleting}
        error={deleteError}
      />
    </PageContainer>
  )

  //#endregion
}

export default function Page() {
  return (
    <AppShell>
      <CustomersPage />
    </AppShell>
  )
}
