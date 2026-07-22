import { SETTLED_PAYMENT_STATUSES } from './enums'

export interface PayriffCallback {
  orderId: string
  status: string
  amount: number
  currency: string
  transactionId: string | null
  cardUuid: string | null
  metadata: Record<string, unknown>
  settled: boolean
  raw: Record<string, unknown>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function firstCardUuid(source: Record<string, unknown>): string | null {
  if (source.cardUuid != null) return String(source.cardUuid)

  const transactions = source.transactions
  if (!Array.isArray(transactions) || transactions.length === 0) return null

  const first = transactions[0]
  if (!isRecord(first)) return null

  const details = first.cardDetails
  return isRecord(details) && details.uuid != null ? String(details.uuid) : null
}

/**
 * Read a callback body. Payriff does not sign these, so treat the result as a hint
 * and confirm it with getOrder before you release anything.
 */
export function parseCallback(data: Record<string, unknown>): PayriffCallback {
  const source = isRecord(data.payload) ? data.payload : data

  const status = String(source.paymentStatus ?? source.orderStatus ?? '')
  const transaction = source.transactionId ?? source.paymentId

  return {
    orderId: String(source.orderId ?? ''),
    status,
    amount: source.amount == null ? 0 : Number(source.amount),
    currency: String(source.currencyType ?? source.currency ?? ''),
    transactionId: transaction == null ? null : String(transaction),
    cardUuid: firstCardUuid(source),
    metadata: isRecord(source.metadata) ? source.metadata : {},
    settled: SETTLED_PAYMENT_STATUSES.has(status),
    raw: data,
  }
}
