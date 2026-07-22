import { Operation } from './enums'
import type {
  Amount,
  AutoPayOptions,
  CreateInvoiceOptions,
  CreateOrderOptions,
  Defaults,
  RefundOptions,
  TransferOptions,
} from './types'

export interface Call {
  method: string
  path: string
  body?: Record<string, unknown>
}

export function money(value: Amount): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed)) throw new TypeError(`amount is not a number: ${String(value)}`)
  return Math.round((parsed + Number.EPSILON) * 100) / 100
}

export function pruned(body: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(body)) {
    if (value !== undefined && value !== null) result[key] = value
  }
  return result
}

export function createOrder(d: Defaults, options: CreateOrderOptions): Call {
  return {
    method: 'POST',
    path: '/api/v3/orders',
    body: pruned({
      amount: money(options.amount),
      language: options.language ?? d.language,
      currency: options.currency ?? d.currency,
      description: options.description,
      callbackUrl: options.callbackUrl ?? d.callbackUrl,
      cardSave: options.cardSave,
      operation: options.operation ?? Operation.PURCHASE,
      threeDS: options.threeDS,
    }),
  }
}

export function getOrder(orderId: string): Call {
  // The docs say POST. The API answers POST with 405 and only accepts GET.
  return { method: 'GET', path: `/api/v3/orders/${encodeURIComponent(orderId)}` }
}

export function refund(options: RefundOptions): Call {
  return {
    method: 'POST',
    path: '/api/v3/refund',
    body: pruned({
      amount: money(options.amount),
      orderId: options.orderId,
      refundReason: options.refundReason,
    }),
  }
}

export function complete(orderId: string, amount: Amount): Call {
  return {
    method: 'POST',
    path: '/api/v3/complete',
    body: { amount: money(amount), orderId },
  }
}

export function autoPay(d: Defaults, options: AutoPayOptions): Call {
  return {
    method: 'POST',
    path: '/api/v3/autoPay',
    body: pruned({
      cardUuid: options.cardUuid,
      amount: money(options.amount),
      currency: options.currency ?? d.currency,
      description: options.description,
      callbackUrl: options.callbackUrl ?? d.callbackUrl,
      operation: options.operation ?? Operation.PURCHASE,
      merchant: d.merchantId,
      orderId: options.orderId,
      sessionId: options.sessionId,
    }),
  }
}

export function transfer(d: Defaults, options: TransferOptions): Call {
  return {
    method: 'POST',
    path: '/api/v3/payout',
    body: pruned({
      merchant: options.merchant ?? d.merchantId,
      body: pruned({
        toMerchant: options.toMerchant,
        amount: money(options.amount),
        description: options.description,
      }),
    }),
  }
}

export function createInvoice(d: Defaults, options: CreateInvoiceOptions): Call {
  return {
    method: 'POST',
    path: '/api/v2/invoices',
    body: pruned({
      amount: money(options.amount),
      description: options.description,
      fullName: options.fullName,
      email: options.email,
      phoneNumber: options.phoneNumber,
      approveURL: options.approveUrl,
      cancelURL: options.cancelUrl,
      declineURL: options.declineUrl,
      currencyType: options.currency ?? d.currency,
      languageType: options.language ?? d.language,
      expireDate: options.expireDate,
      customMessage: options.customMessage,
      installmentPeriod: options.installmentPeriod,
      installmentProductType: options.installmentProductType,
      sendSms: options.sendSms,
      sendWhatsapp: options.sendWhatsapp,
      sendEmail: options.sendEmail,
      amountDynamic: options.amountDynamic,
      directPay: options.directPay,
      metadata: options.metadata,
      merchant: options.merchant ?? d.merchantId,
    }),
  }
}

export function getInvoice(d: Defaults, uuid: string, merchant?: string): Call {
  return {
    method: 'POST',
    path: '/api/v2/get-invoice',
    body: pruned({ merchant: merchant ?? d.merchantId, body: { uuid } }),
  }
}
