"use client"

import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import {
  Check,
  Loader2,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Tag,
  X,
} from "lucide-react"

import AppShell from "@/components/app-shell"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  CreateBrand,
  GetActiveBrands,
  GetBrandById,
  GetBrands,
  RenameBrand,
  SetBrandActive,
} from "@/services/Brands/brandServices"

//#region Types & helpers

type BrandFilter = "all" | "active"

const skeletonRows = [0, 1, 2]

const filterOptions: { value: BrandFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active only" },
]

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

//#endregion

//#region Status badge

function BrandStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        isActive
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-muted text-muted-foreground"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          isActive ? "bg-emerald-500" : "bg-muted-foreground/50"
        }`}
      />
      {isActive ? "Active" : "Inactive"}
    </span>
  )
}

//#endregion

function BrandsPage() {
  //#region State

  const [brands, setBrands] = useState<Brand[]>([])
  const [filter, setFilter] = useState<BrandFilter>("all")
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [createIsOpen, setCreateIsOpen] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [renameError, setRenameError] = useState<string | null>(null)
  const [isRenaming, setIsRenaming] = useState(false)

  const [brandToDeactivate, setBrandToDeactivate] = useState<Brand | null>(null)
  const [deactivateError, setDeactivateError] = useState<string | null>(null)
  const [isDeactivating, setIsDeactivating] = useState(false)

  const [activatingId, setActivatingId] = useState<string | null>(null)

  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [details, setDetails] = useState<Brand | null>(null)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [detailsIsLoading, setDetailsIsLoading] = useState(false)

  const latestRequestId = useRef(0)
  const [reloadToken, setReloadToken] = useState(0)

  //#endregion

  // Skeleton only on the very first load; when switching filters we keep the
  // current rows (dimmed) so the table never collapses and re-expands.
  const showSkeleton = isLoading && brands.length === 0
  const isRefreshing = isLoading && brands.length > 0

  //#region Data loading

  useEffect(() => {
    const requestId = ++latestRequestId.current
    const request = filter === "active" ? GetActiveBrands() : GetBrands()

    request
      .then((data) => {
        if (requestId !== latestRequestId.current) return

        setBrands(data)
        setLoadError(null)
      })
      .catch((error) => {
        if (requestId !== latestRequestId.current) return

        setBrands([])
        setLoadError(
          getErrorMessage(error, "Failed to load brands. Please try again.")
        )
      })
      .finally(() => {
        if (requestId === latestRequestId.current) {
          setIsLoading(false)
        }
      })
  }, [filter, reloadToken])

  useEffect(() => {
    if (!detailsId) return

    let isCancelled = false

    const loadBrand = async () => {
      try {
        const data = await GetBrandById(detailsId)

        if (isCancelled) return

        if (data) {
          setDetails(data)
        } else {
          setDetailsError("Brand not found.")
        }
      } catch (error) {
        if (isCancelled) return

        setDetailsError(
          getErrorMessage(error, "Failed to load the brand details.")
        )
      } finally {
        if (!isCancelled) {
          setDetailsIsLoading(false)
        }
      }
    }

    void loadBrand()

    return () => {
      isCancelled = true
    }
  }, [detailsId])

  const retryLoadBrands = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
  }

  //#endregion

  //#region Filter & details handlers

  const changeFilter = (nextFilter: BrandFilter) => {
    if (nextFilter === filter) return

    setIsLoading(true)
    setLoadError(null)
    setActionError(null)
    setRenamingId(null)
    setRenameValue("")
    setRenameError(null)
    setFilter(nextFilter)
  }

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

  //#region Create handler

  const handleCreateBrand = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isCreating) return

    const name = String(
      new FormData(event.currentTarget).get("name") ?? ""
    ).trim()

    if (!name) {
      setCreateError("Please enter a brand name.")
      return
    }

    setIsCreating(true)
    setCreateError(null)

    try {
      const createdBrand = await CreateBrand(name)

      if (filter === "all" || createdBrand.isActive) {
        setBrands((current) => [...current, createdBrand])
      }

      setCreateIsOpen(false)
    } catch (error) {
      setCreateError(
        getErrorMessage(error, "Failed to create brand. Please try again.")
      )
    } finally {
      setIsCreating(false)
    }
  }

  //#endregion

  //#region Rename handlers

  const startRename = (brand: Brand) => {
    setRenamingId(brand.id)
    setRenameValue(brand.name)
    setRenameError(null)
    setActionError(null)
  }

  const cancelRename = () => {
    setRenamingId(null)
    setRenameValue("")
    setRenameError(null)
  }

  const handleRename = async (
    event: FormEvent<HTMLFormElement>,
    brand: Brand
  ) => {
    event.preventDefault()

    if (isRenaming) return

    const name = renameValue.trim()

    if (!name) {
      setRenameError("Please enter a brand name.")
      return
    }

    if (name === brand.name) {
      cancelRename()
      return
    }

    setIsRenaming(true)
    setRenameError(null)

    try {
      await RenameBrand(brand.id, name)

      setBrands((current) =>
        current.map((item) => (item.id === brand.id ? { ...item, name } : item))
      )

      setRenamingId(null)
      setRenameValue("")
    } catch (error) {
      setRenameError(
        getErrorMessage(error, "Failed to rename brand. Please try again.")
      )
    } finally {
      setIsRenaming(false)
    }
  }

  //#endregion

  //#region Activate / deactivate handlers

  const handleDeactivate = async () => {
    if (!brandToDeactivate || isDeactivating) return

    const { id } = brandToDeactivate

    setIsDeactivating(true)
    setDeactivateError(null)

    try {
      await SetBrandActive(id, false)

      setBrands((current) =>
        filter === "active"
          ? current.filter((item) => item.id !== id)
          : current.map((item) =>
              item.id === id ? { ...item, isActive: false } : item
            )
      )

      setBrandToDeactivate(null)
    } catch (error) {
      setDeactivateError(
        getErrorMessage(error, "Failed to deactivate brand. Please try again.")
      )
    } finally {
      setIsDeactivating(false)
    }
  }

  const handleActivate = async (brand: Brand) => {
    if (activatingId) return

    setActivatingId(brand.id)
    setActionError(null)

    try {
      await SetBrandActive(brand.id, true)

      setBrands((current) =>
        current.map((item) =>
          item.id === brand.id ? { ...item, isActive: true } : item
        )
      )
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Failed to activate brand. Please try again.")
      )
    } finally {
      setActivatingId(null)
    }
  }

  //#endregion

  return (
    <TooltipProvider delay={300}>
      <div className="h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
        {/* ───────── Region: Page header + create dialog ───────── */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Brands</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage the brands your products belong to.
            </p>
          </div>

          <Dialog
            open={createIsOpen}
            onOpenChange={(open) => {
              setCreateIsOpen(open)
              setCreateError(null)
            }}
          >
            <DialogTrigger render={<Button className="h-9 px-3.5" />}>
              <Plus className="size-4" />
              Add brand
            </DialogTrigger>

            <DialogContent>
              <form onSubmit={handleCreateBrand} className="space-y-5">
                <DialogHeader>
                  <DialogTitle>Add brand</DialogTitle>
                  <DialogDescription>
                    Create a new brand for your products.
                  </DialogDescription>
                </DialogHeader>

                <Field>
                  <FieldLabel htmlFor="brand-name">Brand name</FieldLabel>
                  <Input
                    id="brand-name"
                    name="name"
                    placeholder="e.g. Samsung"
                    autoComplete="off"
                    autoFocus
                    disabled={isCreating}
                    aria-invalid={createError ? true : undefined}
                  />
                  <FieldError>{createError}</FieldError>
                </Field>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isCreating}
                    onClick={() => setCreateIsOpen(false)}
                  >
                    Cancel
                  </Button>

                  <Button type="submit" disabled={isCreating}>
                    {isCreating && <Loader2 className="animate-spin" />}
                    Create brand
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* ───────── Region: Filter + count ───────── */}
        <div className="mb-3 flex items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter brands"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1"
          >
            {filterOptions.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => changeFilter(value)}
                className={`h-7 rounded-md px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                  filter === value
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span
            aria-live="polite"
            className="text-xs text-muted-foreground tabular-nums"
          >
            {showSkeleton
              ? "Loading…"
              : `${brands.length} ${brands.length === 1 ? "brand" : "brands"}`}
          </span>
        </div>

        {/* ───────── Region: Brands table ───────── */}
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          {actionError && (
            <div
              role="alert"
              className="border-b border-border bg-destructive/10 px-5 py-2.5 text-xs text-destructive"
            >
              {actionError}
            </div>
          )}

          <div
            aria-busy={isLoading}
            className={`overflow-x-auto transition-opacity duration-150 ${
              isRefreshing ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <table className="w-full min-w-140 border-collapse text-start">
              <thead>
                <tr className="bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-5 py-3 text-start">Name</th>
                  <th className="w-44 px-5 py-3 text-start">Status</th>
                  <th className="w-44 px-5 py-3 text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {/* Loading rows (first load only) */}
                {showSkeleton &&
                  skeletonRows.map((row) => (
                    <tr
                      key={`skeleton-${row}`}
                      className="h-14 border-t border-border/70"
                    >
                      <td className="px-5">
                        <Skeleton className="h-4 w-40" />
                      </td>
                      <td className="px-5">
                        <Skeleton className="h-6 w-20 rounded-full" />
                      </td>
                      <td className="px-5">
                        <Skeleton className="ms-auto h-6 w-24" />
                      </td>
                    </tr>
                  ))}

                {/* Data rows */}
                {!showSkeleton &&
                  brands.map((brand) => (
                    <tr
                      key={brand.id}
                      className="group h-14 border-t border-border/70 text-sm transition-colors hover:bg-muted/30"
                    >
                      <td className="px-5">
                        {renamingId === brand.id ? (
                          <form
                            onSubmit={(event) => handleRename(event, brand)}
                            className="flex flex-col gap-1.5 py-2"
                          >
                            <div className="flex items-center gap-1">
                              <Input
                                autoFocus
                                value={renameValue}
                                onChange={(event) =>
                                  setRenameValue(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (event.key === "Escape") {
                                    cancelRename()
                                  }
                                }}
                                disabled={isRenaming}
                                aria-label="Brand name"
                                aria-invalid={renameError ? true : undefined}
                                className="h-8 max-w-56"
                              />

                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      type="submit"
                                      size="icon-xs"
                                      variant="ghost"
                                      disabled={isRenaming}
                                      aria-label="Save name"
                                    />
                                  }
                                >
                                  {isRenaming ? (
                                    <Loader2 className="animate-spin" />
                                  ) : (
                                    <Check />
                                  )}
                                </TooltipTrigger>
                                <TooltipContent>Save</TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <Button
                                      type="button"
                                      size="icon-xs"
                                      variant="ghost"
                                      onClick={cancelRename}
                                      disabled={isRenaming}
                                      aria-label="Cancel rename"
                                    />
                                  }
                                >
                                  <X />
                                </TooltipTrigger>
                                <TooltipContent>Cancel</TooltipContent>
                              </Tooltip>
                            </div>

                            <FieldError>{renameError}</FieldError>
                          </form>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="link"
                              className="h-auto p-0 text-sm font-medium text-foreground hover:underline"
                              onClick={() => openDetails(brand.id)}
                            >
                              {brand.name}
                            </Button>

                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                    className="text-muted-foreground md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:focus-visible:opacity-100"
                                    aria-label={`Rename ${brand.name}`}
                                    onClick={() => startRename(brand)}
                                  />
                                }
                              >
                                <Pencil />
                              </TooltipTrigger>
                              <TooltipContent>Rename</TooltipContent>
                            </Tooltip>
                          </div>
                        )}
                      </td>

                      <td className="px-5">
                        <BrandStatusBadge isActive={brand.isActive} />
                      </td>

                      <td className="px-5 text-end">
                        {brand.isActive ? (
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => {
                              setDeactivateError(null)
                              setBrandToDeactivate(brand)
                            }}
                          >
                            <PowerOff />
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            disabled={activatingId === brand.id}
                            onClick={() => handleActivate(brand)}
                          >
                            {activatingId === brand.id ? (
                              <Loader2 className="animate-spin" />
                            ) : (
                              <Power />
                            )}
                            Activate
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}

                {/* Empty / error state */}
                {!isLoading && brands.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-5 py-14 text-center">
                      {loadError ? (
                        <div className="flex flex-col items-center gap-3">
                          <span className="text-sm text-destructive">
                            {loadError}
                          </span>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={retryLoadBrands}
                          >
                            <RefreshCw />
                            Try again
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                          <Tag className="size-8 opacity-50" />
                          <p className="text-sm">
                            {filter === "active"
                              ? "No active brands."
                              : "No brands yet. Add your first one."}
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

        {/* ───────── Region: Deactivate confirmation ───────── */}
        <AlertDialog
          open={brandToDeactivate !== null}
          onOpenChange={(open) => {
            if (!open && !isDeactivating) {
              setBrandToDeactivate(null)
              setDeactivateError(null)
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deactivate brand</AlertDialogTitle>
              <AlertDialogDescription className="space-y-2">
                <span className="block font-medium text-foreground">
                  هل تريد إلغاء تفعيل هذه العلامة التجارية؟
                </span>
                <span className="block">
                  “{brandToDeactivate?.name}” will no longer be available for
                  new products. Brands are never deleted permanently, so you can
                  activate it again anytime.
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>

            <FieldError>{deactivateError}</FieldError>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeactivating}>
                Cancel
              </AlertDialogCancel>

              <AlertDialogAction
                type="button"
                variant="destructive"
                disabled={isDeactivating}
                onClick={handleDeactivate}
              >
                {isDeactivating && <Loader2 className="animate-spin" />}
                Deactivate
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* ───────── Region: Brand details ───────── */}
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
              <DialogTitle>Brand details</DialogTitle>
              <DialogDescription>
                Full information for this brand.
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
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-muted-foreground">Name</dt>
                  <dd className="font-medium">{details.name}</dd>
                </div>

                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>
                    <BrandStatusBadge isActive={details.isActive} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-muted-foreground">ID</dt>
                  <dd className="break-all text-end text-xs text-muted-foreground">
                    <bdi>{details.id}</bdi>
                  </dd>
                </div>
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
}

export default function Page() {
  return (
    <AppShell>
      <BrandsPage />
    </AppShell>
  )
}