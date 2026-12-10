# API & Service Communication Contracts

Shopverse exposes 77 HTTP method handlers across 61 Next.js App Router route files under `src/app/api`. Requests are handled synchronously by the web application and access PostgreSQL through Prisma; no message broker or inter-service API calls were found.

## Service Catalog

| Service                   |               Port | Category                   | Purpose                                                                                                                     |
| ------------------------- | -----------------: | -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Shopverse web application | 3000 (development) | API Layer                  | Next.js App Router application serving customer, staff, and administrative APIs.                                            |
| PostgreSQL                |               5432 | Infrastructure             | Persistent application database accessed through Prisma.                                                                    |
| PostgreSQL test database  |               5433 | Infrastructure (test only) | Isolated database for integration tests; not part of normal application traffic.                                            |
| Supabase session service  | External, optional | Infrastructure (external)  | Supabase SSR session refresh in middleware when configured; it is not the source of truth for Shopverse API authentication. |

The application is a single deployable web service. The database containers are defined in `docker-compose.yml`; the Supabase session integration is optional.

## API Endpoints Inventory

All paths are relative to `/api`. `:id`-style segments below are dynamic route parameters. Unless noted otherwise, successful responses use the common `{ success, message, data }` envelope. Paginated list responses may also include `meta` with `page`, `limit`, `total`, and `totalPages`.

| Service                  | Method | Path                                    | Request Type                                                                                              | Response Type                                                                                                            |
| ------------------------ | ------ | --------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Addresses                | PATCH  | `/addresses/:id`                        | Path `id`; address update fields                                                                          | Updated address                                                                                                          |
| Addresses                | DELETE | `/addresses/:id`                        | Path `id`                                                                                                 | `{ removed }`                                                                                                            |
| Addresses                | GET    | `/addresses`                            | Authenticated user; no body                                                                               | Address list                                                                                                             |
| Addresses                | POST   | `/addresses`                            | Address request fields                                                                                    | Created address (201)                                                                                                    |
| Admin categories         | GET    | `/admin/categories`                     | Admin; no body                                                                                            | Category list                                                                                                            |
| Admin categories         | POST   | `/admin/categories`                     | Category request fields                                                                                   | Created category (201)                                                                                                   |
| Admin complaints         | GET    | `/admin/complaints`                     | Staff; pagination and optional status filter                                                              | Complaint list and pagination metadata                                                                                   |
| Admin complaints         | PATCH  | `/admin/complaints/:complaintId/assign` | Path `complaintId`; `{ assignedToId }`                                                                    | Updated complaint                                                                                                        |
| Admin complaints         | PATCH  | `/admin/complaints/:complaintId/status` | Path `complaintId`; `{ status, note? }`                                                                   | Updated complaint                                                                                                        |
| Admin dashboard          | GET    | `/admin/dashboard`                      | Staff; no body                                                                                            | Dashboard counts and revenue summary                                                                                     |
| Admin order notes        | GET    | `/admin/orders/:orderId/notes`          | Staff; path `orderId`                                                                                     | Internal order notes                                                                                                     |
| Admin order notes        | POST   | `/admin/orders/:orderId/notes`          | Path `orderId`; `{ body }`                                                                                | Created internal note (201)                                                                                              |
| Admin orders             | GET    | `/admin/orders`                         | Staff; pagination, optional `search` and `status`                                                         | Order list and pagination metadata                                                                                       |
| Admin orders             | GET    | `/admin/orders/:orderId`                | Staff; path `orderId`                                                                                     | Order details, including internal notes                                                                                  |
| Admin orders             | PATCH  | `/admin/orders/:orderId/status`         | Admin; path `orderId`; `{ status, note? }`                                                                | Updated order                                                                                                            |
| Admin products           | GET    | `/admin/products`                       | Admin; pagination and product filters                                                                     | Product list and pagination metadata                                                                                     |
| Admin products           | POST   | `/admin/products`                       | Product creation fields                                                                                   | Created product (201)                                                                                                    |
| Admin products           | PATCH  | `/admin/products/:id`                   | Admin; path `id`; partial product fields                                                                  | Updated product                                                                                                          |
| Admin products           | DELETE | `/admin/products/:id`                   | Admin; path `id`                                                                                          | Deactivated product                                                                                                      |
| Admin refunds            | GET    | `/admin/refunds`                        | Staff; pagination and optional status filter                                                              | Refund list and pagination metadata                                                                                      |
| Admin refunds            | PATCH  | `/admin/refunds/:refundId/status`       | Admin; path `refundId`; `{ status, note?, paymentReference? }`                                            | Updated refund                                                                                                           |
| Admin reviews            | GET    | `/admin/reviews`                        | Admin; no body                                                                                            | Review list                                                                                                              |
| Admin reviews            | PATCH  | `/admin/reviews/:id`                    | Admin; path `id`; moderation fields                                                                       | Updated review                                                                                                           |
| Admin staff              | GET    | `/admin/staff`                          | Staff; no body                                                                                            | Staff directory                                                                                                          |
| Admin support tickets    | GET    | `/admin/support/tickets`                | Staff; pagination and optional status filter                                                              | Ticket list and pagination metadata                                                                                      |
| Admin support tickets    | PATCH  | `/admin/support/tickets/:ticketId`      | Staff; path `ticketId`; optional `{ status, assignedToId }`                                               | Updated ticket                                                                                                           |
| Admin team announcements | POST   | `/admin/team/announcements`             | Admin; `{ title, body }`                                                                                  | Created announcement (201)                                                                                               |
| Authentication           | POST   | `/auth/register`                        | `{ name, email, password, phone? }`                                                                       | Created user and session cookie (201)                                                                                    |
| Authentication           | POST   | `/auth/login`                           | `{ email, password }`                                                                                     | Token and user summary; sets session cookie                                                                              |
| Authentication           | POST   | `/auth/logout`                          | Authenticated user; no body                                                                               | `{ signedOut }`; clears session cookie                                                                                   |
| Authentication           | GET    | `/auth/me`                              | Authenticated user; no body                                                                               | Current user                                                                                                             |
| Authentication           | POST   | `/auth/password/request`                | `{ email }`                                                                                               | Same message for all emails; includes a `demoToken` only when the account exists because no email provider is configured |
| Authentication           | POST   | `/auth/password/reset`                  | `{ token, password }`                                                                                     | Password-reset result                                                                                                    |
| Cart                     | GET    | `/cart`                                 | Authenticated user; no body                                                                               | Cart, items, and server-calculated totals                                                                                |
| Cart                     | DELETE | `/cart`                                 | Authenticated user; no body                                                                               | `{ cleared }`                                                                                                            |
| Cart items               | POST   | `/cart/items`                           | `{ productId, quantity? }`                                                                                | Created cart item (201)                                                                                                  |
| Cart items               | PATCH  | `/cart/items/:productId`                | Path `productId`; `{ quantity }`                                                                          | Updated cart item                                                                                                        |
| Cart items               | DELETE | `/cart/items/:productId`                | Path `productId`                                                                                          | Removed-item result                                                                                                      |
| Categories               | GET    | `/categories`                           | Public; no body                                                                                           | Categories with active product counts                                                                                    |
| Categories               | GET    | `/categories/:slug`                     | Public; path `slug`                                                                                       | Category and its products                                                                                                |
| Chatbot                  | GET    | `/chatbot/intents`                      | Public; no body                                                                                           | Intent names and quick replies                                                                                           |
| Chatbot                  | POST   | `/chatbot/message`                      | `{ message, sessionId? }`                                                                                 | Intent, response, and quick replies                                                                                      |
| Checkout                 | POST   | `/checkout`                             | Authenticated user; `{ addressId, paymentMethod }`                                                        | Created order (201)                                                                                                      |
| Complaints               | POST   | `/complaints`                           | Authenticated user; `{ orderId?, category, description }`                                                 | Created complaint (201)                                                                                                  |
| Complaints               | GET    | `/complaints`                           | Authenticated user; pagination                                                                            | Caller’s complaint list and pagination metadata                                                                          |
| Complaints               | GET    | `/complaints/:complaintId`              | Authenticated owner or staff; path `complaintId`                                                          | Complaint and status history                                                                                             |
| Health                   | GET    | `/health`                               | Public; no body                                                                                           | Application and database health status                                                                                   |
| Notifications            | GET    | `/notifications`                        | Authenticated user; no body                                                                               | Caller’s latest notifications                                                                                            |
| Notifications            | PATCH  | `/notifications/:id`                    | Authenticated owner; path `id`; `{ isRead }`                                                              | Updated notification                                                                                                     |
| Orders                   | POST   | `/orders/:orderId/cancel`               | Authenticated owner or admin; path `orderId`; `{ reason }`                                                | Updated/cancelled order                                                                                                  |
| Orders                   | GET    | `/orders`                               | Authenticated user; pagination and optional `status`                                                      | Caller’s order list and pagination metadata                                                                              |
| Orders                   | GET    | `/orders/:orderId`                      | Authenticated owner or staff; path `orderId`                                                              | Order, items, payment, shipments, and status history                                                                     |
| Orders                   | GET    | `/orders/:orderId/cancellation`         | Authenticated owner or staff; path `orderId`                                                              | Cancellability and cancellation history                                                                                  |
| Orders                   | GET    | `/orders/:orderId/refunds`              | Authenticated owner or staff; path `orderId`                                                              | Refunds associated with the order                                                                                        |
| Orders                   | GET    | `/orders/:orderId/status-history`       | Authenticated owner or staff; path `orderId`                                                              | Order status timeline                                                                                                    |
| Orders                   | GET    | `/orders/:orderId/tracking`             | Authenticated owner or staff; path `orderId`                                                              | Simulated tracking details and estimated delivery                                                                        |
| Payments                 | GET    | `/payments/:id`                         | Authenticated owner or staff; path `id` accepts either a payment ID or order ID                           | Payment record                                                                                                           |
| Product reviews          | GET    | `/products/:id/reviews`                 | Public; path `id`                                                                                         | Approved reviews                                                                                                         |
| Product reviews          | POST   | `/products/:id/reviews`                 | Authenticated user; path `id`; `{ rating, title?, body }`                                                 | Created review pending moderation (201)                                                                                  |
| Products                 | GET    | `/products`                             | Public; `page`, `limit`, `search`, `category`, `brand`, `minPrice`, `maxPrice`, `rating`, `sort`, `order` | Active product list and pagination metadata                                                                              |
| Products                 | GET    | `/products/:id`                         | Public; path `id` or slug                                                                                 | Product, images, and approved reviews                                                                                    |
| Products                 | GET    | `/products/suggestions`                 | Public; query `q`                                                                                         | Up to six product suggestions                                                                                            |
| Refunds                  | POST   | `/refunds`                              | Authenticated user; `{ orderId, reason, evidenceUrl? }`                                                   | Created refund request (201)                                                                                             |
| Refunds                  | GET    | `/refunds`                              | Authenticated user; pagination                                                                            | Caller’s refund list and pagination metadata                                                                             |
| Refunds                  | GET    | `/refunds/:refundId`                    | Authenticated owner or staff; path `refundId`                                                             | Refund and history                                                                                                       |
| Shipments                | GET    | `/shipments/:orderId`                   | Authenticated owner or staff; path `orderId`                                                              | Simulated shipment records                                                                                               |
| Support tickets          | POST   | `/support/tickets`                      | Authenticated user; `{ subject, description }`                                                            | Created ticket and initial message (201)                                                                                 |
| Support tickets          | GET    | `/support/tickets`                      | Authenticated user; pagination                                                                            | Caller’s tickets and pagination metadata                                                                                 |
| Support tickets          | GET    | `/support/tickets/:ticketId`            | Authenticated owner or staff; path `ticketId`                                                             | Ticket details                                                                                                           |
| Support messages         | GET    | `/support/tickets/:ticketId/messages`   | Authenticated ticket owner or staff; path `ticketId`                                                      | Ticket message thread                                                                                                    |
| Support messages         | POST   | `/support/tickets/:ticketId/messages`   | Authenticated ticket owner or staff; path `ticketId`; `{ body }`                                          | Created message (201)                                                                                                    |
| Team announcements       | GET    | `/team/announcements`                   | Staff; no body                                                                                            | Announcements                                                                                                            |
| Team messages            | GET    | `/team/messages`                        | Staff; no body                                                                                            | Team message board                                                                                                       |
| Team messages            | POST   | `/team/messages`                        | Staff; `{ body, title? }`                                                                                 | Created team message (201)                                                                                               |
| Team messages            | PATCH  | `/team/messages`                        | Staff; no body                                                                                            | Result of marking the caller’s messages as read                                                                          |
| Users                    | GET    | `/users/me`                             | Authenticated user; no body                                                                               | Current user profile                                                                                                     |
| Users                    | PATCH  | `/users/me`                             | Authenticated user; `{ name?, phone? }`                                                                   | Updated user profile                                                                                                     |

List endpoints commonly accept `page` and `limit`; validation defaults are page 1 and limit 20, with a maximum limit of 100 where the shared list schema is used. Specific filters vary by endpoint. Request schemas and resource-specific rules are defined in `src/lib/validations/index.ts` and the corresponding route handlers.

## Management & Observability Endpoints

| Service                   | Endpoint          | Custom Metrics                                                           |
| ------------------------- | ----------------- | ------------------------------------------------------------------------ |
| Shopverse web application | `GET /api/health` | None found. Checks database reachability and reports application status. |

No separate metrics, Prometheus, or actuator endpoints were found.

## DTOs & Contracts

The API uses Zod schemas rather than separate generated DTO classes. Request contracts include `registerSchema`, `loginSchema`, `passwordResetRequestSchema`, `passwordResetSchema`, `profileUpdateSchema`, `addressSchema`, `productCreateSchema`, `productUpdateSchema`, `categorySchema`, `cartAddSchema`, `cartUpdateSchema`, `checkoutSchema`, `orderStatusSchema`, `cancelOrderSchema`, `noteSchema`, `refundCreateSchema`, `refundStatusSchema`, `complaintCreateSchema`, `complaintStatusSchema`, `complaintAssignSchema`, `ticketCreateSchema`, `ticketMessageSchema`, `ticketUpdateSchema`, `teamMessageSchema`, `announcementSchema`, `reviewSchema`, `chatbotMessageSchema`, `listQuerySchema`, `productQuerySchema`, and `orderQuerySchema`.

Response data is composed from Prisma records and route-specific summaries; there are no gateway aggregation DTOs. The API envelope and error format are centralized in `src/lib/api/response.ts`. JSON bodies are validated in route handlers using Zod, and invalid schema input returns `422` with flattened validation details. JWTs are signed with JOSE; Next.js serializes JSON responses.

## Communication Patterns

- **Request handling:** Client-to-Next.js API communication uses synchronous HTTP/JSON. Route handlers call local application functions and Prisma directly; no REST/gRPC calls between deployable services were found.
- **Persistence:** Prisma communicates with PostgreSQL. Checkout/order operations use application database operations; no message broker, asynchronous event bus, or queue was found in the API implementation.
- **Optional Supabase integration:** Middleware refreshes Supabase SSR cookies when the integration is configured. This session is additive and does not replace Shopverse JWT authentication. Supabase refresh failures are intentionally prevented from interrupting Shopverse request handling.
- **Resilience:** No circuit breaker, retry policy, or request timeout configuration for downstream service calls was found. There are no downstream API clients in the route handlers.
- **Discovery and gateway:** No service discovery or separate API gateway is configured; Next.js serves the API routes directly.
- **Security:** Most customer routes require a valid Shopverse JWT in `Authorization: Bearer <token>` or the `shopverse_token` cookie. Authorization is enforced by middleware and route-level owner/role checks. `ADMIN` and `SUPPORT_AGENT` are staff; some write operations are restricted to `ADMIN`. Health, catalog reads, chatbot routes, registration, login, and password reset endpoints are public. JWT is the application API identity mechanism; Supabase sessions are separate and optional. TLS is not configured in the route source and must be enforced by the deployment environment.
- **Error behavior:** Errors use `{ success: false, message, error: { code, details? } }`. Common statuses include `400`, `401`, `403`, `404`, `409`, `422`, `429`, and `500`; unhandled database errors are sanitized.
- **Limits:** No API-level caching or metrics export was found. Product suggestions return no matches for a query shorter than two characters. Tracking, shipments, and refund workflow responses are documented by their handlers as simulated.

## Service Technology Matrix

| Service                   | Web                            | Data Access              | Discovery | Gateway | Health                      | Cache           | Metrics              |
| ------------------------- | ------------------------------ | ------------------------ | --------- | ------- | --------------------------- | --------------- | -------------------- |
| Shopverse web application | Next.js App Router             | Prisma / PostgreSQL      | None      | None    | `GET /api/health`           | None found      | None found           |
| PostgreSQL                | PostgreSQL 16                  | Native database          | None      | N/A     | Docker Compose health check | N/A             | None configured here |
| Supabase session service  | Supabase SSR client (optional) | External managed service | N/A       | None    | None in this API            | Session cookies | None found           |

## Service Communication Sequence

The diagram shows the protected checkout request path. Public endpoints skip the Shopverse JWT gate; there are no inter-service API calls in this flow.

<!-- mermaid-checked: every participant uses `participant Id as "Label"`, no \n in aliases/messages/notes, every alt/opt/loop closed by end, no `:` inside any alias -->

```mermaid
sequenceDiagram
    participant Client as "Client"
    participant Middleware as "Next.js Middleware"
    participant Auth as "JWT and Role Checks"
    participant Route as "Checkout Route"
    participant Order as "Order Logic"
    participant DB as "PostgreSQL"

    Client->>Middleware: POST /api/checkout with token and JSON
    Middleware->>Auth: Verify JWT and API access
    alt Token missing or invalid
        Auth-->>Middleware: Authentication rejected
        Middleware-->>Client: 401 Unauthorized
    else Token accepted
        Auth-->>Middleware: Continue request
        Middleware->>Route: Forward request
        Route->>Auth: Resolve active user
        Auth->>DB: Read user and role
        DB-->>Auth: Active user record
        Auth-->>Route: Authenticated user
        Route->>Order: Validate address and payment method
        Order->>DB: Create order and update inventory
        DB-->>Order: Persisted order
        Order-->>Route: Order response data
        Route-->>Client: 201 Created with success envelope
    end
```
