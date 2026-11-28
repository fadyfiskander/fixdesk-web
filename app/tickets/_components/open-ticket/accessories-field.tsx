"use client"

import { Check, Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import type { AccessoryRow } from "./use-open-ticket-form"

// The things that usually arrive with a device. One tap adds the row.
const PRESETS = ["Charger", "Case", "SIM card", "Memory card", "Battery"]

type AccessoriesFieldProps = {
  rows: AccessoryRow[]
  disabled?: boolean
  error?: string
  onAdd: (name?: string) => void
  onChange: (
    id: string,
    patch: Partial<Pick<AccessoryRow, "name" | "description">>
  ) => void
  onRemove: (id: string) => void
}

export function AccessoriesField({
  rows,
  disabled,
  error,
  onAdd,
  onChange,
  onRemove,
}: AccessoriesFieldProps) {
  const added = new Set(rows.map((row) => row.name.trim().toLowerCase()))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((name) => {
          const isAdded = added.has(name.toLowerCase())

          return (
            <Button
              key={name}
              type="button"
              size="sm"
              variant={isAdded ? "secondary" : "outline"}
              disabled={disabled || isAdded}
              onClick={() => onAdd(name)}
            >
              {isAdded ? <Check /> : <Plus />}
              {name}
            </Button>
          )
        })}

        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={disabled}
          onClick={() => onAdd()}
        >
          <Plus />
          Other
        </Button>
      </div>

      {rows.length > 0 && (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[12rem_minmax(0,1fr)_auto]"
            >
              <Input
                value={row.name}
                onChange={(event) =>
                  onChange(row.id, { name: event.target.value })
                }
                placeholder="Accessory"
                aria-label="Accessory name"
                disabled={disabled}
              />

              <Input
                value={row.description}
                onChange={(event) =>
                  onChange(row.id, { description: event.target.value })
                }
                placeholder="Note (optional)"
                aria-label="Accessory note"
                disabled={disabled}
                className="order-3 col-span-2 sm:order-none sm:col-span-1"
              />

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                aria-label={`Remove ${row.name || "accessory"}`}
                onClick={() => onRemove(row.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}
