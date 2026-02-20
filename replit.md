# MODA BLANCO - E-commerce Platform

## Overview

MODA BLANCO is a premium men's fashion e-commerce platform built with a modern full-stack TypeScript architecture. The application features a React frontend with Tailwind CSS styling, an Express backend, and PostgreSQL database. It includes complete shopping functionality (product catalog, cart, checkout), user authentication, and an admin dashboard for inventory and order management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state, local React state for UI
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Build Tool**: Vite with hot module replacement

The frontend follows a pages-based structure under `client/src/pages/` with reusable components in `client/src/components/`. Custom hooks in `client/src/hooks/` abstract API calls and business logic (authentication, cart operations, product fetching).

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Authentication**: Passport.js with local strategy, session-based auth stored in PostgreSQL
- **File Uploads**: Multer for product image handling
- **API Design**: RESTful endpoints defined in `server/routes.ts` with typed route contracts in `shared/routes.ts`

The backend uses a storage abstraction layer (`server/storage.ts`) that provides a clean interface for all database operations, making it easier to test and modify data access patterns.

### Shared Code
The `shared/` directory contains code used by both frontend and backend:
- `schema.ts`: Drizzle database schema definitions with Zod validation schemas
- `routes.ts`: API route contracts with request/response type definitions

### Database Schema
PostgreSQL with tables for:
- Users (authentication with roles: customer/admin)
- Products and Categories (catalog)
- Inventory (stock tracking per product)
- Cart Items (user shopping carts)
- Orders and Order Items (purchase history)
- Audit Logs (admin activity tracking)

### Build System
- Development: Vite dev server with Express middleware integration
- Production: Custom build script (`script/build.ts`) using esbuild for server bundling and Vite for client

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries with automatic migrations via `drizzle-kit`
- **connect-pg-simple**: Session storage in PostgreSQL

### UI Component Libraries
- **shadcn/ui**: Pre-built accessible components based on Radix UI primitives
- **Radix UI**: Headless UI primitives for dialogs, dropdowns, forms, etc.
- **Lucide React**: Icon library
- **Framer Motion**: Animation library

### Authentication & Sessions
- **Passport.js**: Authentication middleware with local username/password strategy
- **express-session**: Session management with PostgreSQL backing store
- **Password Policy**: Min 8 chars, uppercase, lowercase, number, special character required

### Security
- **Rate Limiting**: express-rate-limit on auth (10 login/15min, 5 register/hour) and API (100 req/min)
- **Session Cookies**: httpOnly, secure (production), sameSite=lax, 7-day expiry, custom name "moda.sid"
- **Security Headers**: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy
- **Input Sanitization**: HTML/script tag stripping middleware on all request bodies and query params
- **Image Optimization**: Sharp library compresses uploads to WebP at 80% quality, max 1200px
- **Caching**: In-memory cache for product listings (60s TTL) and categories (5min TTL)
- **Admin Credentials**: admin / ModaBlanco@2025!

### Admin Features
- **Audit Logging**: All admin actions (order status changes, inventory updates, product edits/deletes) logged with user, timestamp, and details
- **Activity Tab**: New admin tab showing chronological audit trail
- **Low Stock Alerts**: Dashboard section highlighting products below 10 units with severity badges
- **API Endpoints**: `/api/admin/audit-logs`, `/api/admin/low-stock`

### Database Indexes
Indexes added on: products(category_id, is_active, sku), orders(user_id, status, created_at), order_items(order_id, product_id), cart_items(user_id), inventory(product_id, quantity), users(username, role), audit_logs(user_id, entity_type, created_at)

### Development Tools
- **Vite**: Frontend build tool and dev server
- **TypeScript**: Full-stack type safety
- **Tailwind CSS**: Utility-first CSS framework
- **Sharp**: Image processing and optimization

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret key for session encryption (defaults to development fallback)