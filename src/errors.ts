export class PayriffError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PayriffError'
  }
}

export class TransportError extends PayriffError {
  readonly statusCode?: number

  constructor(message: string, statusCode?: number) {
    super(message)
    this.name = 'TransportError'
    this.statusCode = statusCode
  }
}

export class GatewayError extends PayriffError {
  readonly code?: string
  readonly internalMessage?: string
  readonly responseId?: string
  readonly raw: Record<string, unknown>

  constructor(
    message: string,
    options: {
      code?: string
      internalMessage?: string
      responseId?: string
      raw?: Record<string, unknown>
    } = {},
  ) {
    super(message)
    this.name = 'GatewayError'
    this.code = options.code
    this.internalMessage = options.internalMessage
    this.responseId = options.responseId
    this.raw = options.raw ?? {}
  }
}
