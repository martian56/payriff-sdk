import { describe, expect, it } from 'vitest'
import { parseCallback } from '../src/index'

describe('parseCallback', () => {
  it('reads a callback wrapped in the response envelope', () => {
    const callback = parseCallback({
      code: '00000',
      message: 'Operation performed successfully',
      payload: {
        orderId: 'FI7C6D89AB',
        paymentStatus: 'APPROVED',
        amount: 25.5,
        currencyType: 'AZN',
        transactionId: 1152924,
        metadata: { cart: '4587' },
      },
    })

    expect(callback.orderId).toBe('FI7C6D89AB')
    expect(callback.status).toBe('APPROVED')
    expect(callback.amount).toBe(25.5)
    expect(callback.currency).toBe('AZN')
    expect(callback.transactionId).toBe('1152924')
    expect(callback.metadata).toEqual({ cart: '4587' })
    expect(callback.settled).toBe(true)
  })

  it('reads a flat callback body', () => {
    const callback = parseCallback({ orderId: 'o1', orderStatus: 'DECLINED', amount: '9.99' })

    expect(callback.orderId).toBe('o1')
    expect(callback.status).toBe('DECLINED')
    expect(callback.amount).toBe(9.99)
    expect(callback.settled).toBe(false)
  })

  it('digs the saved card uuid out of the first transaction', () => {
    const callback = parseCallback({
      payload: {
        orderId: 'cs-1',
        paymentStatus: 'APPROVED',
        transactions: [{ uuid: 't1', cardDetails: { uuid: 'card-uuid-1' } }],
      },
    })

    expect(callback.cardUuid).toBe('card-uuid-1')
  })

  it('survives a body with nothing in it', () => {
    const callback = parseCallback({})

    expect(callback.orderId).toBe('')
    expect(callback.amount).toBe(0)
    expect(callback.cardUuid).toBeNull()
    expect(callback.metadata).toEqual({})
    expect(callback.settled).toBe(false)
  })
})
