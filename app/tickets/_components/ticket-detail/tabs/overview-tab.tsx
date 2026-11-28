"use client"

import { useCallback, useState } from "react"

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { EntityPicker } from "@/components/dialogs/entity-picker"
import type { PickerOption } from "@/components/dialogs/entity-picker"
import { GetActiveTechnicians } from "@/services/Technicians/technicianServices"
import {
  AssignTicketTechnician,
  SetTicketExpectedDelivery,
  SetTicketInspectionFee,
  SetTicketReceptionCondition,
  UpdateTicketDiagnosis,
  UpdateTicketReportedIssue,
} from "@/services/RepairTickets/repairTicketServices"
import {
  centsToAmountInput,
  formatDateTime,
  localInputToUtc,
  parseAmountToCents,
  utcToLocalInput,
} from "@/lib/tickets"

import { Block, Detail, EditableField } from "../ui"
import type { TicketPanelProps } from "../use-ticket-detail"

export function TicketOverviewTab({
  ticket,
  closed,
  busy,
  pending,
  run,
}: TicketPanelProps) {
  const locked = closed || busy
  const [technician, setTechnician] = useState<PickerOption | null>(null)

  const loadTechnicians = useCallback(
    async (_term: string, signal: AbortSignal): Promise<PickerOption[]> => {
      const data = await GetActiveTechnicians()

      if (signal.aborted) return []

      // The API stores a technician *user* id on the ticket, so only
      // technicians linked to a system account can be assigned.
      return data
        .filter((item) => item.userId)
        .map((item) => ({
          id: item.userId as string,
          label: item.fullName,
          sublabel: item.phoneNumber,
        }))
    },
    []
  )

  const assignTechnician = (id: string | null, option: PickerOption) => {
    setTechnician(id ? option : null)
    run("technician", () => AssignTicketTechnician(ticket.id, id))
  }

  //#region saves (return a message to reject, nothing to accept)

  const saveReportedIssue = (value: string) => {
    const text = value.trim()
    if (!text) return "The reported issue can't be empty."
    run("reported-issue", () => UpdateTicketReportedIssue(ticket.id, text))
  }

  const saveDiagnosis = (value: string) => {
    const text = value.trim()
    if (!text) return "The diagnosis can't be empty."
    run("diagnosis", () => UpdateTicketDiagnosis(ticket.id, text))
  }

  // The API saves both condition fields together, so each field sends the
  // other one's saved value.
  const savePhysicalStatus = (value: string) => {
    const text = value.trim()
    if (!text) return "Describe the physical condition."
    run("physical", () =>
      SetTicketReceptionCondition(
        ticket.id,
        text,
        ticket.receptionCondition.defectDescription
      )
    )
  }

  const saveDefect = (value: string) => {
    const text = value.trim()
    if (!text) return "Describe the defect."
    run("defect", () =>
      SetTicketReceptionCondition(
        ticket.id,
        ticket.receptionCondition.physicalStatus,
        text
      )
    )
  }

  const saveInspectionFee = (value: string) => {
    let cents: number | null = null

    if (value.trim()) {
      cents = parseAmountToCents(value)
      if (cents === null || cents < 0) return "Enter 0 or more."
    }

    run("inspection-fee", () => SetTicketInspectionFee(ticket.id, cents))
  }

  const saveExpectedDelivery = (value: string) => {
    run("expected-delivery", () =>
      SetTicketExpectedDelivery(ticket.id, localInputToUtc(value))
    )
  }

  //#endregion

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Detail label="Phone">
          <bdi dir="ltr">{ticket.customerPhoneNumber}</bdi>
        </Detail>
        <Detail label="Serial">
          {ticket.deviceSerialNumber ? (
            <bdi dir="ltr">{ticket.deviceSerialNumber}</bdi>
          ) : (
            "—"
          )}
        </Detail>
        <Detail label="Opened">{formatDateTime(ticket.createdAtUtc)}</Detail>
        <Detail label="Warranty">
          {ticket.warrantyDays ? `${ticket.warrantyDays} days` : "—"}
        </Detail>
      </dl>

      <Block title="Problem">
        <EditableField
          id="td-issue"
          label="Reported issue"
          kind="textarea"
          value={ticket.reportedIssue}
          disabled={locked}
          saving={pending === "reported-issue"}
          onSave={saveReportedIssue}
        />

        <EditableField
          id="td-diagnosis"
          label="Diagnosis"
          kind="textarea"
          placeholder="Technician findings"
          value={ticket.diagnosis ?? ""}
          disabled={locked}
          saving={pending === "diagnosis"}
          onSave={saveDiagnosis}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <EditableField
            id="td-physical"
            label="Physical condition"
            value={ticket.receptionCondition.physicalStatus}
            disabled={locked}
            saving={pending === "physical"}
            onSave={savePhysicalStatus}
          />

          <EditableField
            id="td-defect"
            label="Defect"
            value={ticket.receptionCondition.defectDescription}
            disabled={locked}
            saving={pending === "defect"}
            onSave={saveDefect}
          />
        </div>
      </Block>

      <Block title="Assignment and fees">
        <Field>
          <FieldLabel>Technician</FieldLabel>
          <EntityPicker
            value={technician?.id ?? ticket.assignedTechnicianId}
            onChange={assignTechnician}
            loadOptions={loadTechnicians}
            selectedOption={technician}
            placeholder="Unassigned"
            searchPlaceholder="Search technicians…"
            emptyText="No assignable technicians."
            disabled={locked}
          />
          <FieldDescription>
            Only technicians linked to a system account appear here.
          </FieldDescription>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <EditableField
            id="td-fee"
            label="Inspection fee"
            kind="money"
            placeholder="None"
            value={centsToAmountInput(ticket.inspectionFeeInCents)}
            disabled={locked}
            saving={pending === "inspection-fee"}
            onSave={saveInspectionFee}
          />

          <EditableField
            id="td-expected"
            label="Expected delivery"
            kind="datetime"
            value={utcToLocalInput(ticket.expectedDeliveryAtUtc)}
            disabled={locked}
            saving={pending === "expected-delivery"}
            onSave={saveExpectedDelivery}
          />
        </div>
      </Block>
    </div>
  )
}
