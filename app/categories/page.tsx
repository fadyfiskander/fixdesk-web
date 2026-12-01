"use client"

import { Tags } from "lucide-react"

import AppShell from "@/components/app-shell"
import {
  TaxonomyManager,
  type TaxonomyConfig,
} from "@/components/management/taxonomy-manager"
import {
  CreateCategory,
  GetActiveCategories,
  GetCategories,
  GetCategoryById,
  RenameCategory,
  SetCategoryActive,
} from "@/services/Categories/categoryServices"

const categoryConfig: TaxonomyConfig = {
  title: "Categories",
  description: "Organize your products into categories.",
  entitySingular: "category",
  entityPlural: "categories",
  addLabel: "Add category",
  searchPlaceholder: "Search categories",
  namePlaceholder: "e.g. Beverages",
  addDescription: "Create a new category for your products.",
  renameDescription: "Update this category's name.",
  deactivateDescription: (name) => (
    <>
      “{name}” will no longer be available for new products. Categories are
      never deleted permanently, so you can activate it again anytime.
    </>
  ),
  emptyIcon: Tags,
  detailPlaceholderIcon: Tags,
  detailPlaceholderText: "Select a category to see its details.",
  messages: {
    loadError: "Failed to load categories. Please try again.",
    detailsError: "Failed to load the category details.",
    notFound: "Category not found.",
    createError: "Failed to create category. Please try again.",
    renameError: "Failed to rename category. Please try again.",
    deactivateError: "Failed to deactivate category. Please try again.",
    activateError: "Failed to activate category. Please try again.",
  },
  loadAll: GetCategories,
  loadActive: GetActiveCategories,
  getById: GetCategoryById,
  create: CreateCategory,
  rename: (record, name) => RenameCategory(name, record.id),
  setActive: SetCategoryActive,
}

export default function Page() {
  return (
    <AppShell>
      <TaxonomyManager config={categoryConfig} />
    </AppShell>
  )
}
