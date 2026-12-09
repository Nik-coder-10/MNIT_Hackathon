import {
  ComplaintCategory,
  ComplaintStatus,
  OrderStatus,
  RefundStatus,
  TicketStatus,
  TeamMessageType,
} from '@prisma/client';

export const DELIVERY_FEE = 49;
export const FREE_DELIVERY_THRESHOLD = 999;

export const ORDER_STATUSES = Object.values(OrderStatus);
export const REFUND_STATUSES = Object.values(RefundStatus);
export const COMPLAINT_STATUSES = Object.values(ComplaintStatus);
export const COMPLAINT_CATEGORIES = Object.values(ComplaintCategory);
export const TICKET_STATUSES = Object.values(TicketStatus);
export const TEAM_MESSAGE_TYPES = Object.values(TeamMessageType);

/** Statuses from which a customer may still cancel an order. */
export const CANCELLABLE_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
];

/** Terminal statuses — no further transitions except refund flows. */
export const TERMINAL_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.CANCELLED,
  OrderStatus.REFUNDED,
  OrderStatus.RETURNED,
  OrderStatus.FAILED,
];

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED, OrderStatus.FAILED],
  CONFIRMED: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  PROCESSING: [OrderStatus.PACKED, OrderStatus.CANCELLED],
  PACKED: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.CANCELLED],
  OUT_FOR_DELIVERY: [OrderStatus.DELIVERED, OrderStatus.RETURN_REQUESTED],
  DELIVERED: [OrderStatus.RETURN_REQUESTED],
  CANCELLED: [OrderStatus.REFUND_INITIATED],
  RETURN_REQUESTED: [OrderStatus.RETURNED, OrderStatus.REFUND_INITIATED],
  RETURNED: [OrderStatus.REFUND_INITIATED, OrderStatus.REFUNDED],
  REFUND_INITIATED: [OrderStatus.REFUNDED, OrderStatus.FAILED],
  REFUNDED: [],
  FAILED: [],
};

export const CATEGORIES = [
  { name: 'Electronics', slug: 'electronics', description: 'Everyday tech and gadgets.', imageUrl: '/categories/electronics.jpg' },
  { name: 'Home and Kitchen', slug: 'home-and-kitchen', description: 'Cook, store and live better.', imageUrl: '/categories/home-kitchen.jpg' },
  { name: 'Clothing', slug: 'clothing', description: 'Comfortable everyday wear.', imageUrl: '/categories/clothing.jpg' },
  { name: 'Grocery and Daily Essentials', slug: 'grocery-and-daily-essentials', description: 'Staples for your home.', imageUrl: '/categories/grocery.jpg' },
  { name: 'Personal Care', slug: 'personal-care', description: 'Daily hygiene and grooming.', imageUrl: '/categories/personal-care.jpg' },
  { name: 'Stationery', slug: 'stationery', description: 'For study, work and planning.', imageUrl: '/categories/stationery.jpg' },
  { name: 'Sports and Fitness', slug: 'sports-and-fitness', description: 'Move, train and stay active.', imageUrl: '/categories/sports.jpg' },
  { name: 'Accessories', slug: 'accessories', description: 'Finish the look, carry the day.', imageUrl: '/categories/accessories.jpg' },
] as const;
