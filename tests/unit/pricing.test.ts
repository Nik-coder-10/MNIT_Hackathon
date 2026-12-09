import { describe, expect, it } from 'vitest';
import { computeTotals, effectivePrice, roundMoney } from '@/lib/pricing';
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from '@/lib/constants';

describe('pricing', () => {
  it('uses discounted price when lower than price', () => {
    expect(effectivePrice({ price: 100, discountedPrice: 80 })).toBe(80);
  });

  it('falls back to price when discount is not lower', () => {
    expect(effectivePrice({ price: 100, discountedPrice: null })).toBe(100);
    expect(effectivePrice({ price: 100, discountedPrice: 120 })).toBe(100);
  });

  it('charges delivery below the free-delivery threshold', () => {
    const t = computeTotals([{ price: 500, discountedPrice: null, quantity: 1 }]);
    expect(t.subtotal).toBe(500);
    expect(t.deliveryFee).toBe(DELIVERY_FEE);
    expect(t.total).toBe(500 + DELIVERY_FEE);
  });

  it('gives free delivery at or above the threshold', () => {
    const t = computeTotals([{ price: FREE_DELIVERY_THRESHOLD, discountedPrice: null, quantity: 1 }]);
    expect(t.deliveryFee).toBe(0);
    expect(t.total).toBe(FREE_DELIVERY_THRESHOLD);
  });

  it('calculates discount from discounted lines', () => {
    const t = computeTotals([{ price: 1000, discountedPrice: 800, quantity: 2 }]);
    expect(t.subtotal).toBe(1600);
    expect(t.discount).toBe(400);
    expect(t.total).toBe(1600);
  });

  it('empty cart totals zero with no delivery fee', () => {
    const t = computeTotals([]);
    expect(t).toEqual({ subtotal: 0, discount: 0, deliveryFee: 0, total: 0 });
  });

  it('rounds money to 2 decimals', () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });
});
