# PDF Explainer Backend

Backend API for the PDF Explainer SaaS application. Built with Node.js, Express, and PostgreSQL.

## Features

- User authentication (JWT-based)
- Subscription management
- Bookmarks system
- AI-powered PDF explanations
- Admin dashboard
- Usage tracking and analytics

## Tech Stack

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: PostgreSQL (Neon)
- **Authentication**: JWT + bcrypt
- **Validation**: express-validator

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database (or Neon account)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd pdf-explainer-backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run database migrations
npm run db:migrate

# Seed initial data
npm run db:seed

# Start development server
npm run dev
```

### Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with hot reload
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed initial data

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh-token` - Refresh access token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `GET /api/auth/verify-email/:token` - Verify email
- `GET /api/auth/me` - Get current user

### Users

- `GET /api/users/profile` - Get user profile
- `PATCH /api/users/profile` - Update profile
- `PATCH /api/users/change-password` - Change password
- `DELETE /api/users/account` - Delete account
- `GET /api/users/usage-stats` - Get usage statistics

### Subscriptions

- `GET /api/subscriptions/plans` - Get all plans
- `POST /api/subscriptions/upgrade` - Upgrade subscription
- `POST /api/subscriptions/cancel` - Cancel subscription
- `GET /api/subscriptions/check-limit` - Check request limit

### Bookmarks

- `GET /api/bookmarks` - List bookmarks
- `POST /api/bookmarks` - Create bookmark
- `GET /api/bookmarks/:id` - Get bookmark
- `PATCH /api/bookmarks/:id` - Update bookmark
- `DELETE /api/bookmarks/:id` - Delete bookmark
- `DELETE /api/bookmarks/bulk` - Bulk delete
- `GET /api/bookmarks/export` - Export bookmarks

### Explanations

- `POST /api/explain` - Get AI explanation
- `POST /api/explain/bulk` - Bulk explanations (Pro+)
- `GET /api/explain/history` - Get history

### PDF Sessions

- `POST /api/pdf/upload` - Upload PDF
- `GET /api/pdf/sessions` - List sessions
- `DELETE /api/pdf/sessions/:id` - Delete session

### Feedback

- `POST /api/feedback` - Submit feedback

### Admin

- `GET /api/admin/users` - List users
- `GET /api/admin/users/:id` - Get user details
- `PATCH /api/admin/users/:id/status` - Update user status
- `PATCH /api/admin/users/:id/subscription` - Update subscription
- `PATCH /api/admin/users/:id/role` - Update role
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/stats/overview` - Dashboard stats
- `GET /api/admin/stats/usage` - Usage analytics
- `GET /api/admin/logs` - Admin activity logs
- `GET /api/admin/feedback` - View feedback

## Environment Variables

See `.env.example` for all required environment variables.

## Deployment

This project is configured for deployment on Render.com. See `render.yaml` for configuration.

## License

ISC
