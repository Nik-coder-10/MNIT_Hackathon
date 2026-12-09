import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from './constants';

export interface PricedLine {
  price: number;
  discountedPrice: number | null;
  quantity: number;
}

export interface Totals {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
}

export function effectivePrice(line: Pick<PricedLine, 'price' | 'discountedPrice'>): number {
  return line.discountedPrice != null && line.discountedPrice < line.price
    ? line.discountedPrice
    : line.price;
}

export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Pure pricing function — unit tested. Frontend values are never trusted. */
export function computeTotals(lines: PricedLine[]): Totals {
  let subtotal = 0;
  let discount = 0;
  for (const line of lines) {
    const eff = effectivePrice(line);
    subtotal += eff * line.quantity;
    discount += (line.price - eff) * line.quantity;
  }
  subtotal = roundMoney(subtotal);
  discount = roundMoney(discount);
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  return { subtotal, discount, deliveryFee, total: roundMoney(subtotal + deliveryFee) };
}
