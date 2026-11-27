
"use client"

//#region imports
import { useEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import {
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react"

import AppShell from "@/components/app-shell"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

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

const skeletonRows = [0, 1, 2]

const emptyForm: CustomerFormValues = {
  name: "",
  phoneNumber: "",
  secondaryPhoneNumber: "",
  email: "",
  address: "",
  notes: "",
}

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

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

//#endregion

//#region reusable components

function CustomerStatusBadge({ isDeleted }: { isDeleted: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        isDeleted
          ? "bg-muted text-muted-foreground"
          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          isDeleted ? "bg-muted-foreground/50" : "bg-emerald-500"
        }`}
      />
      {isDeleted ? "Deleted" : "Active"}
    </span>
  )
}

function CustomerDetailItem({
  label,
  children,
  breakAll = false,
}: {
  label: string
  children: ReactNode
  breakAll?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={`min-w-0 text-end ${
          breakAll ? "break-all" : "wrap-break-word"
        }`}
      >
        {children}
      </dd>
    </div>
  )
}

//#endregion

function CustomersPage() {
  //#region state

  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Search
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState<string | null>(null)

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

  // Delete
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(
    null
  )
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Restore
  const [restoringId, setRestoringId] = useState<string | null>(null)

  // Details
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [details, setDetails] = useState<Customer | null>(null)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [detailsIsLoading, setDetailsIsLoading] = useState(false)

  // Requests
  const latestRequestId = useRef(0)
  const [reloadToken, setReloadToken] = useState(0)

  //#endregion

  //#region data fetching

  useEffect(() => {
    const requestId = ++latestRequestId.current

    const request = searchTerm
      ? SearchCustomers(searchTerm).then((data) =>
          data.map(customerFromSummary)
        )
      : GetCustomers()

    request
      .then((data) => {
        if (requestId !== latestRequestId.current) return

        setCustomers(data)
        setLoadError(null)
      })
      .catch((error) => {
        if (requestId !== latestRequestId.current) return

        setCustomers([])
        setLoadError(
          getErrorMessage(error, "Failed to load customers. Please try again.")
        )
      })
      .finally(() => {
        if (requestId === latestRequestId.current) {
          setIsLoading(false)
        }
      })
  }, [searchTerm, reloadToken])

  useEffect(() => {
    if (!detailsId) return

    let isCancelled = false

    const loadCustomer = async () => {
      try {
        const data = await GetCustomerById(detailsId)

        if (isCancelled) return

        if (data) {
          setDetails(data)
        } else {
          setDetailsError("Customer not found.")
        }
      } catch (error) {
        if (isCancelled) return

        setDetailsError(
          getErrorMessage(error, "Failed to load the customer details.")
        )
      } finally {
        if (!isCancelled) {
          setDetailsIsLoading(false)
        }
      }
    }

    void loadCustomer()

    return () => {
      isCancelled = true
    }
  }, [detailsId])

  //#endregion

  //#region search handlers

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const term = searchInput.trim()

    if (!term) {
      clearSearch()
      return
    }

    setIsLoading(true)
    setLoadError(null)
    setActionError(null)

    if (term === searchTerm) {
      setReloadToken((token) => token + 1)
    } else {
      setSearchTerm(term)
    }
  }

  const clearSearch = () => {
    setSearchInput("")
    setActionError(null)

    if (searchTerm !== null) {
      setIsLoading(true)
      setLoadError(null)
      setSearchTerm(null)
    }
  }

  const retryLoadCustomers = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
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

  const updateFormValue = (
    field: keyof CustomerFormValues,
    value: string
  ) => {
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
      } else {
        await CreateCustomer(input)

        setSearchInput("")
        setSearchTerm(null)
      }

      setFormIsOpen(false)
      setReloadToken((token) => token + 1)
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

  const handleDeleteCustomer = async () => {
    if (!customerToDelete || isDeleting) return

    const { id } = customerToDelete

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await DeleteCustomer(id)

      setCustomers((current) =>
        current.map((customer) =>
          customer.id === id ? { ...customer, isDeleted: true } : customer
        )
      )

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

      setCustomers((current) =>
        current.map((item) =>
          item.id === customer.id ? { ...item, isDeleted: false } : item
        )
      )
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

  //#endregion

  //#region details handlers

  const openDetails = (id: string) => {
    setDetails(null)
    setDetailsError(null)
    setDetailsIsLoading(true)
    setDetailsId(id)
  }

  const closeDetails = () => {
    setDetailsId(null)
    setDetails(null)
    setDetailsError(null)
    setDetailsIsLoading(false)
  }

  //#endregion

  //#region UI

  return (
    <TooltipProvider delay={300}>
      <div className="h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Customers
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Manage your customers and their contact details.
            </p>
          </div>

          <Button
            type="button"
            className="h-9 px-3.5"
            onClick={openCreateDialog}
          >
            <Plus className="size-4" />
            Add customer
          </Button>
        </div>

        {/* Customers table */}
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          {/* Table toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <form
              onSubmit={handleSearch}
              className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
            >
              <div className="relative min-w-0 flex-1 sm:max-w-xs">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-s-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />

                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by name or phone"
                  aria-label="Search customers"
                  autoComplete="off"
                  className="h-8 ps-8"
                />
              </div>

              <Button type="submit" size="xs" variant="outline">
                <Search />
                Search
              </Button>

              {searchTerm && (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={clearSearch}
                >
                  <X />
                  Clear
                </Button>
              )}
            </form>

            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {isLoading
                ? "Loading…"
                : `${customers.length} ${
                    customers.length === 1 ? "customer" : "customers"
                  }`}
            </span>
          </div>

          {actionError && (
            <div
              role="alert"
              className="border-b border-border bg-destructive/10 px-5 py-2.5 text-xs text-destructive"
            >
              {actionError}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-175 border-collapse text-start">
              <thead>
                <tr className="bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-5 py-2.5 text-start">Name</th>
                  <th className="px-5 py-2.5 text-start">Phone</th>
                  <th className="px-5 py-2.5 text-start">Email</th>
                  <th className="px-5 py-2.5 text-start">Status</th>
                  <th className="px-5 py-2.5 text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {isLoading &&
                  skeletonRows.map((row) => (
                    <tr
                      key={`skeleton-${row}`}
                      className="border-t border-border/70"
                    >
                      <td className="px-5 py-4">
                        <Skeleton className="h-4 w-36" />
                      </td>

                      <td className="px-5 py-4">
                        <Skeleton className="h-4 w-28" />
                      </td>

                      <td className="px-5 py-4">
                        <Skeleton className="h-4 w-36" />
                      </td>

                      <td className="px-5 py-4">
                        <Skeleton className="h-6 w-20 rounded-full" />
                      </td>

                      <td className="px-5 py-4">
                        <Skeleton className="ms-auto h-6 w-24" />
                      </td>
                    </tr>
                  ))}

                {!isLoading &&
                  customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="group border-t border-border/70 text-sm transition-colors hover:bg-muted/30"
                    >
                      <td className="h-14 px-5">
                        <Button
                          type="button"
                          variant="link"
                          className="h-auto p-0 text-sm font-medium text-foreground hover:underline"
                          onClick={() => openDetails(customer.id)}
                        >
                          {customer.name}
                        </Button>
                      </td>

                      <td className="h-14 px-5">
                        <div className="flex flex-col gap-0.5">
                          <bdi dir="ltr" className="text-start">
                            {customer.phoneNumber}
                          </bdi>

                          {customer.secondaryPhoneNumber && (
                            <bdi
                              dir="ltr"
                              className="text-start text-xs text-muted-foreground"
                            >
                              {customer.secondaryPhoneNumber}
                            </bdi>
                          )}
                        </div>
                      </td>

                      <td className="h-14 px-5 text-muted-foreground">
                        {customer.email ? (
                          <span className="break-all">{customer.email}</span>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="h-14 px-5">
                        <CustomerStatusBadge
                          isDeleted={customer.isDeleted}
                        />
                      </td>

                      <td className="h-14 px-5 text-end">
                        {customer.isDeleted ? (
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
                          <div className="flex items-center justify-end gap-1">
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                    className="text-muted-foreground md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:focus-visible:opacity-100"
                                    disabled={loadingCustomerId === customer.id}
                                    aria-label={`Edit ${customer.name}`}
                                    onClick={() => openEditDialog(customer)}
                                  />
                                }
                              >
                                {loadingCustomerId === customer.id ? (
                                  <Loader2 className="animate-spin" />
                                ) : (
                                  <Pencil />
                                )}
                              </TooltipTrigger>
                              <TooltipContent>Edit</TooltipContent>
                            </Tooltip>

                            <Button
                              type="button"
                              size="xs"
                              variant="ghost"
                              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => {
                                setDeleteError(null)
                                setCustomerToDelete(customer)
                              }}
                            >
                              <Trash2 />
                              Delete
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}

                {!isLoading && customers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-14 text-center">
                      {loadError ? (
                        <div className="flex flex-col items-center gap-3">
                          <span className="text-sm text-destructive">
                            {loadError}
                          </span>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={retryLoadCustomers}
                          >
                            <RefreshCw />
                            Try again
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                          <Tags className="size-8 opacity-50" />

                          <p className="text-sm">
                            {searchTerm
                              ? "No customers match your search."
                              : "No customers yet. Add your first one."}
                          </p>
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Create / edit customer */}
        <Dialog
          open={formIsOpen}
          onOpenChange={(open) => {
            if (!open && isSaving) return

            setFormIsOpen(open)

            if (!open) {
              setFormError(null)
            }
          }}
        >
          <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
            <form onSubmit={handleSaveCustomer} className="space-y-5">
              <DialogHeader>
                <DialogTitle>
                  {editingCustomerId ? "Edit customer" : "Add customer"}
                </DialogTitle>

                <DialogDescription>
                  {editingCustomerId
                    ? "Update this customer's details."
                    : "Add a new customer to your records."}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="customer-name">Name</FieldLabel>

                  <Input
                    id="customer-name"
                    value={formValues.name}
                    onChange={(event) =>
                      updateFormValue("name", event.target.value)
                    }
                    placeholder="Customer name"
                    autoComplete="name"
                    autoFocus
                    disabled={isSaving}
                    aria-invalid={formError ? true : undefined}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="customer-phone">
                    Phone number
                  </FieldLabel>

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
                    onChange={(event) =>
                      updateFormValue("email", event.target.value)
                    }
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
                    onChange={(event) =>
                      updateFormValue("notes", event.target.value)
                    }
                    placeholder="Optional"
                    rows={3}
                    disabled={isSaving}
                  />
                </Field>
              </div>

              <FieldError>{formError}</FieldError>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => setFormIsOpen(false)}
                >
                  Cancel
                </Button>

                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="animate-spin" />}
                  {editingCustomerId ? "Save changes" : "Create customer"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete confirmation */}
        <Dialog
          open={customerToDelete !== null}
          onOpenChange={(open) => {
            if (!open && !isDeleting) {
              setCustomerToDelete(null)
              setDeleteError(null)
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete customer</DialogTitle>

              <DialogDescription>
                “{customerToDelete?.name}” will be soft deleted. The customer
                can be restored later.
              </DialogDescription>
            </DialogHeader>

            <FieldError>{deleteError}</FieldError>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                onClick={() => {
                  setCustomerToDelete(null)
                  setDeleteError(null)
                }}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="destructive"
                disabled={isDeleting}
                onClick={handleDeleteCustomer}
              >
                {isDeleting && <Loader2 className="animate-spin" />}
                Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Customer details */}
        <Dialog
          open={detailsId !== null}
          onOpenChange={(open) => {
            if (!open) {
              closeDetails()
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Customer details</DialogTitle>

              <DialogDescription>
                Full information for this customer.
              </DialogDescription>
            </DialogHeader>

            {detailsIsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : detailsError ? (
              <p className="text-sm text-destructive">{detailsError}</p>
            ) : details ? (
              <dl className="divide-y divide-border rounded-lg border border-border text-sm">
                <CustomerDetailItem label="Name">
                  {details.name}
                </CustomerDetailItem>

                <CustomerDetailItem label="Status">
                  <CustomerStatusBadge isDeleted={details.isDeleted} />
                </CustomerDetailItem>

                <CustomerDetailItem label="Phone">
                  <bdi dir="ltr">{details.phoneNumber}</bdi>
                </CustomerDetailItem>

                <CustomerDetailItem label="Secondary phone">
                  {details.secondaryPhoneNumber ? (
                    <bdi dir="ltr">{details.secondaryPhoneNumber}</bdi>
                  ) : (
                    "—"
                  )}
                </CustomerDetailItem>

                <CustomerDetailItem label="Email" breakAll>
                  {details.email ?? "—"}
                </CustomerDetailItem>

                <CustomerDetailItem label="Address">
                  <span className="whitespace-pre-wrap">
                    {details.address ?? "—"}
                  </span>
                </CustomerDetailItem>

                <CustomerDetailItem label="Notes">
                  <span className="whitespace-pre-wrap">
                    {details.notes ?? "—"}
                  </span>
                </CustomerDetailItem>

                <CustomerDetailItem label="ID" breakAll>
                  <bdi>{details.id}</bdi>
                </CustomerDetailItem>
              </dl>
            ) : null}

            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={closeDetails}>
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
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
