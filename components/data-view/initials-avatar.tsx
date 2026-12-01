import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const AVATAR_TONES = [
  "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "bg-teal-500/15 text-teal-700 dark:text-teal-300",
]

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?"
}

function getAvatarTone(name: string) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return AVATAR_TONES[hash % AVATAR_TONES.length]
}

const SIZE_CLASSES = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
} as const

const ICON_SIZE_CLASSES = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-6",
} as const

export type InitialsAvatarProps = {
  name?: string
  icon?: LucideIcon
  size?: keyof typeof SIZE_CLASSES
  muted?: boolean
  className?: string
}

// Initial-based avatar with a stable tone per name. Pass an icon instead for
// records that read better as a symbol (tickets, devices, …).
export function InitialsAvatar({
  name = "",
  icon: Icon,
  size = "md",
  muted = false,
  className,
}: InitialsAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold",
        SIZE_CLASSES[size],
        muted ? "bg-muted text-muted-foreground" : getAvatarTone(name),
        className
      )}
    >
      {Icon ? <Icon className={ICON_SIZE_CLASSES[size]} /> : getInitials(name)}
    </span>
  )
}
