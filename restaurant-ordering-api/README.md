# Restaurant Ordering & Inventory System — Backend API

**ITEC 116 — Final Project: Systems Integration Backend Prototype**
Rodelyn V. De Paz · BSIT 4E

This backend implements the restaurant system designed in the lab activities:

| Lab activity | What it designed | Where it lives in this project |
|---|---|---|
| Activity 04 — Entities & ERD | 8 tables: Staff User, Category, Menu Item, Ingredients, Menu Item Ingredient, Customer Order, Order Item, Payment | `src/**/*.entity.ts`, `database/schema.sql` |
| Activity 05 — REST API design | 38 endpoints under `/api/v1`, role access, `{page, limit, total, data}` lists, standard error body | All controllers, `postman/` |
| Activity 06 — Authentication & security | Login → JWT (user id, role, expiry), password hashing, RBAC, input validation, rate limiting | `src/auth`, `src/common/guards`, `main.ts` |

## Tech stack

| Component | Technology |
|---|---|
| Backend framework | NestJS 11 |
| ORM | TypeORM 0.3 |
| Database | MySQL 8 (MariaDB 10.6+ also works) |
| Authentication | JWT (`@nestjs/jwt`) + bcrypt password hashing |
| Validation | class-validator / class-transformer |
| Rate limiting | `@nestjs/throttler` |
| API testing | Postman (collection in `postman/`) |

## Getting started

**Requirements:** Node.js 20+ and MySQL 8 running locally.

```bash
# 1. Install packages
npm install

# 2. Create the database
mysql -u root -p -e "CREATE DATABASE restaurant_db CHARACTER SET utf8mb4;"

# 3. Configure environment
cp .env.example .env        # then set DB_PASSWORD and JWT_SECRET

# 4. Create the tables and sample data (staff accounts, menu, ingredients, recipes)
npm run seed

# 5. Run the API
npm run start:dev           # http://localhost:3000/api/v1
```

With `DB_SYNC=true`, TypeORM creates the tables from the entities. To create them by hand instead, run `database/schema.sql` and set `DB_SYNC=false`.

### Seeded accounts

All seeded accounts use the password **`Password123`**.

| Username | Role | Can do |
|---|---|---|
| `admin` | Admin | Manage staff accounts; allowed on every route |
| `manager` | Manager | Menu, categories, recipes, cancel orders, sales reports |
| `waiter` | Waiter | Place orders, add/change order items, mark served |
| `kitchen` | Kitchen | View orders and recipes, start preparing |
| `cashier` | Cashier | Record payments, remove order items |
| `inventory` | Inventory | Add ingredients, update stock |

## Database design (Activity 04)

```mermaid
erDiagram
    STAFF_USER ||--o{ CUSTOMER_ORDER : "takes"
    STAFF_USER ||--o{ PAYMENT : "records"
    CATEGORY ||--o{ MENU_ITEM : "groups"
    MENU_ITEM ||--o{ MENU_ITEM_INGREDIENT : "recipe"
    INGREDIENT ||--o{ MENU_ITEM_INGREDIENT : "used in"
    CUSTOMER_ORDER ||--|{ ORDER_ITEM : "contains"
    MENU_ITEM ||--o{ ORDER_ITEM : "ordered as"
    CUSTOMER_ORDER ||--o| PAYMENT : "paid by"

    STAFF_USER { int user_id PK; string full_name; string username UK; string password_hash; enum role; string email UK; bool is_active }
    CATEGORY { int category_id PK; string category_name UK; string description }
    MENU_ITEM { int menu_item_id PK; int category_id FK; string item_name UK; decimal price; bool is_available }
    INGREDIENT { int ingredient_id PK; string ingredient_name UK; string unit; decimal stock_quantity; decimal reorder_level }
    MENU_ITEM_INGREDIENT { int menu_item_ingredient_id PK; int menu_item_id FK; int ingredient_id FK; decimal quantity_used }
    CUSTOMER_ORDER { int order_id PK; int user_id FK; int table_number; enum order_type; enum order_status; datetime order_date; decimal total_amount }
    ORDER_ITEM { int order_item_id PK; int order_id FK; int menu_item_id FK; int quantity; decimal unit_price; decimal sub_total }
    PAYMENT { int payment_id PK; int order_id FK_UK; int user_id FK; enum payment_method; decimal amount_paid; datetime payment_date; string reference_no }
```

**Design notes**
- `menu_item_ingredient` is the junction table that resolves the many-to-many between menu items and ingredients (the recipe), with a unique (`menu_item_id`, `ingredient_id`) pair.
- `order_item.unit_price` stores the price at the time of ordering, so changing a menu price later doesn't change old orders.
- `payment.order_id` is unique, which makes Order–Payment one-to-one.
- Foreign keys use `RESTRICT` where deleting would lose history (a category with menu items, a menu item that was ordered), and `CASCADE` for child rows that belong to the parent (order items, recipe rows).

## REST API (Activity 05)

Base URL: `http://localhost:3000/api/v1` · Send `Authorization: Bearer <token>` on every non-public route.

| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 1 | POST | `/auth/login` | Log in, returns a JWT | Public |
| 2 | GET | `/auth/me` | Logged-in user's profile | Any logged-in user |
| 3 | GET | `/staff-users` | List staff accounts | Admin |
| 4 | GET | `/staff-users/{userId}` | Get one staff account | Admin |
| 5 | POST | `/staff-users` | Register a staff account | Admin |
| 6 | PATCH | `/staff-users/{userId}` | Change role / details / password, or deactivate | Admin |
| 7 | GET | `/categories` | List categories | Public |
| 8 | GET | `/categories/{categoryId}` | Get one category | Public |
| 9 | POST | `/categories` | Add a category | Manager |
| 10 | PUT | `/categories/{categoryId}` | Replace a category | Manager |
| 11 | DELETE | `/categories/{categoryId}` | Remove an unused category | Manager |
| 12 | GET | `/menu-items` | List the menu | Public |
| 13 | GET | `/menu-items?categoryId=2&isAvailable=true` | Available items in one category | Public |
| 14 | GET | `/menu-items/{menuItemId}` | Get one menu item | Public |
| 15 | POST | `/menu-items` | Add a menu item | Manager |
| 16 | PUT | `/menu-items/{menuItemId}` | Replace all details | Manager |
| 17 | PATCH | `/menu-items/{menuItemId}` | Update selected fields (price, availability) | Manager |
| 18 | DELETE | `/menu-items/{menuItemId}` | Remove a menu item (never ordered) | Manager |
| 19 | GET | `/menu-items/{menuItemId}/ingredients` | Get a recipe | Manager, Kitchen |
| 20 | POST | `/menu-items/{menuItemId}/ingredients` | Add an ingredient to a recipe | Manager |
| 21 | PATCH | `/menu-items/{menuItemId}/ingredients/{ingredientId}` | Change quantity used per serving | Manager |
| 22 | DELETE | `/menu-items/{menuItemId}/ingredients/{ingredientId}` | Remove an ingredient from a recipe | Manager |
| 23 | GET | `/ingredients` | List ingredients and stock | Inventory, Manager |
| 24 | GET | `/ingredients?lowStock=true` | Ingredients at or below reorder level | Inventory, Manager |
| 25 | GET | `/ingredients/{ingredientId}` | Get one ingredient | Inventory, Manager |
| 26 | POST | `/ingredients` | Add an ingredient | Inventory |
| 27 | PATCH | `/ingredients/{ingredientId}` | Update stock or reorder level | Inventory |
| 28 | DELETE | `/ingredients/{ingredientId}` | Remove an unused ingredient | Manager |
| 29 | GET | `/orders` | List orders | Waiter, Kitchen, Cashier, Manager |
| 30 | GET | `/orders?orderStatus=Pending&orderType=Dine-In` | Filter by status and type | Waiter, Kitchen, Cashier, Manager |
| 31 | GET | `/orders/{orderId}` | One order with its items | Waiter, Kitchen, Cashier, Manager |
| 32 | POST | `/orders` | Place an order | Waiter |
| 33 | PATCH | `/orders/{orderId}` | Update status (Pending → Preparing → Served) | Waiter, Kitchen |
| 34 | DELETE | `/orders/{orderId}` | Cancel an unpaid order | Manager |
| 35 | GET | `/orders/{orderId}/items` | Line items of an order | Waiter, Kitchen, Cashier, Manager |
| 36 | POST | `/orders/{orderId}/items` | Add an item to an order | Waiter |
| 37 | PATCH | `/orders/{orderId}/items/{orderItemId}` | Change an item's quantity | Waiter |
| 38 | DELETE | `/orders/{orderId}/items/{orderItemId}` | Remove an item from an order | Cashier |
| 39 | POST | `/payments` | Record a payment (marks order Paid) | Cashier |
| 40 | GET | `/payments` | List payments | Cashier, Manager |
| 41 | GET | `/payments?from=2026-10-01&to=2026-10-31` | Payments in a date range, with total sales | Manager |
| 42 | GET | `/payments/{paymentId}` | Get one payment | Cashier, Manager |

That is **38 distinct routes** (15 GET, 9 POST, 2 PUT, 6 PATCH, 6 DELETE); rows 13, 24, 30 and 41 are query-filter versions of a list route, listed separately as in Activity 05. All required methods are used: GET, POST, PUT/PATCH, DELETE. Admin passes every role check.

### Status codes

| Code | When |
|---|---|
| 200 OK | Successful read or update |
| 201 Created | Successful POST |
| 204 No Content | Successful DELETE |
| 400 Bad Request | Validation failed, invalid status change, payment less than total |
| 401 Unauthorized | Missing, invalid or expired token; wrong login; deactivated account |
| 403 Forbidden | Logged in, but the role isn't allowed |
| 404 Not Found | Record doesn't exist |
| 409 Conflict | Duplicate name, record still in use, order already paid, editing a non-Pending order, not enough stock |
| 422 Unprocessable Entity | Referenced category / menu item doesn't exist or is unavailable |
| 429 Too Many Requests | Rate limit hit |

### Response formats

Lists:
```json
{ "page": 1, "limit": 20, "total": 6, "data": [ { "userId": 1, "fullName": "Rodelyn De Paz", "username": "admin", "role": "Admin" } ] }
```

Errors (every error uses this shape):
```json
{
  "success": false,
  "statusCode": 403,
  "message": "Access denied. Allowed roles: Admin",
  "errors": ["Access denied. Allowed roles: Admin"],
  "timestamp": "2026-10-21T09:30:00.000Z"
}
```

### Business rules

- **Order lifecycle:** `Pending → Preparing → Served → Paid`. Only `POST /payments` can set `Paid`.
- **Inventory integration:** when the kitchen moves an order to `Preparing`, each ingredient's stock is reduced by *recipe quantity × quantity ordered* in one transaction. If any ingredient is short, nothing is deducted and the API returns 409.
- **Totals are computed by the server** from menu prices, never sent by the client.
- Order items can only be added, changed or removed while the order is `Pending`.
- Payments: amount paid must cover the total; Card and GCash need a `referenceNo`; the response includes the change.
- Paid orders can't be cancelled; used categories, menu items and ingredients can't be deleted (409).

## Security (Activity 06)

| Measure | Implementation |
|---|---|
| Password hashing | bcrypt (10 salt rounds). Only `password_hash` is stored and it's excluded from every query result. |
| JWT authentication | `POST /auth/login` returns a signed token with user id, role and expiry (`JWT_EXPIRES_IN`, default 1h). A global guard rejects missing, tampered or expired tokens with 401. Routes marked `@Public()` skip it. |
| Role-based access control | `@Roles(...)` on each route + global `RolesGuard` → 403 when the role isn't allowed. |
| Input validation | Global `ValidationPipe` with DTOs: types, ranges, enums, password strength (8+ chars, upper, lower, number). Unknown fields are rejected (`forbidNonWhitelisted`), so a client can't sneak in fields like `role` or `totalAmount`. TypeORM uses parameterized queries against SQL injection. |
| Rate limiting | 100 requests/min per client overall; **10 login attempts/min** on `/auth/login` against password guessing (429). |
| Account control | Deactivated accounts can't log in; an admin can't deactivate their own account. Login gives the same message for an unknown user and a wrong password. |
| HTTPS | Terminate TLS at the deployment's reverse proxy (e.g. Nginx); the API itself runs on HTTP for local development. |

Authentication answers "who are you?" (fails with 401); authorization answers "what are you allowed to do?" (fails with 403). Authentication always runs first.

## Testing with Postman

1. Import `postman/Restaurant-API.postman_collection.json`.
2. Start the API and make sure you ran `npm run seed`.
3. Open the collection → **Run** → run all folders in order.

The 68 requests log in as every role (tokens are saved automatically), go through every endpoint, follow a full order from placing it to payment, and finish with security tests (401, 403, 400, 404, 409, 422). Every request has a test on its status code; errors are also checked for the standard error format. The collection can be re-run; it uses unique names on each run.

From the command line: `npx newman run postman/Restaurant-API.postman_collection.json`

## Project structure

```
src/
├── main.ts                  # global prefix, ValidationPipe, error filter
├── app.module.ts            # DB, JWT, rate limiter, global guards
├── auth/                    # login, profile
├── staff-users/             # StaffUser entity + CRUD
├── categories/              # Category entity + CRUD
├── menu-items/              # MenuItem + MenuItemIngredient (recipes)
├── ingredients/             # Ingredient entity + stock
├── orders/                  # CustomerOrder + OrderItem, status flow, stock deduction
├── payments/                # Payment entity, sales report
├── common/                  # roles, guards, decorators, error filter, pagination
└── database/                # TypeORM options, seed script
database/schema.sql          # MySQL DDL for all 8 tables
postman/                     # Postman collection
```

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Restaurant Ordering API - ITEC 116 final project"
git branch -M main
git remote add origin https://github.com/<your-username>/restaurant-ordering-api.git
git push -u origin main
```

`.env` is in `.gitignore`, so your database password and JWT secret are not uploaded.
