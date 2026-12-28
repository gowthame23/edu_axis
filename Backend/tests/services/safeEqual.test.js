import crypto from 'crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { safeEqual } from '../../utils/safeEqual.js';
import { verifyRazorpaySignature } from '../../services/razorpayService.js';

// Secrets (payment signatures, B2B API keys) are compared in constant time.

describe('safeEqual', () => {
  it('compares strings of any length without throwing', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcdef')).toBe(false);
    expect(safeEqual('', '')).toBe(true);
  });

  it('refuses non-strings', () => {
    expect(safeEqual(undefined, 'x')).toBe(false);
    expect(safeEqual('x', null)).toBe(false);
    expect(safeEqual(['x'], 'x')).toBe(false);
  });
});

describe('verifyRazorpaySignature', () => {
  const saved = process.env.RAZORPAY_KEY_SECRET;
  afterEach(() => {
    if (saved === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = saved;
  });

  it('accepts the HMAC of "order|payment" and nothing else', () => {
    process.env.RAZORPAY_KEY_SECRET = 'test_secret';
    const signature = crypto
      .createHmac('sha256', 'test_secret')
      .update('order_1|pay_1')
      .digest('hex');
    expect(verifyRazorpaySignature({ orderId: 'order_1', paymentId: 'pay_1', signature })).toBe(true);
    expect(verifyRazorpaySignature({ orderId: 'order_1', paymentId: 'pay_2', signature })).toBe(false);
    expect(verifyRazorpaySignature({ orderId: 'order_1', paymentId: 'pay_1', signature: undefined })).toBe(false);
  });

  it('refuses everything when no secret is configured', () => {
    delete process.env.RAZORPAY_KEY_SECRET;
    expect(verifyRazorpaySignature({ orderId: 'o', paymentId: 'p', signature: 'x' })).toBe(false);
  });
});
