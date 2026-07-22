import { isHeld, isSettled, RESULT_CODES } from './enums'

function asString(value: unknown): string | undefined {
  return value === undefined || value === null ? undefined : String(value)
}

export class PayriffResponse {
  constructor(readonly raw: Record<string, unknown>) {}

  get code(): string | undefined {
    return asString(this.raw.code)
  }

  get codeName(): string | undefined {
    const code = this.code
    return code === undefined ? undefined : RESULT_CODES[code]
  }

  get message(): string | undefined {
    return asString(this.raw.message)
  }

  get internalMessage(): string | undefined {
    return asString(this.raw.internalMessage)
  }

  get responseId(): string | undefined {
    return asString(this.raw.responseId)
  }

  get ok(): boolean {
    return this.code === '00000'
  }

  /** Whatever came back under payload. Transfer answers with a bare string. */
  get payload(): unknown {
    return this.raw.payload
  }

  /** The payload as an object, empty when it was not one. */
  get data(): Record<string, unknown> {
    const value = this.raw.payload
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return value as Record<string, unknown>
    }
    return {}
  }

  get orderId(): string | undefined {
    return asString(this.data.orderId)
  }

  get sessionId(): string | undefined {
    return asString(this.data.sessionId)
  }

  get transactionId(): string | undefined {
    return asString(this.data.transactionId)
  }

  get paymentUrl(): string | undefined {
    return asString(this.data.paymentUrl)
  }

  /** The outcome of the payment. A 00000 code only means the call was accepted. */
  get paymentStatus(): string | undefined {
    return asString(this.data.paymentStatus)
  }

  get operationType(): string | undefined {
    return asString(this.data.operationType)
  }

  /** Funds are held by a pre-authorisation. Capture them with complete(). */
  get authorized(): boolean {
    return isHeld(this.operationType, this.paymentStatus)
  }

  /** Whether the money actually moved. A held pre-authorisation does not count. */
  get settled(): boolean {
    return isSettled(this.operationType, this.paymentStatus)
  }

  get transactions(): Record<string, unknown>[] {
    const value = this.data.transactions
    return Array.isArray(value) ? (value as Record<string, unknown>[]) : []
  }

  get<T = unknown>(key: string): T | undefined {
    return this.data[key] as T | undefined
  }
}
