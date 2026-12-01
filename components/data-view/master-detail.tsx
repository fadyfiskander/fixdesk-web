"use client"

import type { ReactNode } from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useIsDesktop } from "@/lib/hooks/use-is-desktop"
import { cn } from "@/lib/utils"

export type MasterDetailProps = {
  children: ReactNode
  detail: ReactNode
  hasSelection: boolean
  onCloseDetail: () => void
  title: string
  description: string
  placeholder: ReactNode
  className?: string
  asideClassName?: string
  mobileContentClassName?: string
}

// Customers-style layout: the list on one side, a sticky detail panel on
// desktop, and the same detail as a dialog on smaller screens.
export function MasterDetail({
  children,
  detail,
  hasSelection,
  onCloseDetail,
  title,
  description,
  placeholder,
  className,
  asideClassName,
  mobileContentClassName,
}: MasterDetailProps) {
  const isDesktop = useIsDesktop()

  return (
    <>
      <div
        className={cn(
          "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]",
          className
        )}
      >
        {children}

        {isDesktop && (
          <aside
            className={cn(
              "sticky top-6 overflow-hidden rounded-xl border border-border bg-card shadow-xs",
              asideClassName
            )}
          >
            {hasSelection ? detail : placeholder}
          </aside>
        )}
      </div>

      <Dialog
        open={!isDesktop && hasSelection}
        onOpenChange={(open) => {
          if (!open) onCloseDetail()
        }}
      >
        <DialogContent
          className={cn(
            "max-h-[90svh] gap-0 overflow-y-auto p-0",
            mobileContentClassName
          )}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          {detail}
        </DialogContent>
      </Dialog>
    </>
  )
}
