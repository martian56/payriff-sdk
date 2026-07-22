import type { Currency, InstallmentProduct, Language, Operation } from './enums'

export type Amount = number | string

export type Fetch = (input: string, init: RequestInit) => Promise<Response>

export interface ClientOptions {
  secretKey: string
  merchantId?: string
  baseUrl?: string
  currency?: Currency | string
  language?: Language | string
  callbackUrl?: string
  timeout?: number
  fetch?: Fetch
}

export interface Defaults {
  merchantId?: string
  currency: string
  language: string
  callbackUrl?: string
}

export interface CreateOrderOptions {
  amount: Amount
  description: string
  callbackUrl?: string
  currency?: Currency | string
  language?: Language | string
  cardSave?: boolean
  operation?: Operation
  threeDS?: boolean
}

export type ReserveOptions = Omit<CreateOrderOptions, 'operation'>

export interface SaveCardOptions {
  description?: string
  callbackUrl?: string
  language?: Language | string
  amount?: Amount
}

export interface RefundOptions {
  orderId: string
  amount: Amount
  refundReason?: string
}

export interface AutoPayOptions {
  cardUuid: string
  amount: Amount
  description: string
  callbackUrl?: string
  currency?: Currency | string
  operation?: Operation
  orderId?: string
  sessionId?: string
}

export interface TransferOptions {
  toMerchant: string
  amount: Amount
  description?: string
  merchant?: string
}

export interface CreateInvoiceOptions {
  amount: Amount
  description: string
  fullName?: string
  email?: string
  phoneNumber?: string
  approveUrl?: string
  cancelUrl?: string
  declineUrl?: string
  currency?: Currency | string
  language?: Language | string
  expireDate?: string
  customMessage?: string
  installmentPeriod?: number
  installmentProductType?: InstallmentProduct | string
  sendSms?: boolean
  sendWhatsapp?: boolean
  sendEmail?: boolean
  amountDynamic?: boolean
  directPay?: boolean
  metadata?: Record<string, unknown>
  merchant?: string
}
