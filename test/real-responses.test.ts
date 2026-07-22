/**
 * Bodies recorded from the live gateway, trimmed and with the merchant genericised.
 *
 * These are the shapes the docs never described, so they are the only thing keeping the
 * parsing honest.
 */
import { describe, expect, it } from 'vitest'
import { PayriffResponse, parseCallback } from '../src/index'

function envelope(payload: unknown) {
  return {
    code: '00000',
    message: 'Operation performed successfully',
    route: 'dashboard/main',
    responseId: 'b167263061b242ec80bbfa24939508df',
    responseDetails: null,
    payload,
  }
}

function order(operationType: string, status: string) {
  return envelope({
    orderId: '26dd7783-0122-4f65-befe-31938011a5b3',
    amount: 0.01,
    currencyType: 'AZN',
    merchantName: 'Test Merchant',
    operationType,
    paymentStatus: status,
    auto: false,
    createdDate: '2026-07-22T07:09:00.724038',
    description: 'capture-ebb032a9',
    transactions: [
      {
        uuid: '5d503b95-19e0-49e6-8c61-e6540842ce54',
        createdDate: '2026-07-22T07:10:02.940653',
        status,
        channel: 'MOCK_BANK',
        requestRrn: '7037007',
        responseRrn: '1005068',
        pan: '400000******2078',
        paymentWay: 'DIRECT',
        cardDetails: {
          maskedPan: '400000******2078',
          brand: 'VISA',
          uuid: '3e09d9e0-a378-4673-bf1b-4935c7793ebe',
          cardHolderName: 'Test Test',
        },
        installment: { type: null, period: null },
      },
    ],
  })
}

describe('real gateway responses', () => {
  it('reads a paid purchase as settled', () => {
    const result = new PayriffResponse(order('PURCHASE', 'APPROVED'))

    expect(result.settled).toBe(true)
    expect(result.authorized).toBe(false)
    expect(result.operationType).toBe('PURCHASE')
    expect(result.orderId).toBe('26dd7783-0122-4f65-befe-31938011a5b3')
  })

  // Refunding one of these succeeded against the live gateway, so it really settled.
  it('reads a pre-auth that reports approved as settled', () => {
    const result = new PayriffResponse(order('PRE_AUTH', 'APPROVED'))

    expect(result.settled).toBe(true)
    expect(result.authorized).toBe(false)
  })

  // complete() refuses anything that is not preauth-approved, so this is the real hold.
  it('does not read a genuine hold as settled', () => {
    const result = new PayriffResponse(order('PRE_AUTH', 'PREAUTH_APPROVED'))

    expect(result.authorized).toBe(true)
    expect(result.settled).toBe(false)
  })

  it('reads a declined purchase as neither', () => {
    const result = new PayriffResponse(order('PURCHASE', 'DECLINED'))

    expect(result.settled).toBe(false)
    expect(result.authorized).toBe(false)
  })

  it.each(['CREATED', 'PENDING'])('does not read %s as settled', (status) => {
    expect(new PayriffResponse(order('PURCHASE', status)).settled).toBe(false)
  })

  it('reads the numeric transaction id from a create order response', () => {
    const result = new PayriffResponse(
      envelope({
        orderId: '26dd7783-0122-4f65-befe-31938011a5b3',
        sessionId: '26dd7783-0122-4f65-befe-31938011a5b3',
        paymentUrl: 'https://pay.payriff.com/r/26dd7783?type=direct',
        transactionId: 8421444,
      }),
    )

    expect(result.transactionId).toBe('8421444')
    expect(result.paymentUrl).toContain('pay.payriff.com')
  })

  it('survives the null payload a refund answers with', () => {
    const result = new PayriffResponse(envelope(null))

    expect(result.ok).toBe(true)
    expect(result.payload).toBeNull()
    expect(result.data).toEqual({})
    expect(result.settled).toBe(false)
  })
})

describe('real callbacks', () => {
  it('reads the callback envelope end to end', () => {
    const body = order('PURCHASE', 'DECLINED')
    ;(body.payload as Record<string, unknown>).customFields = {
      callbackUrl: 'https://example.ngrok-free.app/callback',
      appStatus: 'TEST',
      nonce: '4d9b45e73f58c2d4',
    }
    const callback = parseCallback(body)

    expect(callback.orderId).toBe('26dd7783-0122-4f65-befe-31938011a5b3')
    expect(callback.status).toBe('DECLINED')
    expect(callback.operationType).toBe('PURCHASE')
    expect(callback.amount).toBe(0.01)
    expect(callback.currency).toBe('AZN')
    expect(callback.settled).toBe(false)
    expect(callback.customFields.appStatus).toBe('TEST')
    expect(callback.metadata).toEqual({})
  })

  // Callbacks carry no transactionId, unlike the create order response.
  it('falls back to the transaction uuid', () => {
    const callback = parseCallback(order('PURCHASE', 'APPROVED'))

    expect(callback.transactionId).toBe('5d503b95-19e0-49e6-8c61-e6540842ce54')
    expect(callback.cardUuid).toBe('3e09d9e0-a378-4673-bf1b-4935c7793ebe')
  })

  it('reads a pre-auth callback as held only when it says so', () => {
    const approved = parseCallback(order('PRE_AUTH', 'APPROVED'))
    expect(approved.settled).toBe(true)
    expect(approved.authorized).toBe(false)

    const held = parseCallback(order('PRE_AUTH', 'PREAUTH_APPROVED'))
    expect(held.authorized).toBe(true)
    expect(held.settled).toBe(false)
  })
})
