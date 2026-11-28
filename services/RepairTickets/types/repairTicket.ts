// Enum values arrive as strings (the API uses JsonStringEnumConverter).
type RepairTicketState =
  | "Received"
  | "AwaitingApproval"
  | "InRepair"
  | "Ready"
  | "Delivered"
  | "Rejected"
  | "Cancelled"

type RepairQuoteStatus = "Pending" | "Approved" | "Rejected" | "Superseded"

type RepairPaymentType = "Payment" | "Reversal"

// Row for the tickets list screen.
type RepairTicketSummary = {
  id: string
  ticketNumber: number
  ticketNumberDisplay: string
  ticketState: RepairTicketState
  createdAtUtc: string
  expectedDeliveryAtUtc: string | null
  customerId: string
  customerName: string
  customerPhoneNumber: string
  deviceId: string
  deviceModel: string
  dueAmountInCents: number
  totalPaidInCents: number
  remainingAmountInCents: number
}

type TicketReceptionCondition = {
  physicalStatus: string
  defectDescription: string
}

type TicketAccessory = {
  name: string
  description: string
}

type TicketQuote = {
  id: string
  repairTicketId: string
  versionNumber: number
  amountInCents: number
  reason: string
  status: RepairQuoteStatus
  createdAtUtc: string
  actionAtUtc: string | null
  actionByUserId: string | null
  rejectReason: string | null
}

type TicketPayment = {
  id: string
  repairTicketId: string
  type: RepairPaymentType
  amountInCents: number
  originalPaymentId: string | null
  createdByUserId: string
  createdAtUtc: string
}

type TicketNote = {
  id: string
  repairTicketId: string
  content: string
  createdByUserId: string
  createdAtUtc: string
}

type TicketStatusHistory = {
  id: string
  repairTicketId: string
  fromState: RepairTicketState | null
  toState: RepairTicketState
  changedByUserId: string
  changedAtUtc: string
}

// Full aggregate view: root + children + computed totals.
type RepairTicket = {
  id: string
  ticketNumber: number
  ticketNumberDisplay: string
  ticketState: RepairTicketState
  createdAtUtc: string
  expectedDeliveryAtUtc: string | null
  customerId: string
  customerName: string
  customerPhoneNumber: string
  deviceId: string
  deviceModel: string
  deviceSerialNumber: string | null
  reportedIssue: string
  receptionCondition: TicketReceptionCondition
  accessories: TicketAccessory[]
  inspectionFeeInCents: number | null
  diagnosis: string | null
  assignedTechnicianId: string | null
  warrantyDays: number | null
  warrantyStartDateUtc: string | null
  dueAmountInCents: number
  totalPaidInCents: number
  remainingAmountInCents: number
  quotes: TicketQuote[]
  payments: TicketPayment[]
  notes: TicketNote[]
  statusHistory: TicketStatusHistory[]
}

type OpenTicketInput = {
  customerId: string
  deviceId: string
  reportedIssue: string
  physicalStatus: string
  defectDescription: string
  accessories?: TicketAccessory[]
  expectedDeliveryAtUtc?: string | null
  inspectionFeeInCents?: number | null
}
