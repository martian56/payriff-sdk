import { describe, expect, it } from 'vitest'
import {
  CURRENCY_NUMERIC,
  Currency,
  GatewayResult,
  InstallmentProduct,
  InvoiceStatus,
  Language,
  Operation,
  PAYMENT_STATUS_CODES,
  PaymentStatus,
  PaymentType,
  RESULT_CODES,
  ResultCode,
  SETTLED_PAYMENT_STATUSES,
} from '../src/index'

describe('enums', () => {
  it('matches the documented values', () => {
    expect(Operation.PRE_AUTH).toBe('PRE_AUTH')
    expect(Language.AZ).toBe('AZ')
    expect(PaymentType.ANNUALLY).toBe('ANNUALLY')
    expect(InstallmentProduct.BIRKART).toBe('BIRKART')
    expect(InvoiceStatus.PARTIAL).toBe('PARTIAL')
    expect(ResultCode.SUCCESS).toBe('00000')
    expect(ResultCode.CHECKING).toBe('666')
    expect(GatewayResult.PREAUTH_APPROVED).toBe('PREAUTH-APPROVED')
  })

  it('maps currencies to their ISO 4217 numbers', () => {
    expect(CURRENCY_NUMERIC[Currency.AZN]).toBe(944)
    expect(CURRENCY_NUMERIC[Currency.USD]).toBe(840)
    expect(Object.keys(CURRENCY_NUMERIC).sort()).toEqual(Object.values(Currency).sort())
  })

  it('numbers every payment status the reference documents', () => {
    expect(PAYMENT_STATUS_CODES.CREATED).toBe(0)
    expect(PAYMENT_STATUS_CODES.PREAUTH_EXPIRED).toBe(14)

    const undocumented = [PaymentStatus.PAID, PaymentStatus.COMPLETED]
    const expected = Object.values(PaymentStatus).filter(
      (status) => !undocumented.includes(status as (typeof undocumented)[number]),
    )
    expect(Object.keys(PAYMENT_STATUS_CODES).sort()).toEqual(expected.sort())
  })

  it('names every result code', () => {
    expect(RESULT_CODES['00000']).toBe('SUCCESS')
    expect(RESULT_CODES['14010']).toBe('UNAUTHORIZED')
    expect(Object.keys(RESULT_CODES).sort()).toEqual(Object.values(ResultCode).sort())
  })

  it('counts only the statuses where money moved as settled', () => {
    expect(SETTLED_PAYMENT_STATUSES.has(PaymentStatus.APPROVED)).toBe(true)
    expect(SETTLED_PAYMENT_STATUSES.has(PaymentStatus.PAID)).toBe(true)
    expect(SETTLED_PAYMENT_STATUSES.has(PaymentStatus.CANCELED)).toBe(false)
    expect(SETTLED_PAYMENT_STATUSES.has(PaymentStatus.CREATED)).toBe(false)
  })
})
