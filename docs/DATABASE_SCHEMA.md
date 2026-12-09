# Shopverse Database Schema

PostgreSQL 16 via Prisma (`prisma/schema.prisma`). Conventions: UUID primary keys (`@default(uuid())`), `createdAt`/`updatedAt` on mutable tables, money as `Decimal(12,2)` (never float), enums for status fields, indexes on all commonly-filtered columns.

## ER overview

```
Role ──< User ──< Address
  │        ├──< Cart ──< CartItem >── Product >── Category
  │        │                            ├──< ProductImage
  │        │                            └──< ProductReview >── User
  │        ├──< Order ──< OrderItem (snapshot: name/sku/price copied)
  │        │           ├── Payment (1:1, unique orderId)
  │        │           ├──< Shipment (simulated)
  │        │           ├──< OrderStatusHistory (from/to, actor, note)
  │        │           ├──< OrderNote (internal, staff-only)
  │        │           ├── RefundRequest (unique per order) ──< RefundHistory
  │        │           └──< Complaint ──< ComplaintHistory; Complaint >── User (assignee)
  │        ├──< RefundRequest (customer)
  │        ├──< Complaint (customer)
  │        ├──< SupportTicket ──< SupportMessage >── User (sender)
  │        ├──< TeamMessage (sender; readByUserIds string[])
  │        ├──< ChatbotInteraction (user optional)
  │        ├──< Notification
  │        └──< AuditLog (actor optional)
  └──< PasswordResetToken (user, hashed token, expiry, usedAt)
```

## Tables

| Table | Key fields | Notes |
|---|---|---|
| `roles` | `name RoleName @unique` | CUSTOMER / ADMIN / SUPPORT_AGENT |
| `users` | `email @unique`, `passwordHash`, `roleId FK`, `isActive` | bcrypt hashes only |
| `password_reset_tokens` | `token @unique` (SHA-256 hash), `userId`, `expiresAt`, `usedAt` | Single-use, 1h |
| `addresses` | `userId FK`, `isDefault` | One default enforced in service layer |
| `categories` | `name @unique`, `slug @unique`, `isActive` | 8 seeded store categories |
| `products` | `slug/sku @unique`, `categoryId FK`, `price/discountedPrice Decimal`, `stockQuantity`, `rating Decimal(2,1)`, `isActive` | Indexes: category, isActive, price, name |
| `product_images` | `productId FK cascade`, `url`, `sortOrder` | Gallery |
| `product_reviews` | `@@unique([productId,userId])`, `isApproved` | Moderated |
| `carts` | `userId @unique` | One cart per user |
| `cart_items` | `@@unique([cartId,productId])`, `quantity` | |
| `orders` | `orderNumber @unique`, `userId/addressId FK`, `shippingAddress Json` snapshot, `status OrderStatus`, `subtotal/discount/deliveryFee/total Decimal`, `paymentMethod` | Indexes: user, status, createdAt |
| `order_items` | snapshot `name/sku/imageUrl/unitPrice/...`, `productId FK SetNull` | History survives product edits/deletion |
| `payments` | `orderId @unique`, `method`, `status`, `amount`, `transactionRef`, `isMock` | Mock clearly labelled |
| `shipments` | `orderId FK`, `carrier='SIMULATED'`, `trackingNumber`, `estimatedDelivery`, `isSimulated` | No real courier |
| `order_status_history` | `fromStatus?`, `toStatus`, `note`, `changedBy`, `actorRole` | Full audit trail |
| `order_notes` | `orderId`, `authorId`, `body` | Internal only |
| `refund_requests` | `refundNumber @unique`, `orderId @unique` (duplicate-proof), `amount`, `reason`, `status RefundStatus`, `paymentReference` | + `refund_history` child table |
| `complaints` | `complaintNumber @unique`, `category ComplaintCategory`, `status ComplaintStatus`, `assignedToId?` | + `complaint_history` |
| `support_tickets` | `ticketNumber @unique`, `status TicketStatus`, `assignedToId?` | |
| `support_messages` | `ticketId FK`, `senderId`, `senderType CUSTOMER\|AGENT`, `isRead` | |
| `team_messages` | `senderId`, `type MESSAGE\|ANNOUNCEMENT`, `title?`, `readByUserIds String[]` | Staff only (API-enforced) |
| `chatbot_interactions` | `userId?`, `sessionId?`, `userMessage`, `botResponse`, `intent` | |
| `notifications` | `userId`, `title/body/type/link`, `isRead` | |
| `audit_logs` | `actorId?`, `action`, `entity/entityId`, `details Json`, `ipAddress` | Admin mutations |
| `refund_history`, `complaint_history` | `fromStatus?/toStatus`, `note`, `changedBy` | Activity timelines |

## Integrity rules enforced in code (services layer)

- **Checkout** runs in one Prisma transaction: address ownership → cart re-read from DB → totals recomputed → order+items+payment+shipment+history created → stock decremented with a *conditional* `updateMany({stockQuantity: {gte: qty}})` per item (atomic under concurrency) → cart cleared. Any failure rolls everything back.
- **Cancellation** (only `PENDING/CONFIRMED/PROCESSING`) restores stock per item and marks mock payments `REFUNDED`, inside a transaction with a history row.
- **Refunds**: `orderId @unique` + service check prevent duplicates; terminal states (`COMPLETED/REJECTED`) cannot transition further; completing a refund sets order/payment to `REFUNDED`.
- **Order status transitions** are validated against `ALLOWED_ORDER_TRANSITIONS` (`src/lib/constants.ts`).
- **Ownership**: every read/write of orders, refunds, complaints, tickets, addresses and payments checks `resource.userId === caller.id` (staff bypass only where the API is staff-scoped). Customers get 403/404, never another customer's data.
- **Cascades**: deleting a user cascades their cart/orders/tickets; deleting a product sets `order_items.productId null` but keeps the snapshot columns (admin “delete” is a soft `isActive=false` anyway).

## Enums

`RoleName`, `OrderStatus` (13 values), `PaymentMethod (COD|MOCK_ONLINE)`, `PaymentStatus`, `RefundStatus` (6), `ComplaintCategory` (7), `ComplaintStatus`, `TicketStatus` (5), `TeamMessageType`, `SenderType` — all defined in `prisma/schema.prisma`.

## Migrations

`prisma/migrations/20261209120000_init/migration.sql` contains the full initial DDL. Apply with `npx prisma migrate deploy`. For local iteration: `npm run db:push` (no migration files) or `npm run db:migrate` (creates new migrations).
