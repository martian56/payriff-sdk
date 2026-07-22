import * as ep from './endpoints'
import { Currency, Language, Operation } from './enums'
import { TransportError } from './errors'
import type { PayriffResponse } from './response'
import { parse } from './transport'
import type {
  Amount,
  AutoPayOptions,
  ClientOptions,
  CreateInvoiceOptions,
  CreateOrderOptions,
  Defaults,
  Fetch,
  RefundOptions,
  ReserveOptions,
  SaveCardOptions,
  TransferOptions,
} from './types'

export const PRODUCTION_URL = 'https://api.payriff.com'

export const CARD_SAVE_AMOUNT = 0.01
export const CARD_SAVE_REFUND_REASON = 'Refund for card save operation'

export class PayriffClient {
  readonly secretKey: string
  readonly merchantId?: string
  readonly baseUrl: string
  readonly currency: string
  readonly language: string
  readonly callbackUrl?: string

  private readonly timeout: number
  private readonly fetchImpl: Fetch

  constructor(options: ClientOptions) {
    if (!options.secretKey) throw new TypeError('secretKey is required')

    this.secretKey = options.secretKey
    this.merchantId = options.merchantId
    this.baseUrl = (options.baseUrl ?? PRODUCTION_URL).replace(/\/+$/, '')
    this.currency = options.currency ?? Currency.AZN
    this.language = options.language ?? Language.EN
    this.callbackUrl = options.callbackUrl
    this.timeout = options.timeout ?? 30_000
    this.fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init))
  }

  static fromEnv(overrides: Partial<ClientOptions> = {}): PayriffClient {
    const secretKey = process.env.PAYRIFF_SECRET_KEY
    if (!secretKey) throw new Error('PAYRIFF_SECRET_KEY is not set')

    return new PayriffClient({
      secretKey,
      merchantId: process.env.PAYRIFF_MERCHANT_ID,
      baseUrl: process.env.PAYRIFF_BASE_URL ?? PRODUCTION_URL,
      callbackUrl: process.env.PAYRIFF_CALLBACK_URL,
      ...overrides,
    })
  }

  private get defaults(): Defaults {
    return {
      merchantId: this.merchantId,
      currency: this.currency,
      language: this.language,
      callbackUrl: this.callbackUrl,
    }
  }

  /** Call any endpoint directly, for anything this client does not type yet. */
  async request(
    method: string,
    path: string,
    body?: Record<string, unknown>,
  ): Promise<PayriffResponse> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeout)

    let response: Response
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers: { Authorization: this.secretKey, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      })
    } catch (error) {
      throw new TransportError(error instanceof Error ? error.message : String(error))
    } finally {
      clearTimeout(timer)
    }

    const text = await response.text()
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new TransportError(`response was not JSON: ${text.slice(0, 200)}`, response.status)
    }

    return parse(response.status, parsed)
  }

  private async call(call: ep.Call): Promise<PayriffResponse> {
    return this.request(call.method, call.path, call.body)
  }

  /** Create an order and get the hosted payment URL to send the customer to. */
  async createOrder(options: CreateOrderOptions): Promise<PayriffResponse> {
    return this.call(ep.createOrder(this.defaults, options))
  }

  /** Hold funds on the card without charging. Capture within 30 days or it releases. */
  async reserve(options: ReserveOptions): Promise<PayriffResponse> {
    return this.createOrder({ ...options, operation: Operation.PRE_AUTH })
  }

  /**
   * Start the card save flow.
   *
   * This charges 0.01 AZN to verify the card. Once the customer completes it, you must hand
   * the order id to refundCardSave. Payriff treats the refund as part of the flow, not an
   * optional cleanup.
   */
  async saveCard(options: SaveCardOptions = {}): Promise<PayriffResponse> {
    return this.createOrder({
      amount: options.amount ?? CARD_SAVE_AMOUNT,
      description: options.description ?? 'CardSave process',
      callbackUrl: options.callbackUrl,
      language: options.language,
      currency: Currency.AZN,
      cardSave: true,
      operation: Operation.PURCHASE,
    })
  }

  /** Return the verification charge. Required to finish the card save flow. */
  async refundCardSave(
    orderId: string,
    amount: Amount = CARD_SAVE_AMOUNT,
  ): Promise<PayriffResponse> {
    return this.refund({ orderId, amount, refundReason: CARD_SAVE_REFUND_REASON })
  }

  /** Look up an order. This is how you confirm a callback you cannot verify. */
  async getOrder(orderId: string): Promise<PayriffResponse> {
    return this.call(ep.getOrder(orderId))
  }

  /** Refund a paid order, in full or in part. */
  async refund(options: RefundOptions): Promise<PayriffResponse> {
    return this.call(ep.refund(options))
  }

  /** Capture a reserved amount. Capturing less releases the rest. */
  async complete(orderId: string, amount: Amount): Promise<PayriffResponse> {
    return this.call(ep.complete(orderId, amount))
  }

  /**
   * Charge a saved card.
   *
   * A 00000 code means the call was accepted, not that the money moved. Read paymentStatus,
   * or settled, for the outcome.
   */
  async autoPay(options: AutoPayOptions): Promise<PayriffResponse> {
    return this.call(ep.autoPay(this.defaults, options))
  }

  /** Move money from your Payriff wallet to another merchant's wallet. */
  async transfer(options: TransferOptions): Promise<PayriffResponse> {
    return this.call(ep.transfer(this.defaults, options))
  }

  /** Create a payment link. metadata comes back to you in the callback. */
  async createInvoice(options: CreateInvoiceOptions): Promise<PayriffResponse> {
    return this.call(ep.createInvoice(this.defaults, options))
  }

  /** Look up an invoice by its invoiceUuid. */
  async getInvoice(uuid: string, merchant?: string): Promise<PayriffResponse> {
    return this.call(ep.getInvoice(this.defaults, uuid, merchant))
  }
}
