/**
 * Runs against the real Payriff sandbox.
 *
 * Set PAYRIFF_SECRET_KEY to a sandbox key and these run; leave it unset and they skip.
 * Never commit the key. Export it, or keep it in a local .env.
 */
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { GatewayError, PayriffClient, PayriffError } from '../src/index'

const SECRET = process.env.PAYRIFF_SECRET_KEY
const CALLBACK = process.env.PAYRIFF_CALLBACK_URL ?? 'https://example.az/payriff/callback'

const suite = SECRET ? describe : describe.skip

function description(): string {
  return `sdk-test-${randomUUID().slice(0, 10)}`
}

suite('sandbox', () => {
  let client: PayriffClient

  beforeAll(() => {
    client = PayriffClient.fromEnv()
  })

  it('creates an order and returns a payment url', async () => {
    const result = await client.createOrder({
      amount: 0.01,
      description: description(),
      callbackUrl: CALLBACK,
    })

    expect(result.ok, JSON.stringify(result.raw)).toBe(true)
    expect(result.orderId).toBeTruthy()
    expect(result.paymentUrl).toBeTruthy()
  })

  it('reads a created order back', async () => {
    const created = await client.createOrder({
      amount: 0.01,
      description: description(),
      callbackUrl: CALLBACK,
    })
    const found = await client.getOrder(created.orderId as string)

    expect(found.ok, JSON.stringify(found.raw)).toBe(true)
    expect(found.orderId).toBe(created.orderId)
  })

  it('creates a pre-authorisation', async () => {
    const result = await client.reserve({
      amount: 0.01,
      description: description(),
      callbackUrl: CALLBACK,
    })

    expect(result.ok, JSON.stringify(result.raw)).toBe(true)
    expect(result.paymentUrl).toBeTruthy()
  })

  it('accepts a card save order', async ({ skip }) => {
    try {
      const result = await client.saveCard({ callbackUrl: CALLBACK })
      expect(result.ok, JSON.stringify(result.raw)).toBe(true)
    } catch (error) {
      // Card save rides on autopay, which an account has to have switched on.
      if (error instanceof GatewayError && error.message.includes('not enabled')) {
        skip(`account cannot do this yet: ${error.message.split('\n')[0]}`)
        return
      }
      throw error
    }
  })

  it('refuses an unknown order', async () => {
    await expect(client.getOrder('00000000-0000-0000-0000-000000000000')).rejects.toBeInstanceOf(
      GatewayError,
    )
  })

  it('rejects a bad secret', async () => {
    const bad = new PayriffClient({
      secretKey: 'definitely-not-a-real-key',
      baseUrl: client.baseUrl,
    })
    await expect(
      bad.createOrder({ amount: 0.01, description: description() }),
    ).rejects.toBeInstanceOf(PayriffError)
  })
})
