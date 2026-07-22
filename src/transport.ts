import { RESULT_CODES, ResultCode } from './enums'
import { GatewayError, TransportError } from './errors'
import { PayriffResponse } from './response'

const OK_CODES: ReadonlySet<string> = new Set([ResultCode.SUCCESS, ResultCode.WARNING])

function refusal(body: Record<string, unknown>, code: string): GatewayError {
  const message = body.message == null ? RESULT_CODES[code] : String(body.message)
  return new GatewayError(message ?? `request refused with code ${code}`, {
    code,
    internalMessage: body.internalMessage == null ? undefined : String(body.internalMessage),
    responseId: body.responseId == null ? undefined : String(body.responseId),
    raw: body,
  })
}

export function parse(statusCode: number, body: unknown): PayriffResponse {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new TransportError(`unexpected response body: ${JSON.stringify(body)}`, statusCode)
  }

  const record = body as Record<string, unknown>
  const code = record.code == null ? undefined : String(record.code)

  if (code !== undefined && !OK_CODES.has(code)) throw refusal(record, code)

  // Payriff sends 01000 both as a real warning on a 2xx and as a refusal on a 4xx,
  // so the status decides. An envelope with a code is the gateway talking, not the wire.
  if (statusCode >= 400) {
    if (code !== undefined) throw refusal(record, code)
    const detail = record.message ?? record.detail ?? `HTTP ${statusCode}`
    throw new TransportError(String(detail), statusCode)
  }

  return new PayriffResponse(record)
}
