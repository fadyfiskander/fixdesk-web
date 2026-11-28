"use client"

import { useState } from "react"
import type { ReactNode } from "react"
import { Loader2, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const PILL_TONES: Record<string, string> = {
  Approved: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  Rejected: "bg-destructive/10 text-destructive",
}

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium",
        PILL_TONES[status] ?? "bg-muted text-muted-foreground"
      )}
    >
      {status}
    </span>
  )
}

// A plain titled section. Spacing separates sections, not boxes.
export function Block({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}

export function Detail({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  )
}

export const EmptyText = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
)

export const InlineError = ({ children }: { children?: string | null }) =>
  children ? (
    <p role="alert" className="text-xs text-destructive">
      {children}
    </p>
  ) : null

type EditableFieldProps = {
  id: string
  label: string
  // The saved value. The draft is local to this field.
  value: string
  kind?: "text" | "textarea" | "money" | "datetime"
  placeholder?: string
  hint?: string
  disabled?: boolean
  saving?: boolean
  // Return a message to show under the field, or nothing to accept.
  onSave: (value: string) => string | void
}

// One saved value with its own draft. Save and Discard appear only while the
// draft differs, and a refresh caused by another section never touches it.
export function EditableField({
  id,
  label,
  value,
  kind = "text",
  placeholder,
  hint,
  disabled,
  saving,
  onSave,
}: EditableFieldProps) {
  const [draft, setDraft] = useState(value)
  const [syncedValue, setSyncedValue] = useState(value)
  const [error, setError] = useState<string | null>(null)

  // Adopt the saved value when it changes (after a save or a refresh).
  if (value !== syncedValue) {
    setSyncedValue(value)
    setDraft(value)
    setError(null)
  }

  const dirty = draft !== value

  const common = {
    id,
    value: draft,
    placeholder,
    disabled,
    "aria-invalid": error ? true : undefined,
  }

  const change = (next: string) => {
    setDraft(next)
    setError(null)
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!dirty || disabled) return
        const result = onSave(draft)
        setError(typeof result === "string" ? result : null)
      }}
    >
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>

        {kind === "textarea" ? (
          <Textarea
            {...common}
            rows={3}
            onChange={(event) => change(event.target.value)}
          />
        ) : (
          <Input
            {...common}
            type={
              kind === "money"
                ? "number"
                : kind === "datetime"
                  ? "datetime-local"
                  : "text"
            }
            {...(kind === "money" && {
              inputMode: "decimal" as const,
              min: 0,
              step: "0.01",
            })}
            {...(kind !== "text" && { dir: "ltr", className: "text-start" })}
            onChange={(event) => change(event.target.value)}
          />
        )}

        {error ? (
          <FieldError>{error}</FieldError>
        ) : (
          hint && <FieldDescription>{hint}</FieldDescription>
        )}
      </Field>

      {dirty && (
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={disabled}
            onClick={() => change(value)}
          >
            Discard
          </Button>
          <Button type="submit" size="xs" disabled={disabled}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            Save
          </Button>
        </div>
      )}
    </form>
  )
}
