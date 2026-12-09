import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { Errors } from '@/lib/api/errors';
import { computeTotals } from '@/lib/pricing';

type Tx = Prisma.TransactionClient;

export async function getOrCreateCart(userId: string, client: Tx | typeof prisma = prisma) {
  let cart = await client.cart.findUnique({ where: { userId } });
  if (!cart) cart = await client.cart.create({ data: { userId } });
  return cart;
}

export async function getCart(userId: string) {
  const cart = await getOrCreateCart(userId);
  const items = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    include: { product: true },
    orderBy: { createdAt: 'asc' },
  });
  const totals = computeTotals(
    items.map((i) => ({
      price: Number(i.product.price),
      discountedPrice: i.product.discountedPrice == null ? null : Number(i.product.discountedPrice),
      quantity: i.quantity,
    })),
  );
  return { cart, items, totals, itemCount: items.reduce((s, i) => s + i.quantity, 0) };
}

export async function addItem(userId: string, productId: string, quantity: number) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) throw Errors.notFound('Product not available');
  if (product.stockQuantity < 1) throw Errors.conflict('Product is out of stock');

  const cart = await getOrCreateCart(userId);
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  const desired = (existing?.quantity ?? 0) + quantity;
  if (desired > product.stockQuantity) {
    throw Errors.conflict(
      `Only ${product.stockQuantity} unit(s) available. You already have ${existing?.quantity ?? 0} in your cart.`,
    );
  }

  const item = await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    create: { cartId: cart.id, productId, quantity },
    update: { quantity: desired },
    include: { product: true },
  });
  return item;
}

export async function updateItem(userId: string, productId: string, quantity: number) {
  const cart = await getOrCreateCart(userId);
  const item = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
    include: { product: true },
  });
  if (!item) throw Errors.notFound('Cart item not found');
  if (quantity > item.product.stockQuantity) {
    throw Errors.conflict(`Only ${item.product.stockQuantity} unit(s) available`);
  }
  return prisma.cartItem.update({
    where: { id: item.id },
    data: { quantity },
    include: { product: true },
  });
}

export async function removeItem(userId: string, productId: string) {
  const cart = await getOrCreateCart(userId);
  const item = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  if (!item) throw Errors.notFound('Cart item not found');
  await prisma.cartItem.delete({ where: { id: item.id } });
  return { removed: true };
}

export function clearCart(client: Tx, cartId: string) {
  return client.cartItem.deleteMany({ where: { cartId } });
}
