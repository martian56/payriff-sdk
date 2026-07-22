import { isHeld, isSettled } from './enums'

export interface PayriffCallback {
  orderId: string
  status: string
  operationType: string
  amount: number
  currency: string
  transactionId: string | null
  cardUuid: string | null
  metadata: Record<string, unknown>
  customFields: Record<string, unknown>
  /** Funds are held by a pre-authorisation. Capture them with complete(). */
  authorized: boolean
  /** Whether the money actually moved. A held pre-authorisation does not count. */
  settled: boolean
  raw: Record<string, unknown>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Read a callback body. Payriff does not sign these, so treat the result as a hint
 * and confirm it with getOrder before you release anything.
 */
export function parseCallback(data: Record<string, unknown>): PayriffCallback {
  const source = isRecord(data.payload) ? data.payload : data

  const transactions = source.transactions
  const first = Array.isArray(transactions) && isRecord(transactions[0]) ? transactions[0] : {}
  const details = isRecord(first.cardDetails) ? first.cardDetails : {}

  const status = String(source.paymentStatus ?? source.orderStatus ?? '')
  const operationType = String(source.operationType ?? '')

  // Callbacks carry no transactionId; the identity is the transaction's own uuid.
  const transaction = source.transactionId ?? source.paymentId ?? first.uuid
  const cardUuid = source.cardUuid ?? details.uuid

  return {
    orderId: String(source.orderId ?? ''),
    status,
    operationType,
    amount: source.amount == null ? 0 : Number(source.amount),
    currency: String(source.currencyType ?? source.currency ?? ''),
    transactionId: transaction == null ? null : String(transaction),
    cardUuid: cardUuid == null ? null : String(cardUuid),
    metadata: isRecord(source.metadata) ? source.metadata : {},
    customFields: isRecord(source.customFields) ? source.customFields : {},
    authorized: isHeld(operationType, status),
    settled: isSettled(operationType, status),
    raw: data,
  }
}
