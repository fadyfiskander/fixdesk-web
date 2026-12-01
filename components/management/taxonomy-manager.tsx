"use client"

import { useMemo, useState } from "react"
import type { ElementType, FormEvent, ReactNode } from "react"
import { Loader2, Pencil, Plus, Power, PowerOff } from "lucide-react"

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
} from "@/components/data-view"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useAsyncData } from "@/lib/hooks/use-async-data"
import { useRecordDetails } from "@/lib/hooks/use-record-details"
import { getErrorMessage } from "@/lib/tickets"

export type TaxonomyRecord = {
  id: string
  name: string
  isActive: boolean
}

type TaxonomyFilter = "all" | "active"

export type TaxonomyConfig = {
  title: string
  description: string
  entitySingular: string
  entityPlural: string
  addLabel: string
  searchPlaceholder: string
  namePlaceholder: string
  addDescription: string
  renameDescription: string
  deactivateDescription: (name: string) => ReactNode
  emptyIcon: ElementType
  detailPlaceholderIcon: ElementType
  detailPlaceholderText: string
  messages: {
    loadError: string
    detailsError: string
    notFound: string
    createError: string
    renameError: string
    deactivateError: string
    activateError: string
  }
  loadAll: () => Promise<TaxonomyRecord[]>
  loadActive: () => Promise<TaxonomyRecord[]>
  getById: (id: string) => Promise<TaxonomyRecord | null>
  create: (name: string) => Promise<TaxonomyRecord>
  rename: (record: TaxonomyRecord, name: string) => Promise<void>
  setActive: (id: string, isActive: boolean) => Promise<void>
}

// Brands and categories are the same workflow: a named record that is created,
// renamed, and activated/deactivated (never deleted). One manager keeps their
// behaviour and design identical while each page supplies only its labels and
// service functions.
export function TaxonomyManager({ config }: { config: TaxonomyConfig }) {
  const [filter, setFilter] = useState<TaxonomyFilter>("all")
  const [searchInput, setSearchInput] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)

  const [createIsOpen, setCreateIsOpen] = useState(false)
  const [createName, setCreateName] = useState("")
  const [createError, setCreateError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const [renameTarget, setRenameTarget] = useState<TaxonomyRecord | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [renameError, setRenameError] = useState<string | null>(null)
  const [isRenaming, setIsRenaming] = useState(false)

  const [deactivateTarget, setDeactivateTarget] =
    useState<TaxonomyRecord | null>(null)
  const [deactivateError, setDeactivateError] = useState<string | null>(null)
  const [isDeactivating, setIsDeactivating] = useState(false)
  const [activatingId, setActivatingId] = useState<string | null>(null)

  const recordsQuery = useAsyncData(
    () => (filter === "active" ? config.loadActive() : config.loadAll()),
    [filter],
    {
      initialData: [] as TaxonomyRecord[],
      errorMessage: config.messages.loadError,
      resetOnError: true,
    }
  )

  const details = useRecordDetails<TaxonomyRecord>(config.getById, {
    notFoundMessage: config.messages.notFound,
    errorMessage: config.messages.detailsError,
  })

  const records = recordsQuery.data

  const visibleRecords = useMemo(() => {
    const term = searchInput.trim().toLowerCase()

    if (!term) return records

    return records.filter((record) => record.name.toLowerCase().includes(term))
  }, [records, searchInput])

  const selectedRecord = useMemo(() => {
    if (!details.selectedId) return null

    return (
      (details.record?.id === details.selectedId ? details.record : null) ??
      records.find((record) => record.id === details.selectedId) ??
      null
    )
  }, [details.selectedId, details.record, records])

  //#region create

  const openCreate = () => {
    setCreateName("")
    setCreateError(null)
    setActionError(null)
    setCreateIsOpen(true)
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isCreating) return

    const name = createName.trim()

    if (!name) {
      setCreateError(`Please enter a ${config.entitySingular} name.`)
      return
    }

    setIsCreating(true)
    setCreateError(null)

    try {
      await config.create(name)
      setCreateIsOpen(false)
      recordsQuery.reload()
    } catch (error) {
      setCreateError(getErrorMessage(error, config.messages.createError))
    } finally {
      setIsCreating(false)
    }
  }

  //#endregion

  //#region rename

  const openRename = (record: TaxonomyRecord) => {
    setRenameTarget(record)
    setRenameValue(record.name)
    setRenameError(null)
    setActionError(null)
  }

  const closeRename = () => {
    setRenameTarget(null)
    setRenameValue("")
    setRenameError(null)
  }

  const handleRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!renameTarget || isRenaming) return

    const name = renameValue.trim()

    if (!name) {
      setRenameError(`Please enter a ${config.entitySingular} name.`)
      return
    }

    if (name === renameTarget.name) {
      closeRename()
      return
    }

    setIsRenaming(true)
    setRenameError(null)

    try {
      await config.rename(renameTarget, name)

      recordsQuery.setData((current) =>
        current.map((record) =>
          record.id === renameTarget.id ? { ...record, name } : record
        )
      )

      details.setRecord((current) =>
        current && current.id === renameTarget.id
          ? { ...current, name }
          : current
      )

      closeRename()
    } catch (error) {
      setRenameError(getErrorMessage(error, config.messages.renameError))
    } finally {
      setIsRenaming(false)
    }
  }

  //#endregion

  //#region activate / deactivate

  const askDeactivate = (record: TaxonomyRecord) => {
    setDeactivateError(null)
    setDeactivateTarget(record)
  }

  const handleDeactivate = async () => {
    if (!deactivateTarget || isDeactivating) return

    const { id } = deactivateTarget

    setIsDeactivating(true)
    setDeactivateError(null)

    try {
      await config.setActive(id, false)

      recordsQuery.setData((current) =>
        filter === "active"
          ? current.filter((record) => record.id !== id)
          : current.map((record) =>
              record.id === id ? { ...record, isActive: false } : record
            )
      )

      details.setRecord((current) =>
        current && current.id === id ? { ...current, isActive: false } : current
      )

      setDeactivateTarget(null)
    } catch (error) {
      setDeactivateError(
        getErrorMessage(error, config.messages.deactivateError)
      )
    } finally {
      setIsDeactivating(false)
    }
  }

  const handleActivate = async (record: TaxonomyRecord) => {
    if (activatingId) return

    setActivatingId(record.id)
    setActionError(null)

    try {
      await config.setActive(record.id, true)

      recordsQuery.setData((current) =>
        current.map((item) =>
          item.id === record.id ? { ...item, isActive: true } : item
        )
      )

      details.setRecord((current) =>
        current && current.id === record.id
          ? { ...current, isActive: true }
          : current
      )
    } catch (error) {
      setActionError(getErrorMessage(error, config.messages.activateError))
    } finally {
      setActivatingId(null)
    }
  }

  //#endregion

  const detailPanel = (
    <DetailPanel>
      {selectedRecord ? (
        <>
          <DetailIdentity
            leading={
              <InitialsAvatar
                name={selectedRecord.name}
                size="lg"
                muted={!selectedRecord.isActive}
              />
            }
            title={selectedRecord.name}
            badge={<ActiveStatusBadge active={selectedRecord.isActive} />}
          />

          <DetailInfoList>
            <DetailInfoRow label="Status">
              <ActiveStatusBadge active={selectedRecord.isActive} />
            </DetailInfoRow>

            <DetailInfoRow label="ID">
              <bdi className="text-xs break-all text-muted-foreground">
                {selectedRecord.id}
              </bdi>
            </DetailInfoRow>
          </DetailInfoList>

          <DetailFooter meta={<bdi>{selectedRecord.id}</bdi>}>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openRename(selectedRecord)}
            >
              <Pencil />
              Rename
            </Button>

            {selectedRecord.isActive ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                onClick={() => askDeactivate(selectedRecord)}
              >
                <PowerOff />
                Deactivate
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={activatingId === selectedRecord.id}
                onClick={() => handleActivate(selectedRecord)}
              >
                {activatingId === selectedRecord.id ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Power />
                )}
                Activate
              </Button>
            )}
          </DetailFooter>
        </>
      ) : (
        <DetailMessage destructive>
          {details.error ?? config.messages.notFound}
        </DetailMessage>
      )}
    </DetailPanel>
  )

  return (
    <PageContainer>
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <Button type="button" className="h-9 px-3.5" onClick={openCreate}>
            <Plus className="size-4" />
            {config.addLabel}
          </Button>
        }
      />

      <MasterDetail
        hasSelection={details.selectedId !== null}
        onCloseDetail={details.close}
        title={`${config.entitySingular} details`}
        description={`Full information for this ${config.entitySingular}.`}
        detail={detailPanel}
        placeholder={
          <DetailPlaceholder icon={config.detailPlaceholderIcon}>
            {config.detailPlaceholderText}
          </DetailPlaceholder>
        }
      >
        <DataList
          ariaLabel={config.entityPlural}
          items={visibleRecords}
          getKey={(record) => record.id}
          selectedKey={details.selectedId}
          isLoading={recordsQuery.isLoading}
          showSkeleton={recordsQuery.showSkeleton}
          isRefreshing={recordsQuery.isRefreshing}
          error={recordsQuery.error}
          onRetry={recordsQuery.retry}
          skeletonRows={3}
          banner={
            actionError ? <InlineAlert>{actionError}</InlineAlert> : undefined
          }
          toolbar={
            <ListToolbar
              search={{
                value: searchInput,
                onChange: setSearchInput,
                onClear: searchInput ? () => setSearchInput("") : undefined,
                placeholder: config.searchPlaceholder,
                ariaLabel: config.searchPlaceholder,
              }}
              summary={
                recordsQuery.isLoading
                  ? "Loading…"
                  : `${visibleRecords.length} ${
                      visibleRecords.length === 1
                        ? config.entitySingular
                        : config.entityPlural
                    }`
              }
            >
              <FilterTabs
                options={[
                  { value: "all", label: "All" },
                  { value: "active", label: "Active only" },
                ]}
                value={filter}
                onChange={setFilter}
                ariaLabel={`Filter ${config.entityPlural}`}
              />
            </ListToolbar>
          }
          empty={{
            icon: config.emptyIcon,
            title: searchInput.trim()
              ? `No ${config.entityPlural} match your search.`
              : filter === "active"
                ? `No active ${config.entityPlural}.`
                : `No ${config.entityPlural} yet. Add your first one.`,
            action:
              !searchInput.trim() && filter !== "active" ? (
                <Button type="button" size="sm" onClick={openCreate}>
                  <Plus />
                  {config.addLabel}
                </Button>
              ) : undefined,
          }}
          renderRow={(record, { selected }) => (
            <DataRow
              selected={selected}
              onSelect={() => details.open(record.id)}
              leading={
                <InitialsAvatar name={record.name} muted={!record.isActive} />
              }
              title={record.name}
              muted={!record.isActive}
              trailing={<ActiveStatusBadge active={record.isActive} />}
              actionsReveal
              actions={
                <>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    className="text-muted-foreground"
                    aria-label={`Rename ${record.name}`}
                    title="Rename"
                    onClick={() => openRename(record)}
                  >
                    <Pencil />
                  </Button>

                  {record.isActive ? (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Deactivate ${record.name}`}
                      title="Deactivate"
                      onClick={() => askDeactivate(record)}
                    >
                      <PowerOff />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      disabled={activatingId === record.id}
                      aria-label={`Activate ${record.name}`}
                      title="Activate"
                      onClick={() => handleActivate(record)}
                    >
                      {activatingId === record.id ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Power />
                      )}
                    </Button>
                  )}
                </>
              }
            />
          )}
        />
      </MasterDetail>

      <FormDialog
        open={createIsOpen}
        onOpenChange={(open) => {
          setCreateIsOpen(open)
          if (!open) setCreateError(null)
        }}
        title={config.addLabel}
        description={config.addDescription}
        error={createError}
        isSaving={isCreating}
        submitLabel={config.addLabel}
        onSubmit={handleCreate}
      >
        <Field>
          <FieldLabel htmlFor={`${config.entitySingular}-name`}>
            {config.entitySingular} name
          </FieldLabel>

          <Input
            id={`${config.entitySingular}-name`}
            value={createName}
            onChange={(event) => setCreateName(event.target.value)}
            placeholder={config.namePlaceholder}
            autoComplete="off"
            autoFocus
            disabled={isCreating}
            aria-invalid={createError ? true : undefined}
          />
        </Field>
      </FormDialog>

      <FormDialog
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeRename()
        }}
        title={`Rename ${config.entitySingular}`}
        description={config.renameDescription}
        error={renameError}
        isSaving={isRenaming}
        submitLabel="Save changes"
        onSubmit={handleRename}
      >
        <Field>
          <FieldLabel htmlFor={`${config.entitySingular}-rename`}>
            {config.entitySingular} name
          </FieldLabel>

          <Input
            id={`${config.entitySingular}-rename`}
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            placeholder={config.namePlaceholder}
            autoComplete="off"
            autoFocus
            disabled={isRenaming}
            aria-invalid={renameError ? true : undefined}
          />
        </Field>
      </FormDialog>

      <ConfirmDialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isDeactivating) {
            setDeactivateTarget(null)
            setDeactivateError(null)
          }
        }}
        title={`Deactivate ${config.entitySingular}`}
        description={
          <>
            {deactivateTarget &&
              config.deactivateDescription(deactivateTarget.name)}
          </>
        }
        confirmLabel="Deactivate"
        onConfirm={handleDeactivate}
        isConfirming={isDeactivating}
        error={deactivateError}
      />
    </PageContainer>
  )
}
