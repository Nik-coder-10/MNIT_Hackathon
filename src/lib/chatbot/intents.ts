export interface Intent {
  name: string;
  keywords: string[];
  response: string;
  quickReplies: string[];
}

/**
 * Fully hardcoded, rule-based response system. The bot never claims to have
 * performed an action — it only points users to the real authenticated flows.
 */
export const INTENTS: Intent[] = [
  {
    name: 'GREETING',
    keywords: ['hi', 'hello', 'hey', 'good morning', 'good evening', 'namaste'],
    response:
      'Hi! Welcome to Shopverse support. I can help with orders, refunds, cancellations, complaints and more. What do you need?',
    quickReplies: ['Track my order', 'Request a refund', 'Talk to a human'],
  },
  {
    name: 'PRODUCT_SEARCH',
    keywords: ['search', 'find product', 'looking for', 'product', 'buy', 'catalogue', 'catalog'],
    response:
      'You can browse and search products from the Shop page. Use the category filters and search bar to narrow results.',
    quickReplies: ['Browse products', 'Cart help'],
  },
  {
    name: 'CART',
    keywords: ['cart', 'basket', 'add to cart', 'checkout', 'quantity'],
    response:
      'Your cart is saved to your account. Add items from any product page, then review quantities and proceed to Checkout. Prices are always recalculated by our servers.',
    quickReplies: ['Go to cart', 'How do I checkout?'],
  },
  {
    name: 'ORDER_TRACKING',
    keywords: ['track', 'where is my order', 'order status', 'my order', 'delivery status', 'tracking'],
    response:
      'You can track any order from My Orders. Open the order to see its current status and simulated tracking history.',
    quickReplies: ['Where is my order?', 'When will it arrive?'],
  },
  {
    name: 'CANCELLATION',
    keywords: ['cancel', 'cancellation', 'stop order'],
    response:
      'Visit My Orders and select Cancel Order if the option is available. Orders can only be cancelled before they are shipped; restored stock and payment reversal are handled automatically.',
    quickReplies: ['How do I cancel?', 'Talk to a human'],
  },
  {
    name: 'REFUND',
    keywords: ['refund', 'money back', 'refund status', 'reimbursement'],
    response:
      'Open My Orders, select your order and choose Request Refund if eligible. Our team reviews every request. Refunds shown here are simulated — no real money moves.',
    quickReplies: ['Request a refund', 'Refund status'],
  },
  {
    name: 'DELIVERY',
    keywords: ['delivery', 'arrive', 'ship', 'shipping', 'when will', 'ETA'],
    response:
      'Estimated delivery dates appear on each order. Delivery updates in this demo are simulated and no real courier is integrated.',
    quickReplies: ['Track my order', 'Late delivery complaint'],
  },
  {
    name: 'COMPLAINT',
    keywords: ['complaint', 'damaged product', 'damaged', 'wrong product', 'missing item', 'broken', 'defective'],
    response:
      'Please raise a complaint under Customer Support and pick the right category (for example Damaged Product). Include your order number and a clear description.',
    quickReplies: ['Damaged product', 'Talk to a human'],
  },
  {
    name: 'RETURN',
    keywords: ['return', 'exchange', 'send back'],
    response:
      'Return eligibility depends on your order status and our policy. Create a support ticket from Customer Support and our team will guide you through the return request.',
    quickReplies: ['Talk to a human', 'Request a refund'],
  },
  {
    name: 'PAYMENT',
    keywords: ['payment', 'paid', 'charge', 'billing', 'cod', 'online payment'],
    response:
      'This demo supports Cash on Delivery and a clearly labelled mock online payment. No real payment is processed. For a payment issue, raise a complaint under Payment Issue or open a support ticket.',
    quickReplies: ['Payment issue', 'Talk to a human'],
  },
  {
    name: 'ACCOUNT',
    keywords: ['account', 'login', 'password', 'register', 'sign up', 'profile', 'address'],
    response:
      'You can manage your profile and saved addresses from My Account. Use the Forgot Password link on the login page to reset your password.',
    quickReplies: ['My account', 'Talk to a human'],
  },
  {
    name: 'HUMAN',
    keywords: ['human', 'agent', 'person', 'representative', 'customer service', 'support team'],
    response:
      'You can create a support ticket from Customer Support and our team will assist you. Tickets support two-way messages and are answered by real staff.',
    quickReplies: ['Create a ticket', 'Track my order'],
  },
];

export const FALLBACK: Intent = {
  name: 'FALLBACK',
  keywords: [],
  response:
    "I didn't quite understand that. I can help with products, cart, orders, tracking, cancellation, refunds, delivery, complaints, returns, payments and account questions — or connect you with a human.",
  quickReplies: ['Track my order', 'Request a refund', 'Talk to a human'],
};

export function matchIntent(input: string): Intent {
  const text = input.toLowerCase().trim();
  let best: Intent | null = null;
  let bestScore = 0;
  for (const intent of INTENTS) {
    const score = intent.keywords.reduce(
      (s, k) => s + (text.includes(k) ? Math.max(k.length, 1) : 0),
      0,
    );
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }
  return best ?? FALLBACK;
}
