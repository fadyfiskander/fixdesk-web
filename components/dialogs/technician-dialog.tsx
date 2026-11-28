"use client"

import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CreateTechnician } from "@/services/Technicians/technicianServices"
import { GetUsers } from "@/services/Users/userServices"
import { getErrorMessage } from "@/lib/tickets"

export type TechnicianDialogProps = {
  open: boolean
  onClose: () => void
  // Fired after a successful create, with the full new technician.
  onSuccess: (technician: Technician) => void
  initialFullName?: string
}

// Reusable technician creator. Owns its own API calls (create + optional
// account lookup) and returns the new entity to the caller.
export function TechnicianDialog({
  open,
  onClose,
  onSuccess,
  initialFullName = "",
}: TechnicianDialogProps) {
  const [fullName, setFullName] = useState(initialFullName)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [userId, setUserId] = useState<string | null>(null)

  const [users, setUsers] = useState<User[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(true)

  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!open) return

    let isCancelled = false

    GetUsers()
      .then((data) => {
        if (isCancelled) return
        setUsers(data)
      })
      .catch(() => {
        // Account linking is optional; a failed lookup never blocks creation.
        if (isCancelled) return
        setUsers([])
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingUsers(false)
      })

    return () => {
      isCancelled = true
    }
  }, [open])

  const accountOptions = [
    { value: null, label: "No linked account" },
    ...users.map((user) => ({
      value: user.id,
      label: `${user.displayName} — ${user.username} (${user.role})`,
    })),
  ]

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSaving) return

    const name = fullName.trim()

    if (!name) {
      setError("Please enter the technician's full name.")
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const created = await CreateTechnician({
        fullName: name,
        phoneNumber: phoneNumber.trim() || null,
        userId,
      })

      onSuccess(created)
    } catch (err) {
      setError(
        getErrorMessage(err, "Failed to create technician. Please try again.")
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && isSaving) return
        if (!next) onClose()
      }}
    >
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>Add technician</DialogTitle>
            <DialogDescription>
              Add a technician and optionally link a system account.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="td-name">Full name</FieldLabel>
              <Input
                id="td-name"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value)
                  setError(null)
                }}
                placeholder="Technician full name"
                autoComplete="name"
                autoFocus
                disabled={isSaving}
                aria-invalid={error ? true : undefined}
              />
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="td-phone">Phone number</FieldLabel>
              <Input
                id="td-phone"
                type="tel"
                dir="ltr"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="Optional"
                autoComplete="tel"
                disabled={isSaving}
                className="text-start"
              />
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="td-account">System account</FieldLabel>
              <Select
                items={accountOptions}
                value={userId}
                onValueChange={setUserId}
                disabled={isSaving || isLoadingUsers}
              >
                <SelectTrigger id="td-account">
                  <SelectValue
                    placeholder={
                      isLoadingUsers ? "Loading accounts…" : "No linked account"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>No linked account</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.displayName} — {user.username} ({user.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <FieldError>{error}</FieldError>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="animate-spin" />}
              Create technician
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
