import { describe, expect, it } from 'vitest'
import { GatewayError, PayriffClient, TransportError } from '../src/index'

const SECRET = 'test-secret-key'

interface Seen {
  method?: string
  path?: string
  auth?: string
  body?: Record<string, unknown> | null
}

function ok(payload: Record<string, unknown> = {}) {
  return {
    code: '00000',
    message: 'Operation performed successfully',
    route: 'dashboard/main',
    internalMessage: null,
    responseId: 'abc123',
    payload,
  }
}

function recording(body: unknown, status = 200) {
  const seen: Seen = {}

  const client = new PayriffClient({
    secretKey: SECRET,
    baseUrl: 'https://api.payriff.test',
    fetch: async (input, init) => {
      const headers = init.headers as Record<string, string>
      seen.method = init.method
      seen.path = new URL(input).pathname
      seen.auth = headers.Authorization
      seen.body = init.body === undefined ? null : JSON.parse(init.body as string)
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      })
    },
  })

  return { client, seen }
}

describe('requests', () => {
  it('sends the secret in the Authorization header with no prefix', async () => {
    const { client, seen } = recording(ok())
    await client.createOrder({ amount: 10, description: 'test' })
    expect(seen.auth).toBe(SECRET)
  })

  it('posts the documented create order body', async () => {
    const { client, seen } = recording(
      ok({ orderId: 'o1', paymentUrl: 'https://pay.payriff.com/r/x' }),
    )
    const result = await client.createOrder({
      amount: 178.05,
      description: 'Payout processing fee',
      callbackUrl: 'https://m.az/cb',
      cardSave: true,
    })

    expect(seen.method).toBe('POST')
    expect(seen.path).toBe('/api/v3/orders')
    expect(seen.body).toEqual({
      amount: 178.05,
      language: 'EN',
      currency: 'AZN',
      description: 'Payout processing fee',
      callbackUrl: 'https://m.az/cb',
      cardSave: true,
      operation: 'PURCHASE',
    })
    expect(result.ok).toBe(true)
    expect(result.orderId).toBe('o1')
    expect(result.paymentUrl).toBe('https://pay.payriff.com/r/x')
  })

  it('rounds amounts to two places and sends them as numbers', async () => {
    const { client, seen } = recording(ok())
    await client.createOrder({ amount: '10.005', description: 'rounding' })
    expect(seen.body?.amount).toBe(10.01)
    expect(typeof seen.body?.amount).toBe('number')
  })

  it('drops optionals that were never set', async () => {
    const { client, seen } = recording(ok())
    await client.createOrder({ amount: 1, description: 'minimal' })
    expect(seen.body).not.toHaveProperty('cardSave')
    expect(seen.body).not.toHaveProperty('callbackUrl')
    expect(seen.body).not.toHaveProperty('threeDS')
  })

  it('rejects an amount that is not a number', async () => {
    const { client } = recording(ok())
    await expect(client.createOrder({ amount: 'ten', description: 'bad' })).rejects.toThrow(
      TypeError,
    )
  })

  it('reserves with PRE_AUTH and can ask for 3DS', async () => {
    const { client, seen } = recording(ok())
    await client.reserve({ amount: 0.1, description: 'Testing Pre-Authorization', threeDS: true })
    expect(seen.body?.operation).toBe('PRE_AUTH')
    expect(seen.body?.threeDS).toBe(true)
  })

  // The docs say POST, but the live API answers POST with 405 and wants GET.
  it('gets the order path', async () => {
    const { client, seen } = recording(ok({ orderId: 'o9' }))
    await client.getOrder('o9')
    expect(seen.method).toBe('GET')
    expect(seen.path).toBe('/api/v3/orders/o9')
    expect(seen.body).toBeNull()
  })

  it('builds the refund and complete bodies', async () => {
    const { client, seen } = recording(ok())
    await client.refund({ orderId: 'o1', amount: 601, refundReason: 'Refund' })
    expect(seen.path).toBe('/api/v3/refund')
    expect(seen.body).toEqual({ amount: 601, orderId: 'o1', refundReason: 'Refund' })

    await client.complete('o2', 100)
    expect(seen.path).toBe('/api/v3/complete')
    expect(seen.body).toEqual({ amount: 100, orderId: 'o2' })
  })

  it('charges a saved card through autoPay', async () => {
    const { client, seen } = recording(ok())
    await client.autoPay({ cardUuid: 'card-uuid', amount: 0.01, description: 'repeat charge' })
    expect(seen.path).toBe('/api/v3/autoPay')
    expect(seen.body?.cardUuid).toBe('card-uuid')
    expect(seen.body?.operation).toBe('PURCHASE')
  })

  it('nests the transfer body under merchant', async () => {
    const { client, seen } = recording({
      code: '00000',
      message: 'Operation performed successfully',
      payload: 'APPROVED',
    })
    const result = await client.transfer({
      toMerchant: 'ES192837',
      amount: 5,
      description: 'transfer',
      merchant: 'ES1000010',
    })

    expect(seen.path).toBe('/api/v3/payout')
    expect(seen.body).toEqual({
      merchant: 'ES1000010',
      body: { toMerchant: 'ES192837', amount: 5, description: 'transfer' },
    })
    expect(result.payload).toBe('APPROVED')
    expect(result.data).toEqual({})
  })

  it('maps invoice options to the documented field names', async () => {
    const { client, seen } = recording(ok({ invoiceUuid: 'inv-1' }))
    await client.createInvoice({
      amount: 10.25,
      description: 'Invoice #4587 payment',
      fullName: 'John Doe',
      email: 'john.doe@mail.az',
      phoneNumber: '+994501112233',
      approveUrl: 'https://example.az/payment/success',
      cancelUrl: 'https://example.az/payment/cancel',
      declineUrl: 'https://example.az/payment/decline',
      sendSms: true,
      directPay: true,
      metadata: { cart: '4587' },
      merchant: 'ES100000',
    })

    expect(seen.path).toBe('/api/v2/invoices')
    expect(seen.body?.approveURL).toBe('https://example.az/payment/success')
    expect(seen.body?.declineURL).toBe('https://example.az/payment/decline')
    expect(seen.body?.phoneNumber).toBe('+994501112233')
    expect(seen.body?.currencyType).toBe('AZN')
    expect(seen.body?.languageType).toBe('EN')
    expect(seen.body?.metadata).toEqual({ cart: '4587' })
  })

  it('nests the invoice uuid under body', async () => {
    const { client, seen } = recording(ok())
    await client.getInvoice('inv-uuid', 'ES100000')
    expect(seen.path).toBe('/api/v2/get-invoice')
    expect(seen.body).toEqual({ merchant: 'ES100000', body: { uuid: 'inv-uuid' } })
  })

  it('verifies a card with 0.01 AZN and refunds it', async () => {
    const { client, seen } = recording(ok({ orderId: 'cs-1' }))
    await client.saveCard()
    expect(seen.body?.amount).toBe(0.01)
    expect(seen.body?.cardSave).toBe(true)
    expect(seen.body?.currency).toBe('AZN')

    await client.refundCardSave('cs-1')
    expect(seen.path).toBe('/api/v3/refund')
    expect(seen.body).toEqual({
      amount: 0.01,
      orderId: 'cs-1',
      refundReason: 'Refund for card save operation',
    })
  })

  it('reaches untyped endpoints through request', async () => {
    const { client, seen } = recording(ok())
    await client.request('POST', '/api/v3/directPay', { amount: 5 })
    expect(seen.path).toBe('/api/v3/directPay')
    expect(seen.body).toEqual({ amount: 5 })
  })
})

describe('responses', () => {
  it('separates the payment outcome from the result code', async () => {
    const { client } = recording(ok({ orderId: 'o1', paymentStatus: 'CANCELED' }))
    const result = await client.autoPay({
      cardUuid: 'card-uuid',
      amount: 0.01,
      description: 'declined charge',
    })

    expect(result.ok).toBe(true)
    expect(result.paymentStatus).toBe('CANCELED')
    expect(result.settled).toBe(false)
  })

  it('reads a paid order as settled', async () => {
    const { client } = recording(ok({ orderId: 'o1', paymentStatus: 'PAID' }))
    const result = await client.getOrder('o1')
    expect(result.settled).toBe(true)
  })

  it('exposes transactions and names the result code', async () => {
    const { client } = recording(
      ok({
        orderId: 'o1',
        paymentStatus: 'PAID',
        transactions: [{ uuid: 't1', status: 'PAID', pan: '411111******1111' }],
      }),
    )
    const result = await client.getOrder('o1')

    expect(result.transactions).toHaveLength(1)
    expect(result.transactions[0]?.pan).toBe('411111******1111')
    expect(result.codeName).toBe('SUCCESS')
  })
})

describe('errors', () => {
  it.each([
    ['15400', 'INVALID_PARAMETERS'],
    ['14010', 'UNAUTHORIZED'],
    ['15000', 'ERROR'],
  ])('raises a gateway error for code %s', async (code, message) => {
    const { client } = recording({ code, message, internalMessage: 'detail' })
    await expect(client.createOrder({ amount: 1, description: 'x' })).rejects.toMatchObject({
      name: 'GatewayError',
      code,
      internalMessage: 'detail',
    })
  })

  it('returns a warning code on a 2xx instead of raising', async () => {
    const { client } = recording({ code: '01000', message: 'WARNING', payload: { orderId: 'o1' } })
    const result = await client.createOrder({ amount: 1, description: 'x' })

    expect(result.code).toBe('01000')
    expect(result.ok).toBe(false)
    expect(result.orderId).toBe('o1')
  })

  it('treats a warning code on a 4xx as a refusal', async () => {
    // Payriff answers an unknown application key with exactly this pair.
    const { client } = recording(
      { code: '01000', message: 'Application not found!', responseId: 'bb112cad' },
      400,
    )
    await expect(client.createOrder({ amount: 1, description: 'x' })).rejects.toBeInstanceOf(
      GatewayError,
    )
  })

  it('treats an error status with no envelope as a transport error', async () => {
    const { client } = recording({ error: 'gateway timeout' }, 504)
    await expect(client.createOrder({ amount: 1, description: 'x' })).rejects.toBeInstanceOf(
      TransportError,
    )
  })

  it('treats a non JSON body as a transport error', async () => {
    const client = new PayriffClient({
      secretKey: SECRET,
      baseUrl: 'https://api.payriff.test',
      fetch: async () => new Response('<html>down</html>', { status: 200 }),
    })
    await expect(client.createOrder({ amount: 1, description: 'x' })).rejects.toBeInstanceOf(
      TransportError,
    )
  })

  it('turns a network failure into a transport error', async () => {
    const client = new PayriffClient({
      secretKey: SECRET,
      baseUrl: 'https://api.payriff.test',
      fetch: async () => {
        throw new Error('connect ECONNREFUSED')
      },
    })
    await expect(client.createOrder({ amount: 1, description: 'x' })).rejects.toBeInstanceOf(
      TransportError,
    )
  })

  it('requires a secret key', () => {
    expect(() => new PayriffClient({ secretKey: '' })).toThrow(TypeError)
  })
})
