import type { ElementType, ReactNode } from "react"

import { cn } from "@/lib/utils"

export function DetailPanel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={cn("flex flex-col", className)}>{children}</div>
}

export function DetailIdentity({
  leading,
  title,
  description,
  badge,
}: {
  leading?: ReactNode
  title: ReactNode
  description?: ReactNode
  badge?: ReactNode
}) {
  return (
    <div className="flex items-center gap-4 p-5">
      {leading}

      <div className="min-w-0">
        <h2 className="truncate text-lg font-semibold tracking-tight">
          {title}
        </h2>

        {description && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {description}
          </p>
        )}

        {badge && <div className="mt-1">{badge}</div>}
      </div>
    </div>
  )
}

export function DetailActions({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={cn("flex gap-2 px-5 pb-5", className)}>{children}</div>
}

// Link-styled quick action used by the customer panel (call / WhatsApp / email).
export function DetailActionLink({
  href,
  icon,
  children,
  external = false,
}: {
  href: string
  icon: ReactNode
  children: ReactNode
  external?: boolean
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-background text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
    >
      {icon}
      {children}
    </a>
  )
}

export function DetailInfoList({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn("divide-y divide-border border-y border-border", className)}
    >
      {children}
    </div>
  )
}

export function DetailInfoRow({
  icon,
  label,
  children,
  className,
}: {
  icon?: ReactNode
  label: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex gap-3 px-4 py-3", className)}>
      {icon && (
        <span className="mt-0.5 text-muted-foreground [&_svg]:size-4">
          {icon}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="mt-0.5 text-sm wrap-break-word">{children}</div>
      </div>
    </div>
  )
}

export function DetailFooter({
  meta,
  children,
  className,
}: {
  meta?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn("flex items-center justify-between gap-2 p-5", className)}
    >
      {meta ? (
        <span className="min-w-0 truncate text-xs text-muted-foreground">
          {meta}
        </span>
      ) : (
        <span />
      )}

      {children && (
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      )}
    </div>
  )
}

export function DetailPlaceholder({
  icon: Icon,
  children,
}: {
  icon: ElementType
  children: ReactNode
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center gap-2 p-8 text-center text-muted-foreground">
      <Icon className="size-8 opacity-50" />
      <p className="text-sm">{children}</p>
    </div>
  )
}

export function DetailMessage({
  children,
  destructive = false,
}: {
  children: ReactNode
  destructive?: boolean
}) {
  return (
    <p
      className={cn(
        "p-6 text-sm",
        destructive ? "text-destructive" : "text-muted-foreground"
      )}
    >
      {children}
    </p>
  )
}
