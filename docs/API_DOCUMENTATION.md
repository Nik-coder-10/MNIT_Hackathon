# Shopverse API Documentation

For the complete route inventory, DTO/schema catalog, service boundaries, and communication flow, see [API & Service Communication Contracts](../.github/modernize/assessment/engines/facts/api-service-contracts.md).

Base URL: `http://localhost:3000/api` · Auth: `Authorization: Bearer <JWT>` or the `shopverse_token` httpOnly cookie set at login.

## Conventions

**Response envelope (all endpoints):**

```json
{ "success": true, "message": "OK", "data": {}, "meta": { "page": 1, "limit": 20, "total": 60, "totalPages": 3 } }
```

Errors never leak stack traces or DB details:

```json
{ "success": false, "message": "Order not found", "error": { "code": "NOT_FOUND" } }
```

| HTTP | Meaning |
|---|---|
| 200/201 | OK / created |
| 400 | Bad request (e.g. order already in target status) |
| 401 | Not authenticated |
| 403 | Authenticated but not allowed (wrong role / not owner) |
| 404 | Not found |
| 409 | Conflict (duplicate refund, insufficient stock, invalid transition) |
| 422 | Validation failed (Zod `details` included) |
| 429 | Rate limited |

**Roles:** `CUSTOMER` (own resources only) · `SUPPORT_AGENT` (support + order reads, team comms) · `ADMIN` (everything). Auth endpoints are rate-limited.

---

## Health & catalogue (public)

| Method & path | Auth | Description |
|---|---|---|
| `GET /api/health` | – | `{status, db}` liveness + DB check |
| `GET /api/products?page&limit&search&category&brand&minPrice&maxPrice&rating&sort(createdAt\|price\|rating\|name)&order(asc\|desc)` | – | Active products, paginated |
| `GET /api/products/suggestions?q=` | – | ≥2 chars → up to 6 matches (name/brand) |
| `GET /api/products/:idOrSlug` | – | Product + gallery + approved reviews |
| `GET /api/products/:id/reviews` | – | Approved reviews |
| `POST /api/products/:id/reviews` | ✔ | `{rating:1-5, title?, body}` (upsert per user; pending moderation) |
| `GET /api/categories` | – | Categories with active product counts |
| `GET /api/categories/:slug` | – | Category + its products |

## Auth & users

| Method & path | Auth | Description |
|---|---|---|
| `POST /api/auth/register` | – | `{name, email, password (≥8, letter+digit), phone?}` → 201 + session cookie |
| `POST /api/auth/login` | – | `{email, password}` → `{token, id, name, email, role}` + cookie |
| `POST /api/auth/logout` | ✔ | Clears cookie |
| `GET /api/auth/me` | ✔ | Current user (re-read from DB) |
| `POST /api/auth/password/request` | – | `{email}` → demo token in response (no mailer configured) |
| `POST /api/auth/password/reset` | – | `{token, password}` (token single-use, 1h) |
| `GET/PATCH /api/users/me` | ✔ | Profile read/update |

## Addresses

`GET/POST /api/addresses` · `PATCH/DELETE /api/addresses/:id` — all scoped to the caller. Body: `{fullName, phone, line1, line2?, city, state, postalCode, country?, isDefault}`.

## Cart (persisted per user)

| Method & path | Description |
|---|---|
| `GET /api/cart` | Cart + items + server totals `{subtotal, discount, deliveryFee, total}` |
| `POST /api/cart/items` | `{productId, quantity}` — rejects beyond stock (409) |
| `PATCH /api/cart/items/:productId` | `{quantity}` |
| `DELETE /api/cart/items/:productId` | Remove item |
| `DELETE /api/cart` | Clear cart |

Prices/totals are **always recomputed server-side** from DB values.

## Checkout & orders

| Method & path | Auth | Description |
|---|---|---|
| `POST /api/checkout` | ✔ | `{addressId, paymentMethod: COD\|MOCK_ONLINE}` → transactional order (stock decremented atomically; mock payments labelled `isMock`) |
| `GET /api/orders?page&status` | ✔ | Own orders |
| `GET /api/orders/:orderId` | owner/staff | Order + items + payment + shipments + history |
| `GET /api/orders/:orderId/tracking` | owner/staff | **Simulated** tracking + estimated delivery |
| `GET /api/orders/:orderId/status-history` | owner/staff | Status timeline |
| `POST /api/orders/:orderId/cancel` | owner/admin | `{reason}` — only `PENDING/CONFIRMED/PROCESSING`; restores stock |
| `GET /api/orders/:orderId/cancellation` | owner/staff | `{cancellable, cancellations[]}` |
| `GET /api/orders/:orderId/refunds` | owner/staff | Refunds for the order |
| `GET /api/payments/:idOrOrderId` | owner/staff | Payment record (mock-labelled) |
| `GET /api/shipments/:orderId` | owner/staff | Simulated shipments |

Order statuses: `PENDING CONFIRMED PROCESSING PACKED SHIPPED OUT_FOR_DELIVERY DELIVERED CANCELLED RETURN_REQUESTED RETURNED REFUND_INITIATED REFUNDED FAILED`. Invalid transitions return 409.

## Refunds

| Method & path | Auth | Description |
|---|---|---|
| `POST /api/refunds` | ✔ | `{orderId, reason (≥10 chars), evidenceUrl?}` — one refund per order (409 on duplicate) |
| `GET /api/refunds` | ✔ | Own refunds |
| `GET /api/refunds/:refundId` | owner/staff | Refund + full history |
| `PATCH /api/admin/refunds/:refundId/status` | ADMIN | `{status, note?, paymentReference?}` — `REQUESTED UNDER_REVIEW APPROVED REJECTED PROCESSING COMPLETED` |

## Complaints

| Method & path | Auth | Description |
|---|---|---|
| `POST /api/complaints` | ✔ | `{orderId?, category, description}` → `SV-CMP-…` number |
| `GET /api/complaints` / `GET /api/complaints/:complaintId` | owner/staff | List / detail + history |
| `PATCH /api/admin/complaints/:complaintId/status` | staff | `{status: OPEN\|ASSIGNED\|IN_PROGRESS\|RESOLVED\|CLOSED, note?}` |
| `PATCH /api/admin/complaints/:complaintId/assign` | staff | `{assignedToId}` (must be staff) |

Categories: `DAMAGED_PRODUCT WRONG_PRODUCT_DELIVERED MISSING_ITEM LATE_DELIVERY QUALITY_ISSUE PAYMENT_ISSUE OTHER`.

## Support tickets

| Method & path | Auth | Description |
|---|---|---|
| `POST /api/support/tickets` | ✔ | `{subject, description}` → `SV-TKT-…`; first message auto-created |
| `GET /api/support/tickets` / `GET /api/support/tickets/:ticketId` | owner/staff | List / thread |
| `GET/POST /api/support/tickets/:ticketId/messages` | owner/staff | Thread read / reply (`{body}`); staff replies flip status to `WAITING_FOR_CUSTOMER` |
| `PATCH /api/admin/support/tickets/:ticketId` | staff | `{status?, assignedToId?}` |

Ticket statuses: `OPEN IN_PROGRESS WAITING_FOR_CUSTOMER RESOLVED CLOSED`. UI polls every 6s (no WebSockets).

## Team communication (staff only — never exposed to customers)

| Method & path | Auth | Description |
|---|---|---|
| `GET/POST/PATCH /api/team/messages` | staff | Board; PATCH marks all read for caller |
| `GET /api/team/announcements` | staff | Announcements |
| `POST /api/admin/team/announcements` | ADMIN | `{title, body}` |
| `GET/POST /api/admin/orders/:orderId/notes` | staff | Internal order notes |
| `GET /api/admin/staff` | staff | Staff directory for assignment dropdowns |

## Chatbot (public, rule-based)

| Method & path | Description |
|---|---|
| `POST /api/chatbot/message` | `{message, sessionId?}` → `{intent, response, quickReplies}`; interaction stored. The bot **never claims to have taken an action**. |
| `GET /api/chatbot/intents` | Intent names + quick replies |

Intents: `GREETING PRODUCT_SEARCH CART ORDER_TRACKING CANCELLATION REFUND DELIVERY COMPLAINT RETURN PAYMENT ACCOUNT HUMAN FALLBACK`.

## Admin

| Method & path | Auth | Description |
|---|---|---|
| `GET /api/admin/dashboard` | staff | Counts + revenue |
| `GET/POST /api/admin/products` | ADMIN (POST) | List incl. inactive / create |
| `PATCH/DELETE /api/admin/products/:id` | ADMIN | Update / soft-deactivate |
| `GET/POST /api/admin/categories` | ADMIN (POST) | Category management |
| `GET /api/admin/orders?search&status` | staff | All orders |
| `GET /api/admin/orders/:orderId` | staff | Full order incl. internal notes |
| `PATCH /api/admin/orders/:orderId/status` | ADMIN | `{status, note?}` (transition-validated) |
| `GET /api/admin/refunds?status` | staff | All refunds |
| `GET /api/admin/complaints?status` | staff | All complaints |
| `GET /api/admin/support/tickets?status` | staff | All tickets |
| `GET/PATCH /api/admin/reviews[/:id]` | ADMIN | Review moderation |

## Notifications

`GET /api/notifications` (own, latest 50) · `PATCH /api/notifications/:id {isRead}`. Notifications are created automatically on order/refund/complaint/ticket events.
