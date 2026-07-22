export const Operation = {
  PURCHASE: 'PURCHASE',
  PRE_AUTH: 'PRE_AUTH',
  COMPLETE: 'COMPLETE',
  REFUND: 'REFUND',
  REVERSE: 'REVERSE',
} as const

export type Operation = (typeof Operation)[keyof typeof Operation]

export const Language = {
  AZ: 'AZ',
  EN: 'EN',
  RU: 'RU',
  AR: 'AR',
} as const

export type Language = (typeof Language)[keyof typeof Language]

export const Currency = {
  AZN: 'AZN',
  USD: 'USD',
  EUR: 'EUR',
  PKR: 'PKR',
  AED: 'AED',
  SAR: 'SAR',
} as const

export type Currency = (typeof Currency)[keyof typeof Currency]

export const CURRENCY_NUMERIC: Record<Currency, number> = {
  AZN: 944,
  USD: 840,
  EUR: 978,
  PKR: 586,
  AED: 784,
  SAR: 682,
}

export const PaymentType = {
  ONETIME: 'ONETIME',
  DAILY: 'DAILY',
  WEEKLY: 'WEEKLY',
  MONTHLY: 'MONTHLY',
  ANNUALLY: 'ANNUALLY',
} as const

export type PaymentType = (typeof PaymentType)[keyof typeof PaymentType]

export const InstallmentProduct = {
  BIRKART: 'BIRKART',
  ALBALI: 'ALBALI',
  BOLKART: 'BOLKART',
  TAMKART: 'TAMKART',
} as const

export type InstallmentProduct = (typeof InstallmentProduct)[keyof typeof InstallmentProduct]

export const InvoiceStatus = {
  PENDING: 'PENDING',
  ERROR: 'ERROR',
  EXPIRED: 'EXPIRED',
  PARTIAL: 'PARTIAL',
  COMPLETE: 'COMPLETE',
  CASH: 'CASH',
} as const

export type InvoiceStatus = (typeof InvoiceStatus)[keyof typeof InvoiceStatus]

export const PaymentStatus = {
  CREATED: 'CREATED',
  APPROVED: 'APPROVED',
  CANCELED: 'CANCELED',
  DECLINED: 'DECLINED',
  REFUNDED: 'REFUNDED',
  PREAUTH_APPROVED: 'PREAUTH_APPROVED',
  EXPIRED: 'EXPIRED',
  REVERSE: 'REVERSE',
  PARTIAL_REFUND: 'PARTIAL_REFUND',
  PARTIAL: 'PARTIAL',
  ACCEPTED: 'ACCEPTED',
  REFUND_IN_PROGRESS: 'REFUND_IN_PROGRESS',
  CASH: 'CASH',
  PENDING: 'PENDING',
  PREAUTH_EXPIRED: 'PREAUTH_EXPIRED',

  PAID: 'PAID',
  COMPLETED: 'COMPLETED',
} as const

export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus]

export const PAYMENT_STATUS_CODES = {
  CREATED: 0,
  APPROVED: 1,
  CANCELED: 2,
  DECLINED: 3,
  REFUNDED: 4,
  PREAUTH_APPROVED: 5,
  EXPIRED: 6,
  REVERSE: 7,
  PARTIAL_REFUND: 8,
  PARTIAL: 9,
  ACCEPTED: 10,
  REFUND_IN_PROGRESS: 11,
  CASH: 12,
  PENDING: 13,
  PREAUTH_EXPIRED: 14,
} as const

export const SETTLED_PAYMENT_STATUSES: ReadonlySet<string> = new Set([
  PaymentStatus.APPROVED,
  PaymentStatus.PREAUTH_APPROVED,
  PaymentStatus.PAID,
  PaymentStatus.COMPLETED,
  PaymentStatus.ACCEPTED,
])

/** A pre-authorisation reports APPROVED for a hold, the same word a sale uses. */
export function isHeld(operationType: string | undefined, status: string | undefined): boolean {
  return operationType === Operation.PRE_AUTH && status === PaymentStatus.APPROVED
}

export function isSettled(operationType: string | undefined, status: string | undefined): boolean {
  if (!status || !SETTLED_PAYMENT_STATUSES.has(status)) return false
  return !isHeld(operationType, status)
}

export const ResultCode = {
  SUCCESS: '00000',
  WARNING: '01000',
  ERROR: '15000',
  INVALID_PARAMETERS: '15400',
  UNAUTHORIZED: '14010',
  TOKEN_NOT_PRESENT: '14013',
  INVALID_TOKEN: '14014',
  INVALID_ORIGIN: '14015',
  CHECKING: '666',
} as const

export type ResultCode = (typeof ResultCode)[keyof typeof ResultCode]

export const RESULT_CODES: Record<string, string> = {
  '00000': 'SUCCESS',
  '01000': 'WARNING',
  '15000': 'ERROR',
  '15400': 'INVALID_PARAMETERS',
  '14010': 'UNAUTHORIZED',
  '14013': 'TOKEN_NOT_PRESENT',
  '14014': 'INVALID_TOKEN',
  '14015': 'INVALID_ORIGIN',
  '666': 'CHECKING',
}

export const GatewayResult = {
  SUCCESS: '00',
  APPROVED: 'APPROVED',
  PREAUTH_APPROVED: 'PREAUTH-APPROVED',
} as const

export type GatewayResult = (typeof GatewayResult)[keyof typeof GatewayResult]
