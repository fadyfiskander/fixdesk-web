"use client"

import type { FormEvent, ReactNode } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldError } from "@/components/ui/field"
import { cn } from "@/lib/utils"

export type FormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  error?: string | null
  isSaving?: boolean
  submitLabel: string
  cancelLabel?: string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  children: ReactNode
  formClassName?: string
  contentClassName?: string
}

// Shared create/edit dialog shell. Pages own their fields and save logic; this
// only standardises the header, error slot, footer and saving behaviour.
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  error,
  isSaving = false,
  submitLabel,
  cancelLabel = "Cancel",
  onSubmit,
  children,
  formClassName,
  contentClassName,
}: FormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSaving && !next) return
        onOpenChange(next)
      }}
    >
      <DialogContent
        className={cn(
          "max-h-[90svh] overflow-y-auto sm:max-w-lg",
          contentClassName
        )}
      >
        <form onSubmit={onSubmit} className={cn("space-y-5", formClassName)}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          {children}

          <FieldError>{error}</FieldError>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
            >
              {cancelLabel}
            </Button>

            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="animate-spin" />}
              {submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
