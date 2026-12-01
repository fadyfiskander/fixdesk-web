"use client"

//#region imports
import { useMemo, useState } from "react"
import type { FormEvent } from "react"
import {
  Link2,
  Link2Off,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  UserCog,
  UserRound,
  Wrench,
} from "lucide-react"

import AppShell from "@/components/app-shell"
import {
  ActiveStatusBadge,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAsyncData } from "@/lib/hooks/use-async-data"
import { useRecordDetails } from "@/lib/hooks/use-record-details"
import { getErrorMessage } from "@/lib/tickets"
import {
  CreateTechnician,
  GetActiveTechnicians,
  GetTechnicianById,
  GetTechnicians,
  SetTechnicianActive,
  SetTechnicianUserLink,
  UpdateTechnician,
} from "@/services/Technicians/technicianServices"
import { GetUsers } from "@/services/Users/userServices"
//#endregion

//#region types & constants

type TechnicianFilter = "all" | "active"

type TechnicianFormValues = {
  fullName: string
  phoneNumber: string
  userId: string
}

const emptyForm: TechnicianFormValues = {
  fullName: "",
  phoneNumber: "",
  userId: "",
}

const filterOptions: { value: TechnicianFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active only" },
]

//#endregion

//#region helpers

function toFormValues(technician: Technician): TechnicianFormValues {
  return {
    fullName: technician.fullName,
    phoneNumber: technician.phoneNumber ?? "",
    userId: technician.userId ?? "",
  }
}

//#endregion

//#region detail panel

function TechnicianPanel({
  technician,
  linkedUser,
  isLoading,
  error,
  activating,
  onEdit,
  onAccount,
  onDeactivate,
  onActivate,
}: {
  technician: Technician | null
  linkedUser: User | undefined
  isLoading: boolean
  error: string | null
  activating: boolean
  onEdit: (technician: Technician) => void
  onAccount: (technician: Technician) => void
  onDeactivate: (technician: Technician) => void
  onActivate: (technician: Technician) => void
}) {
  if (!technician) {
    return (
      <DetailMessage destructive>
        {error ?? "Technician not found."}
      </DetailMessage>
    )
  }

  return (
    <DetailPanel>
      <DetailIdentity
        leading={
          <InitialsAvatar
            name={technician.fullName}
            icon={Wrench}
            size="lg"
            muted={!technician.isActive}
          />
        }
        title={technician.fullName}
        badge={<ActiveStatusBadge active={technician.isActive} />}
      />

      <DetailInfoList>
        <DetailInfoRow icon={<UserRound />} label="Phone">
          {technician.phoneNumber ? (
            <bdi dir="ltr" className="text-start">
              {technician.phoneNumber}
            </bdi>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </DetailInfoRow>

        <DetailInfoRow icon={<Link2 />} label="Linked account">
          {technician.userId ? (
            <div className="flex flex-col gap-0.5">
              <span>{linkedUser?.displayName ?? "Linked account"}</span>
              <bdi className="text-xs text-muted-foreground">
                {linkedUser?.username ?? technician.userId}
              </bdi>
            </div>
          ) : (
            <span className="text-muted-foreground">Not linked</span>
          )}
        </DetailInfoRow>

        <DetailInfoRow label="Status">
          <ActiveStatusBadge active={technician.isActive} />
        </DetailInfoRow>

        <DetailInfoRow label="ID">
          <bdi className="text-xs break-all text-muted-foreground">
            {technician.id}
          </bdi>
        </DetailInfoRow>
      </DetailInfoList>

      {error && (
        <p role="alert" className="px-5 pt-3 text-xs text-destructive">
          {error}
        </p>
      )}

      <DetailFooter meta={<bdi>{technician.id}</bdi>}>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isLoading}
          onClick={() => onEdit(technician)}
        >
          <Pencil />
          Edit
        </Button>

        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          aria-label="Account link"
          title="Account link"
          onClick={() => onAccount(technician)}
        >
          {technician.userId ? <Link2Off /> : <Link2 />}
        </Button>

        {technician.isActive ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label="Deactivate technician"
            title="Deactivate"
            onClick={() => onDeactivate(technician)}
          >
            <Power />
          </Button>
        ) : (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Activate technician"
            title="Activate"
            disabled={activating}
            onClick={() => onActivate(technician)}
          >
            {activating ? <Loader2 className="animate-spin" /> : <Power />}
          </Button>
        )}
      </DetailFooter>
    </DetailPanel>
  )
}

//#endregion

function TechniciansPage() {
  //#region state

  const [filter, setFilter] = useState<TechnicianFilter>("all")
  const [searchInput, setSearchInput] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)

  // Create / edit
  const [formIsOpen, setFormIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formValues, setFormValues] = useState<TechnicianFormValues>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Deactivate / activate
  const [technicianToDeactivate, setTechnicianToDeactivate] =
    useState<Technician | null>(null)
  const [deactivateError, setDeactivateError] = useState<string | null>(null)
  const [isDeactivating, setIsDeactivating] = useState(false)
  const [activatingId, setActivatingId] = useState<string | null>(null)

  // Account link
  const [accountTechnician, setAccountTechnician] = useState<Technician | null>(
    null
  )
  const [accountUserId, setAccountUserId] = useState<string | null>(null)
  const [accountError, setAccountError] = useState<string | null>(null)
  const [isSavingAccount, setIsSavingAccount] = useState(false)

  //#endregion

  //#region data

  const techniciansQuery = useAsyncData(
    () => (filter === "active" ? GetActiveTechnicians() : GetTechnicians()),
    [filter],
    {
      initialData: [] as Technician[],
      errorMessage: "Failed to load technicians. Please try again.",
      resetOnError: true,
    }
  )

  const usersQuery = useAsyncData(GetUsers, [], {
    initialData: [] as User[],
    errorMessage: "Failed to load system accounts for linking. Please retry.",
    resetOnError: true,
  })

  const details = useRecordDetails<Technician>(GetTechnicianById, {
    notFoundMessage: "Technician not found.",
    errorMessage: "Failed to load the technician details.",
  })

  const technicians = techniciansQuery.data
  const users = usersQuery.data

  const visibleTechnicians = useMemo(() => {
    const term = searchInput.trim().toLowerCase()

    if (!term) return technicians

    return technicians.filter((technician) => {
      const linkedUser = users.find((user) => user.id === technician.userId)

      return [
        technician.fullName,
        technician.phoneNumber,
        linkedUser?.displayName,
        linkedUser?.username,
      ].some((value) => value?.toLowerCase().includes(term))
    })
  }, [technicians, users, searchInput])

  const selectedTechnician = useMemo(() => {
    if (!details.selectedId) return null

    return (
      (details.record?.id === details.selectedId ? details.record : null) ??
      technicians.find((technician) => technician.id === details.selectedId) ??
      null
    )
  }, [details.selectedId, details.record, technicians])

  const linkedUserFor = (userId: string | null | undefined) =>
    userId ? users.find((user) => user.id === userId) : undefined

  //#endregion

  //#region create / edit handlers

  const openCreateDialog = () => {
    setEditingId(null)
    setFormValues({ ...emptyForm })
    setFormError(null)
    setActionError(null)
    setFormIsOpen(true)
  }

  const openEditDialog = (technician: Technician) => {
    setEditingId(technician.id)
    setFormValues(toFormValues(technician))
    setFormError(null)
    setActionError(null)
    setFormIsOpen(true)
  }

  const updateFormValue = (
    field: keyof TechnicianFormValues,
    value: string
  ) => {
    setFormValues((current) => ({ ...current, [field]: value }))
  }

  const handleSaveTechnician = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    const fullName = formValues.fullName.trim()

    if (!fullName) {
      setFormError("Please enter the technician's full name.")
      return
    }

    setIsSaving(true)
    setFormError(null)

    try {
      if (editingId) {
        await UpdateTechnician(editingId, {
          fullName,
          phoneNumber: formValues.phoneNumber.trim() || null,
        })

        const next = {
          fullName,
          phoneNumber: formValues.phoneNumber.trim() || null,
        }

        techniciansQuery.setData((current) =>
          current.map((technician) =>
            technician.id === editingId
              ? { ...technician, ...next }
              : technician
          )
        )

        details.setRecord((current) =>
          current && current.id === editingId
            ? { ...current, ...next }
            : current
        )
      } else {
        await CreateTechnician({
          fullName,
          phoneNumber: formValues.phoneNumber.trim() || null,
          userId: formValues.userId || null,
        })

        techniciansQuery.reload()
      }

      setFormIsOpen(false)
    } catch (error) {
      setFormError(
        getErrorMessage(
          error,
          editingId
            ? "Failed to update the technician. Please try again."
            : "Failed to create the technician. Please try again."
        )
      )
    } finally {
      setIsSaving(false)
    }
  }

  //#endregion

  //#region activate / deactivate handlers

  const askToDeactivate = (technician: Technician) => {
    setDeactivateError(null)
    setTechnicianToDeactivate(technician)
  }

  const handleDeactivate = async () => {
    if (!technicianToDeactivate || isDeactivating) return

    const { id } = technicianToDeactivate

    setIsDeactivating(true)
    setDeactivateError(null)

    try {
      await SetTechnicianActive(id, false)

      techniciansQuery.setData((current) =>
        filter === "active"
          ? current.filter((technician) => technician.id !== id)
          : current.map((technician) =>
              technician.id === id
                ? { ...technician, isActive: false }
                : technician
            )
      )

      details.setRecord((current) =>
        current && current.id === id ? { ...current, isActive: false } : current
      )

      setTechnicianToDeactivate(null)
    } catch (error) {
      setDeactivateError(
        getErrorMessage(
          error,
          "Failed to deactivate the technician. Please try again."
        )
      )
    } finally {
      setIsDeactivating(false)
    }
  }

  const handleActivate = async (technician: Technician) => {
    if (activatingId) return

    setActivatingId(technician.id)
    setActionError(null)

    try {
      await SetTechnicianActive(technician.id, true)

      techniciansQuery.setData((current) =>
        current.map((item) =>
          item.id === technician.id ? { ...item, isActive: true } : item
        )
      )

      details.setRecord((current) =>
        current && current.id === technician.id
          ? { ...current, isActive: true }
          : current
      )
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Failed to activate the technician. Please try again."
        )
      )
    } finally {
      setActivatingId(null)
    }
  }

  //#endregion

  //#region account link handlers

  const openAccountDialog = (technician: Technician) => {
    setAccountTechnician(technician)
    setAccountUserId(technician.userId)
    setAccountError(null)
    setActionError(null)
  }

  const closeAccountDialog = () => {
    setAccountTechnician(null)
    setAccountUserId(null)
    setAccountError(null)
  }

  const handleSaveAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!accountTechnician || isSavingAccount) return

    if (accountUserId === accountTechnician.userId) {
      closeAccountDialog()
      return
    }

    const technicianId = accountTechnician.id
    const nextUserId = accountUserId

    setIsSavingAccount(true)
    setAccountError(null)

    try {
      await SetTechnicianUserLink(technicianId, nextUserId)

      techniciansQuery.setData((current) =>
        current.map((technician) =>
          technician.id === technicianId
            ? { ...technician, userId: nextUserId }
            : technician
        )
      )

      details.setRecord((current) =>
        current && current.id === technicianId
          ? { ...current, userId: nextUserId }
          : current
      )

      closeAccountDialog()
    } catch (error) {
      setAccountError(
        getErrorMessage(
          error,
          "Failed to update the account link. Please try again."
        )
      )
    } finally {
      setIsSavingAccount(false)
    }
  }

  //#endregion

  //#region UI

  const accountOptions = [
    { value: "none", label: "No linked account" },
    ...users.map((user) => ({
      value: user.id,
      label: `${user.displayName} — ${user.username} (${user.role})`,
    })),
    ...(accountUserId && !users.some((user) => user.id === accountUserId)
      ? [{ value: accountUserId, label: "Current linked account" }]
      : []),
  ]

  const panel = (
    <TechnicianPanel
      technician={selectedTechnician}
      linkedUser={linkedUserFor(selectedTechnician?.userId)}
      isLoading={details.isLoading}
      error={details.error}
      activating={activatingId === selectedTechnician?.id}
      onEdit={openEditDialog}
      onAccount={openAccountDialog}
      onDeactivate={askToDeactivate}
      onActivate={handleActivate}
    />
  )

  return (
    <PageContainer>
      <PageHeader
        title="Technicians"
        description="Manage your repair technicians and their system accounts."
        actions={
          <Button
            type="button"
            className="h-9 px-3.5"
            onClick={openCreateDialog}
          >
            <Plus className="size-4" />
            Add technician
          </Button>
        }
      />

      <MasterDetail
        hasSelection={details.selectedId !== null}
        onCloseDetail={details.close}
        title="Technician details"
        description="Full information for this technician."
        detail={panel}
        placeholder={
          <DetailPlaceholder icon={UserCog}>
            Select a technician to see their details and account link.
          </DetailPlaceholder>
        }
      >
        <DataList
          ariaLabel="Technicians"
          items={visibleTechnicians}
          getKey={(technician) => technician.id}
          selectedKey={details.selectedId}
          isLoading={techniciansQuery.isLoading}
          showSkeleton={techniciansQuery.showSkeleton}
          isRefreshing={techniciansQuery.isRefreshing}
          error={techniciansQuery.error}
          onRetry={techniciansQuery.retry}
          skeletonRows={3}
          banner={
            <>
              {usersQuery.error && (
                <InlineAlert
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={usersQuery.retry}
                    >
                      <RefreshCw />
                      Retry accounts
                    </Button>
                  }
                >
                  {usersQuery.error}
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
                placeholder: "Search technicians or accounts",
                ariaLabel: "Search technicians",
              }}
              summary={
                techniciansQuery.isLoading
                  ? "Loading…"
                  : `${visibleTechnicians.length} ${
                      visibleTechnicians.length === 1
                        ? "technician"
                        : "technicians"
                    }`
              }
            >
              <FilterTabs
                options={filterOptions}
                value={filter}
                onChange={setFilter}
                ariaLabel="Filter technicians by status"
              />
            </ListToolbar>
          }
          empty={{
            icon: UserCog,
            title: searchInput.trim()
              ? "No technicians match your search."
              : filter === "active"
                ? "No active technicians."
                : "No technicians yet. Add your first one.",
            action:
              !searchInput.trim() && filter !== "active" ? (
                <Button type="button" size="sm" onClick={openCreateDialog}>
                  <Plus />
                  Add technician
                </Button>
              ) : undefined,
          }}
          renderRow={(technician, { selected }) => {
            const linkedUser = linkedUserFor(technician.userId)

            return (
              <DataRow
                selected={selected}
                onSelect={() => details.open(technician.id)}
                leading={
                  <InitialsAvatar
                    name={technician.fullName}
                    icon={Wrench}
                    muted={!technician.isActive}
                  />
                }
                title={technician.fullName}
                muted={!technician.isActive}
                description={
                  <>
                    {technician.phoneNumber ? (
                      <bdi dir="ltr">{technician.phoneNumber}</bdi>
                    ) : (
                      <span>No phone</span>
                    )}

                    <span className="hidden truncate sm:inline">
                      {linkedUser
                        ? linkedUser.displayName
                        : technician.userId
                          ? "Linked account"
                          : "Not linked"}
                    </span>
                  </>
                }
                trailing={
                  <StatusBadge tone={technician.isActive ? "success" : "muted"}>
                    {technician.isActive ? "Active" : "Inactive"}
                  </StatusBadge>
                }
                actionsReveal={technician.isActive}
                actions={
                  technician.isActive ? (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Deactivate ${technician.fullName}`}
                      title="Deactivate"
                      onClick={() => askToDeactivate(technician)}
                    >
                      <Power />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label={`Activate ${technician.fullName}`}
                      title="Activate"
                      disabled={activatingId === technician.id}
                      onClick={() => handleActivate(technician)}
                    >
                      {activatingId === technician.id ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Power />
                      )}
                    </Button>
                  )
                }
              />
            )
          }}
        />
      </MasterDetail>

      <FormDialog
        open={formIsOpen}
        onOpenChange={(open) => {
          setFormIsOpen(open)
          if (!open) setFormError(null)
        }}
        title={editingId ? "Edit technician" : "Add technician"}
        description={
          editingId
            ? "Update this technician's name and phone number."
            : "Add a new technician and optionally link a system account."
        }
        error={formError}
        isSaving={isSaving}
        submitLabel={editingId ? "Save changes" : "Create technician"}
        onSubmit={handleSaveTechnician}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="technician-full-name">Full name</FieldLabel>

            <Input
              id="technician-full-name"
              value={formValues.fullName}
              onChange={(event) =>
                updateFormValue("fullName", event.target.value)
              }
              placeholder="Technician full name"
              autoComplete="name"
              autoFocus
              disabled={isSaving}
              aria-invalid={formError ? true : undefined}
            />
          </Field>

          <Field className={editingId ? "sm:col-span-2" : undefined}>
            <FieldLabel htmlFor="technician-phone">Phone number</FieldLabel>

            <Input
              id="technician-phone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={formValues.phoneNumber}
              onChange={(event) =>
                updateFormValue("phoneNumber", event.target.value)
              }
              placeholder="Optional"
              autoComplete="tel"
              disabled={isSaving}
              className="text-start"
            />
          </Field>

          {!editingId && (
            <Field>
              <FieldLabel htmlFor="technician-account">
                System account
              </FieldLabel>

              <Select
                items={[
                  { value: "none", label: "No linked account" },
                  ...users.map((user) => ({
                    value: user.id,
                    label: `${user.displayName} — ${user.username}`,
                  })),
                ]}
                value={formValues.userId || "none"}
                onValueChange={(value) =>
                  updateFormValue(
                    "userId",
                    value && value !== "none" ? value : ""
                  )
                }
                disabled={isSaving}
              >
                <SelectTrigger id="technician-account">
                  <SelectValue placeholder="No linked account" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">No linked account</SelectItem>

                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.displayName} — {user.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </div>
      </FormDialog>

      <FormDialog
        open={accountTechnician !== null}
        onOpenChange={(open) => {
          if (!open) closeAccountDialog()
        }}
        title="Account link"
        description={`Link “${accountTechnician?.fullName ?? ""}” to a system account, or choose “No linked account” to unlink them.`}
        error={accountError}
        isSaving={isSavingAccount}
        submitLabel="Save link"
        onSubmit={handleSaveAccount}
      >
        <Field>
          <FieldLabel htmlFor="technician-account-link">
            System account
          </FieldLabel>

          <Select
            items={accountOptions}
            value={accountUserId ?? "none"}
            onValueChange={(value) =>
              setAccountUserId(value === "none" ? null : value)
            }
            disabled={isSavingAccount}
          >
            <SelectTrigger id="technician-account-link">
              <SelectValue placeholder="No linked account" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="none">No linked account</SelectItem>

              {users.map((user) => (
                <SelectItem key={user.id} value={user.id}>
                  {user.displayName} — {user.username} ({user.role})
                </SelectItem>
              ))}

              {accountUserId &&
                !users.some((user) => user.id === accountUserId) && (
                  <SelectItem value={accountUserId}>
                    Current linked account
                  </SelectItem>
                )}
            </SelectContent>
          </Select>
        </Field>
      </FormDialog>

      <ConfirmDialog
        open={technicianToDeactivate !== null}
        onOpenChange={(open) => {
          if (!open && !isDeactivating) {
            setTechnicianToDeactivate(null)
            setDeactivateError(null)
          }
        }}
        title="Deactivate technician"
        description={
          <>
            “{technicianToDeactivate?.fullName}” will be deactivated and can no
            longer be assigned to repairs. Technicians are never removed
            permanently — you can activate them again later.
          </>
        }
        confirmLabel="Deactivate"
        onConfirm={handleDeactivate}
        isConfirming={isDeactivating}
        error={deactivateError}
      />
    </PageContainer>
  )

  //#endregion
}

export default function Page() {
  return (
    <AppShell>
      <TechniciansPage />
    </AppShell>
  )
}
