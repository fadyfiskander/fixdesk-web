import type { ElementType, ReactNode } from "react"

import { cn } from "@/lib/utils"

export function PageContainer({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "h-full w-full bg-grid px-4 py-7 sm:px-7 sm:py-9 lg:px-10",
        className
      )}
    >
      {children}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <header
      className={cn(
        "mb-6 flex flex-wrap items-start justify-between gap-4",
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>

      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}

// Card shell used by settings and other sectioned forms.
export function SectionCard({
  icon: Icon,
  title,
  description,
  children,
  className,
  bodyClassName,
}: {
  icon?: ElementType
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        className
      )}
    >
      {(title || description) && (
        <div className="flex items-start gap-3 border-b border-border px-5 py-4">
          {Icon && (
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Icon className="size-4" strokeWidth={1.8} />
            </span>
          )}

          <div>
            <h2 className="font-heading text-sm font-medium">{title}</h2>
            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </div>
      )}

      <div className={cn("space-y-5 px-5 py-5", bodyClassName)}>{children}</div>
    </section>
  )
}
