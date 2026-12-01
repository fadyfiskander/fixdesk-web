"use client"

import { Tag } from "lucide-react"

import AppShell from "@/components/app-shell"
import {
  TaxonomyManager,
  type TaxonomyConfig,
} from "@/components/management/taxonomy-manager"
import {
  CreateBrand,
  GetActiveBrands,
  GetBrandById,
  GetBrands,
  RenameBrand,
  SetBrandActive,
} from "@/services/Brands/brandServices"

const brandConfig: TaxonomyConfig = {
  title: "Brands",
  description: "Manage the brands your products belong to.",
  entitySingular: "brand",
  entityPlural: "brands",
  addLabel: "Add brand",
  searchPlaceholder: "Search brands",
  namePlaceholder: "e.g. Samsung",
  addDescription: "Create a new brand for your products.",
  renameDescription: "Update this brand's name.",
  deactivateDescription: (name) => (
    <span className="space-y-2">
      <span className="block font-medium text-foreground">
        هل تريد إلغاء تفعيل هذه العلامة التجارية؟
      </span>
      <span className="block">
        “{name}” will no longer be available for new products. Brands are never
        deleted permanently, so you can activate it again anytime.
      </span>
    </span>
  ),
  emptyIcon: Tag,
  detailPlaceholderIcon: Tag,
  detailPlaceholderText: "Select a brand to see its details.",
  messages: {
    loadError: "Failed to load brands. Please try again.",
    detailsError: "Failed to load the brand details.",
    notFound: "Brand not found.",
    createError: "Failed to create brand. Please try again.",
    renameError: "Failed to rename brand. Please try again.",
    deactivateError: "Failed to deactivate brand. Please try again.",
    activateError: "Failed to activate brand. Please try again.",
  },
  loadAll: GetBrands,
  loadActive: GetActiveBrands,
  getById: GetBrandById,
  create: CreateBrand,
  rename: (record, name) => RenameBrand(record.id, name),
  setActive: SetBrandActive,
}

export default function Page() {
  return (
    <AppShell>
      <TaxonomyManager config={brandConfig} />
    </AppShell>
  )
}
