import { BaseUrl } from "@/services/baseUrl"

// ByUserId is intentionally NOT sent: the API resolves the acting user from the
// bearer token, so the frontend never needs to know or forward it.

function getAuthHeaders(includeJson = false): HeadersInit {
  const token = localStorage.getItem("token")

  return {
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
    authorization: `Bearer ${token}`,
  }
}

async function getErrorMessage(res: Response): Promise<string | null> {
  try {
    const body = await res.json()

    if (typeof body === "string" && body.trim()) {
      return body
    }

    if (body && typeof body === "object") {
      const errors = (body as { errors?: Record<string, unknown> }).errors

      if (errors && typeof errors === "object") {
        for (const value of Object.values(errors)) {
          if (!Array.isArray(value)) continue

          const firstMessage = value.find((item) => typeof item === "string")

          if (typeof firstMessage === "string" && firstMessage.trim()) {
            return firstMessage
          }
        }
      }

      const message =
        (body as { detail?: unknown }).detail ??
        (body as { title?: unknown }).title ??
        (body as { message?: unknown }).message

      if (typeof message === "string" && message.trim()) {
        return message
      }
    }
  } catch {
    // The response has no JSON body.
  }

  return null
}

async function handleError(res: Response): Promise<never> {
  if (res.status === 401) {
    window.location.assign("/login")
  }

  if (res.status === 403) {
    window.location.assign("/unauthorized")
  }

  const message = await getErrorMessage(res)

  if (message) {
    throw new Error(message)
  }

  switch (res.status) {
    case 400:
      throw new Error("Bad request. Please check your request and try again.")
    case 404:
      throw new Error("Repair ticket not found.")
    case 409:
      throw new Error("This action conflicts with the ticket's current state.")
    case 500:
      throw new Error("Internal server error. Please try again later.")
    case 503:
      throw new Error("Service unavailable. Please try again later.")
    case 504:
      throw new Error("Gateway timeout. Please try again later.")
    default:
      throw new Error(`HTTP Error: ${res.status}`)
  }
}

//#region Reads

// All tickets, latest first (Owner only).
export async function GetTickets(): Promise<RepairTicketSummary[]> {
  const res = await fetch(`${BaseUrl}/tickets`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

// Full ticket card: root + children + computed totals.
export async function GetTicketById(id: string): Promise<RepairTicket | null> {
  const res = await fetch(`${BaseUrl}/tickets/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (res.status === 404) {
    return null
  }

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

// By the readable ticket number (FD-000123).
export async function GetTicketByNumber(
  ticketNumber: number
): Promise<RepairTicket | null> {
  const res = await fetch(`${BaseUrl}/tickets/by-number/${ticketNumber}`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (res.status === 404) {
    return null
  }

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

// Tickets of one customer.
export async function GetTicketsByCustomer(
  customerId: string
): Promise<RepairTicketSummary[]> {
  const res = await fetch(`${BaseUrl}/tickets/by-customer/${customerId}`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

export async function GetTicketQuotes(ticketId: string): Promise<TicketQuote[]> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/quotes`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

export async function GetTicketPayments(
  ticketId: string
): Promise<TicketPayment[]> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/payments`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

export async function GetTicketNotes(ticketId: string): Promise<TicketNote[]> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/notes`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

export async function GetTicketHistory(
  ticketId: string
): Promise<TicketStatusHistory[]> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/history`, {
    method: "GET",
    headers: getAuthHeaders(),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

//#endregion

//#region Lifecycle

// Opens a ticket (state Received). Returns the full created ticket.
export async function OpenTicket(
  input: OpenTicketInput
): Promise<RepairTicket> {
  const res = await fetch(`${BaseUrl}/tickets`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

// Single entry point for every state change (the domain enforces the rules).
export async function TransitionTicket(
  id: string,
  targetState: RepairTicketState,
  options?: { warrantyDays?: number | null; allowOutstandingBalance?: boolean }
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${id}/transitions`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify({
      targetState,
      warrantyDays: options?.warrantyDays ?? null,
      allowOutstandingBalance: options?.allowOutstandingBalance ?? false,
    }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

//#endregion

//#region Quotes

export async function SubmitTicketQuote(
  ticketId: string,
  amountInCents: number,
  reason: string
): Promise<TicketQuote> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/quotes`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ amountInCents, reason }),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

export async function ApproveTicketQuote(
  ticketId: string,
  quoteId: string
): Promise<void> {
  const res = await fetch(
    `${BaseUrl}/tickets/${ticketId}/quotes/${quoteId}/approve`,
    {
      method: "POST",
      headers: getAuthHeaders(true),
      body: JSON.stringify({}),
    }
  )

  if (!res.ok) {
    await handleError(res)
  }
}

export async function RejectTicketQuote(
  ticketId: string,
  quoteId: string,
  rejectReason: string | null
): Promise<void> {
  const res = await fetch(
    `${BaseUrl}/tickets/${ticketId}/quotes/${quoteId}/reject`,
    {
      method: "POST",
      headers: getAuthHeaders(true),
      body: JSON.stringify({ rejectReason }),
    }
  )

  if (!res.ok) {
    await handleError(res)
  }
}

//#endregion

//#region Payments

export async function AddTicketPayment(
  ticketId: string,
  amountInCents: number
): Promise<TicketPayment> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/payments`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ amountInCents }),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

export async function AddTicketPaymentReversal(
  ticketId: string,
  originalPaymentId: string,
  amountInCents: number
): Promise<TicketPayment> {
  const res = await fetch(
    `${BaseUrl}/tickets/${ticketId}/payments/${originalPaymentId}/reversals`,
    {
      method: "POST",
      headers: getAuthHeaders(true),
      body: JSON.stringify({ amountInCents }),
    }
  )

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

//#endregion

//#region Notes

export async function AddTicketNote(
  ticketId: string,
  content: string
): Promise<TicketNote> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/notes`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ content }),
  })

  if (!res.ok) {
    await handleError(res)
  }

  return res.json()
}

//#endregion

//#region Field updates

export async function UpdateTicketDiagnosis(
  ticketId: string,
  diagnosis: string
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/diagnosis`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ diagnosis }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

export async function UpdateTicketReportedIssue(
  ticketId: string,
  reportedIssue: string
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/reported-issue`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ reportedIssue }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

export async function SetTicketInspectionFee(
  ticketId: string,
  feeInCents: number | null
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/inspection-fee`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ feeInCents }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

export async function SetTicketExpectedDelivery(
  ticketId: string,
  expectedDeliveryAtUtc: string | null
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/expected-delivery`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ expectedDeliveryAtUtc }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

export async function SetTicketReceptionCondition(
  ticketId: string,
  physicalStatus: string,
  defectDescription: string
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/reception-condition`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ physicalStatus, defectDescription }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

// Assigns or clears (null) the technician user on the ticket.
export async function AssignTicketTechnician(
  ticketId: string,
  technicianUserId: string | null
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/technician`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ technicianUserId }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

//#endregion

//#region Accessories

export async function AddTicketAccessory(
  ticketId: string,
  accessoryName: string,
  description?: string | null
): Promise<void> {
  const res = await fetch(`${BaseUrl}/tickets/${ticketId}/accessories`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify({ accessoryName, description: description ?? null }),
  })

  if (!res.ok) {
    await handleError(res)
  }
}

export async function RemoveTicketAccessory(
  ticketId: string,
  accessoryName: string
): Promise<void> {
  const res = await fetch(
    `${BaseUrl}/tickets/${ticketId}/accessories/${encodeURIComponent(accessoryName)}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  )

  if (!res.ok) {
    await handleError(res)
  }
}

//#endregion
