# PDF Explainer Frontend - Complete Implementation Prompt

## Project Overview

Build a modern React/Next.js frontend for the PDF Explainer SaaS application. This app allows users to upload PDFs, highlight text, and get AI-powered explanations at different difficulty levels.

**IMPORTANT:** Keep the existing user interface exactly as-is. Do not change any existing UI components or layouts for the user role. Only add new functionality where specified.

**Backend API Base URL:** `http://localhost:5000/api` (dev) or `https://your-render-url.onrender.com/api` (prod)

---

## Pricing Plans (INR - Indian Rupees)

| Plan           | Price      | Page Limit/Month | Features                                                                            |
| -------------- | ---------- | ---------------- | ----------------------------------------------------------------------------------- |
| **Free**       | ₹0         | 10 pages         | Basic AI explanations, 1 PDF at a time, Standard processing                         |
| **Starter**    | ₹199/month | 50 pages         | Advanced AI explanations, Unlimited bookmarks, Priority processing, Email support   |
| **Pro**        | ₹299/month | 100 pages        | All Starter features + Export to PDF/CSV, Custom difficulty modes, Priority support |
| **Enterprise** | Admin Only | Unlimited        | All features, Admin dashboard, User management, Analytics, API access               |

**Note:** Admins are automatically granted Enterprise plan access with unlimited usage.

---

## Tech Stack Requirements

- **Framework:** Next.js 14+ (App Router) with JavaScript (NO TypeScript)
- **Styling:** Tailwind CSS + shadcn/ui components
- **State Management:** Zustand or React Context
- **HTTP Client:** Axios with interceptors for auth
- **PDF Viewer:** react-pdf or @react-pdf-viewer/core
- **Forms:** React Hook Form + Yup validation (or simple form handling)
- **Auth Storage:** HTTP-only cookies preferred, or localStorage for tokens
- **Payment Gateway:** Razorpay (for INR payments) - Free tier requires no payment

---

## Data Structures (JavaScript Objects)

Use these object shapes for API requests/responses. For editor autocomplete, use JSDoc comments.

```javascript
// ==================== USER & AUTH ====================
/**
 * @typedef {Object} User
 * @property {string} id - UUID
 * @property {string} email
 * @property {string|null} full_name
 * @property {'user'|'admin'} role
 * @property {'active'|'suspended'|'banned'|'pending'} status
 * @property {'free'|'starter'|'pro'|'enterprise'} subscription_tier
 * @property {string|null} subscription_start_date
 * @property {string|null} subscription_end_date
 * @property {number} monthly_request_count - Pages used this month
 * @property {number} total_request_count - All-time pages
 * @property {string|null} avatar_url
 * @property {boolean} email_verified
 * @property {string} created_at
 * @property {string|null} last_login_at
 */

// Example user object shape:
const userShape = {
  id: 'uuid-string',
  email: 'user@example.com',
  full_name: 'John Doe',
  role: 'user', // or 'admin' (admins get enterprise plan automatically)
  status: 'active',
  subscription_tier: 'free', // 'free' (10 pages), 'starter' (₹199, 50 pages), 'pro' (₹299, 100 pages), 'enterprise' (unlimited, admin only)
  monthly_request_count: 5,
  total_request_count: 25,
  // ... other fields
};

/**
 * @typedef {Object} AuthResponse
 * @property {boolean} success
 * @property {string} message
 * @property {{user: User, accessToken: string, refreshToken: string}} data
 */

// ==================== BOOKMARKS ====================
/**
 * @typedef {Object} Bookmark
 * @property {string} id
 * @property {string} user_id
 * @property {string} highlighted_text
 * @property {string} explanation
 * @property {number|null} page_number
 * @property {string|null} pdf_name
 * @property {string|null} pdf_hash
 * @property {'simple'|'moderate'|'detailed'|'technical'|'eli5'} difficulty_mode
 * @property {string[]} tags
 * @property {boolean} is_favorite
 * @property {string} created_at
 * @property {string} updated_at
 */

// ==================== SUBSCRIPTIONS (Updated Pricing in INR) ====================
/**
 * @typedef {Object} SubscriptionPlan
 * @property {string} id
 * @property {string} name - 'free' | 'starter' | 'pro' | 'enterprise'
 * @property {string} display_name
 * @property {string|null} description
 * @property {number} price_monthly - In INR (₹0, ₹199, ₹299, ₹0 for enterprise)
 * @property {number} price_yearly - In INR (₹0, ₹1999, ₹2999, ₹0 for enterprise)
 * @property {number} monthly_request_limit - Pages allowed (10, 50, 100, -1 for unlimited)
 * @property {string[]} features
 * @property {boolean} is_active
 */

// Subscription Plans Reference:
const PLANS = {
  free: { price: 0, pages: 10, name: 'Free' },
  starter: { price: 199, pages: 50, name: 'Starter' },
  pro: { price: 299, pages: 100, name: 'Professional' },
  enterprise: { price: 0, pages: -1, name: 'Enterprise (Admin Only)' }
};

/**
 * @typedef {Object} UsageStats
 * @property {number} monthly_request_count - Pages used
 * @property {number} monthly_limit - Max pages allowed (10/50/100/-1)
 * @property {number} remaining_requests - Pages remaining
 * @property {string} reset_date - When counter resets
 * @property {string} subscription_tier
 * @property {string|null} subscription_end_date
 */

// ==================== EXPLANATIONS ====================
/**
 * @typedef {Object} ExplainRequest
 * @property {string} text - Selected text to explain
 * @property {'simple'|'moderate'|'detailed'|'technical'|'eli5'} [difficulty]
 * @property {string} [context] - Additional context
 * @property {string} [pdf_name]
 */

/**
 * @typedef {Object} ExplainResponse
 * @property {boolean} success
 * @property {{explanation: string, difficulty: string, tokens_used: number, remaining_requests: number}} data
 */

/**
 * @typedef {Object} ExplanationHistory
 * @property {string} id
 * @property {string} original_text
 * @property {string} explanation
 * @property {string} difficulty_mode
 * @property {string|null} context
 * @property {string|null} pdf_name
 * @property {number} tokens_used
 * @property {number} response_time_ms
 * @property {string} created_at
 */

// ==================== PDF SESSIONS ====================
/**
 * @typedef {Object} PdfSession
 * @property {string} id
 * @property {string} file_name
 * @property {string} file_hash
 * @property {number} file_size
 * @property {number|null} page_count
 * @property {number} last_page_viewed
 * @property {number} total_explanations
 * @property {string} created_at
 * @property {string} updated_at
 */

// ==================== FEEDBACK ====================
/**
 * @typedef {Object} Feedback
 * @property {string} id
 * @property {string|null} explanation_id
 * @property {number} rating - 1 to 5
 * @property {'bug'|'feature'|'general'|'explanation_quality'} feedback_type
 * @property {string|null} comment
 * @property {string} created_at
 */

// ==================== ADMIN ====================
/**
 * @typedef {Object} AdminStats
 * @property {number} total_users
 * @property {number} active_users
 * @property {number} total_explanations
 * @property {number} total_bookmarks
 * @property {Object.<string, number>} users_by_tier
 * @property {Object.<string, number>} users_by_status
 */

// ==================== COMMON ====================
/**
 * @typedef {Object} Pagination
 * @property {number} page
 * @property {number} limit
 * @property {number} total
 * @property {number} totalPages
 */

/**
 * @typedef {Object} ApiResponse
 * @property {boolean} success
 * @property {string} [message]
 * @property {*} [data]
 * @property {string} [error]
 * @property {{field: string, message: string}[]} [errors]
 */
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  errors?: Array<{ field: string; message: string }>;
}

interface ApiError {
  success: false;
  error: string;
  message?: string;
}
```

---

## API Endpoints Reference

### Authentication (`/api/auth`)

| Method | Endpoint                    | Body                              | Response                        | Description                    |
| ------ | --------------------------- | --------------------------------- | ------------------------------- | ------------------------------ |
| POST   | `/auth/register`            | `{ email, password, full_name? }` | `AuthResponse`                  | Register new user              |
| POST   | `/auth/login`               | `{ email, password }`             | `AuthResponse`                  | Login user                     |
| POST   | `/auth/logout`              | -                                 | `{ success, message }`          | Logout (requires auth header)  |
| POST   | `/auth/refresh-token`       | `{ refreshToken }`                | `{ accessToken, refreshToken }` | Refresh access token           |
| POST   | `/auth/forgot-password`     | `{ email }`                       | `{ success, message }`          | Send reset email               |
| POST   | `/auth/reset-password`      | `{ token, password }`             | `{ success, message }`          | Reset password                 |
| GET    | `/auth/verify-email/:token` | -                                 | `{ success, message }`          | Verify email address           |
| GET    | `/auth/me`                  | -                                 | `{ user: User }`                | Get current authenticated user |

### User (`/api/users`) - Requires Auth

| Method | Endpoint                 | Body                               | Response                | Description          |
| ------ | ------------------------ | ---------------------------------- | ----------------------- | -------------------- |
| GET    | `/users/profile`         | -                                  | `{ user: User }`        | Get user profile     |
| PATCH  | `/users/profile`         | `{ full_name?, avatar_url? }`      | `{ user: User }`        | Update profile       |
| PATCH  | `/users/change-password` | `{ currentPassword, newPassword }` | `{ success, message }`  | Change password      |
| DELETE | `/users/account`         | `{ password }`                     | `{ success, message }`  | Delete account       |
| GET    | `/users/usage-stats`     | -                                  | `{ stats: UsageStats }` | Get usage statistics |

### Bookmarks (`/api/bookmarks`) - Requires Auth

| Method | Endpoint            | Body/Query                                        | Response                 | Description                   |
| ------ | ------------------- | ------------------------------------------------- | ------------------------ | ----------------------------- |
| GET    | `/bookmarks`        | `?page=1&limit=20&search=&pdf_hash=&is_favorite=` | `BookmarksResponse`      | List bookmarks                |
| POST   | `/bookmarks`        | `CreateBookmarkRequest`                           | `{ bookmark: Bookmark }` | Create bookmark               |
| GET    | `/bookmarks/export` | `?format=pdf` or `?format=csv`                    | File download            | Export bookmarks (PDF or CSV) |
| GET    | `/bookmarks/:id`    | -                                                 | `{ bookmark: Bookmark }` | Get single bookmark           |
| PATCH  | `/bookmarks/:id`    | `Partial<CreateBookmarkRequest>`                  | `{ bookmark: Bookmark }` | Update bookmark               |
| DELETE | `/bookmarks/:id`    | -                                                 | `{ success, message }`   | Delete bookmark               |
| DELETE | `/bookmarks/bulk`   | `{ ids: string[] }`                               | `{ success, message }`   | Bulk delete bookmarks         |

### Subscriptions (`/api/subscriptions`)

| Method | Endpoint                     | Body                            | Response                               | Description                 |
| ------ | ---------------------------- | ------------------------------- | -------------------------------------- | --------------------------- |
| GET    | `/subscriptions/plans`       | -                               | `{ plans: SubscriptionPlan[] }`        | List all plans (public)     |
| POST   | `/subscriptions/upgrade`     | `{ plan_name, payment_token? }` | `{ success, message, user }`           | Upgrade subscription (auth) |
| POST   | `/subscriptions/cancel`      | -                               | `{ success, message }`                 | Cancel subscription (auth)  |
| GET    | `/subscriptions/check-limit` | -                               | `{ canMakeRequest, remaining, limit }` | Check request limit (auth)  |

### Explain (`/api/explain`) - Requires Auth

| Method | Endpoint           | Body                          | Response                                        | Description                   |
| ------ | ------------------ | ----------------------------- | ----------------------------------------------- | ----------------------------- |
| POST   | `/explain`         | `ExplainRequest`              | `ExplainResponse`                               | Get AI explanation            |
| POST   | `/explain/bulk`    | `{ items: ExplainRequest[] }` | `{ explanations: ExplainResponse[] }`           | Bulk explanations (Pro+ only) |
| GET    | `/explain/history` | `?page=1&limit=20`            | `{ history: ExplanationHistory[], pagination }` | Get explanation history       |

### PDF (`/api/pdf`) - Requires Auth

| Method | Endpoint            | Body                       | Response                                 | Description       |
| ------ | ------------------- | -------------------------- | ---------------------------------------- | ----------------- |
| POST   | `/pdf/upload`       | FormData with `file` field | `UploadPdfResponse`                      | Upload PDF        |
| GET    | `/pdf/sessions`     | `?page=1&limit=20`         | `{ sessions: PdfSession[], pagination }` | List PDF sessions |
| DELETE | `/pdf/sessions/:id` | -                          | `{ success, message }`                   | Delete session    |

### Feedback (`/api/feedback`) - Requires Auth

| Method | Endpoint    | Body                    | Response                 | Description     |
| ------ | ----------- | ----------------------- | ------------------------ | --------------- |
| POST   | `/feedback` | `CreateFeedbackRequest` | `{ feedback: Feedback }` | Submit feedback |

### Admin (`/api/admin`) - Requires Admin Role

| Method | Endpoint                        | Body/Query                               | Response                   | Description          |
| ------ | ------------------------------- | ---------------------------------------- | -------------------------- | -------------------- |
| GET    | `/admin/stats/overview`         | -                                        | `{ stats: AdminStats }`    | Dashboard statistics |
| GET    | `/admin/stats/usage`            | `?start_date=&end_date=`                 | `{ usage: [...] }`         | Usage analytics      |
| GET    | `/admin/users`                  | `?page=1&limit=20&search=&role=&status=` | `{ users, pagination }`    | List all users       |
| GET    | `/admin/users/:id`              | -                                        | `{ user: AdminUser }`      | Get user details     |
| PATCH  | `/admin/users/:id/status`       | `{ status }`                             | `{ user }`                 | Update user status   |
| PATCH  | `/admin/users/:id/subscription` | `{ subscription_tier }`                  | `{ user }`                 | Update subscription  |
| PATCH  | `/admin/users/:id/role`         | `{ role }`                               | `{ user }`                 | Update user role     |
| DELETE | `/admin/users/:id`              | -                                        | `{ success, message }`     | Delete user          |
| GET    | `/admin/feedback`               | `?page=1&limit=20`                       | `{ feedback, pagination }` | All user feedback    |
| GET    | `/admin/logs`                   | `?page=1&limit=50`                       | `{ logs, pagination }`     | Admin action logs    |

---

## Pages to Implement

### Public Pages

1. **Landing Page (`/`)** - Hero, features, pricing preview, CTA
2. **Login (`/login`)** - Email/password form, forgot password link
3. **Register (`/register`)** - Registration form with validation
4. **Forgot Password (`/forgot-password`)** - Email input form
5. **Reset Password (`/reset-password?token=xxx`)** - New password form
6. **Pricing (`/pricing`)** - All subscription plans with features comparison
7. **Verify Email (`/verify-email/:token`)** - Email verification handler

### Authenticated Pages

8. **Dashboard (`/dashboard`)** - Usage stats, recent explanations, quick actions
9. **PDF Viewer (`/pdf/:sessionId`)** - Full PDF viewer with text selection and explanation panel
10. **Upload PDF (`/upload`)** - Drag & drop PDF upload
11. **Bookmarks (`/bookmarks`)** - List, search, filter, favorite bookmarks
12. **History (`/history`)** - Explanation history with search
13. **Profile (`/profile`)** - User settings, password change, account deletion
14. **Subscription (`/subscription`)** - Current plan, upgrade options, usage stats

### Admin Pages (role === 'admin')

15. **Admin Dashboard (`/admin`)** - Stats overview, charts
16. **User Management (`/admin/users`)** - User list with actions
17. **Feedback Management (`/admin/feedback`)** - All user feedback
18. **System Logs (`/admin/logs`)** - Admin action logs

---

## Core Components to Build

### Layout Components

- `<Navbar />` - Logo, nav links, user menu, auth buttons
- `<Sidebar />` - Dashboard navigation
- `<Footer />` - Links, copyright
- `<AuthLayout />` - Wrapper for auth pages
- `<DashboardLayout />` - Wrapper with sidebar for authenticated pages
- `<AdminLayout />` - Wrapper for admin pages

### Auth Components

- `<LoginForm />` - With validation and error handling
- `<RegisterForm />` - With password strength indicator
- `<ForgotPasswordForm />`
- `<ResetPasswordForm />`
- `<ProtectedRoute />` - HOC/wrapper for auth-required pages
- `<AdminRoute />` - HOC/wrapper for admin-only pages

### PDF Components

- `<PdfUploader />` - Drag & drop with progress
- `<PdfViewer />` - Renders PDF pages with zoom, page navigation
- `<TextSelectionHandler />` - Detects text selection in PDF
- `<ExplanationPanel />` - Side panel showing explanation with difficulty selector
- `<DifficultySelector />` - Dropdown: simple, moderate, detailed, technical, eli5
- `<SaveBookmarkButton />` - Save current explanation as bookmark

### Bookmark Components

- `<BookmarkList />` - Paginated list with search
- `<BookmarkCard />` - Single bookmark display
- `<BookmarkFilters />` - Filter by PDF, favorites, tags
- `<BookmarkExport />` - Export buttons (PDF/CSV)
- `<TagInput />` - Tag editing for bookmarks

### Dashboard Components

- `<UsageCard />` - Shows requests used/remaining
- `<RecentExplanations />` - Last 5 explanations
- `<QuickExplain />` - Text input for quick explanation without PDF
- `<SubscriptionBadge />` - Shows current tier

### Subscription Components

- `<PlanCard />` - Single plan display with features
- `<PlanComparison />` - Side-by-side plan comparison
- `<UpgradeModal />` - Upgrade confirmation with payment
- `<UsageProgress />` - Visual progress bar of usage

### Admin Components

- `<StatsCard />` - Single stat with icon
- `<UserTable />` - Paginated user list with actions
- `<UserEditModal />` - Edit user role/status/tier
- `<FeedbackTable />` - Feedback list with status
- `<LogsTable />` - Admin logs list
- `<UsageChart />` - Chart showing usage over time

### Common Components

- `<Button />` - Primary, secondary, danger variants
- `<Input />` - Form input with label and error
- `<Modal />` - Reusable modal wrapper
- `<Spinner />` - Loading indicator
- `<Toast />` - Notification toasts
- `<Pagination />` - Page navigation
- `<EmptyState />` - Empty list states
- `<ErrorBoundary />` - Error handling wrapper
- `<Avatar />` - User avatar with fallback

---

## API Service Layer

Create an axios instance with interceptors:

```javascript
// services/api.js
import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

// Request interceptor - add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handle 401, refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const refreshToken = localStorage.getItem("refreshToken");
      if (refreshToken) {
        try {
          const { data } = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/auth/refresh-token`,
            { refreshToken },
          );
          localStorage.setItem("accessToken", data.data.accessToken);
          localStorage.setItem("refreshToken", data.data.refreshToken);
          error.config.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api.request(error.config);
        } catch {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
```

Create service modules (all .js files):

```javascript
// services/auth.service.js
// services/user.service.js
// services/bookmark.service.js
// services/subscription.service.js
// services/explain.service.js
// services/pdf.service.js
// services/feedback.service.js
// services/admin.service.js
```

---

## State Management (Zustand Store - JavaScript)

```javascript
// stores/authStore.js
import { create } from 'zustand';
import api from '../services/api';

const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('accessToken', data.data.accessToken);
    localStorage.setItem('refreshToken', data.data.refreshToken);
    set({ user: data.data.user, isAuthenticated: true });
  },

  logout: async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch (e) { /* ignore */ }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({ user: null, isAuthenticated: false });
  },

  refreshUser: async () => {
    try {
      const { data } = await api.get('/users/profile');
      set({ user: data.data.user, isAuthenticated: true, isLoading: false });
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  // Check if user has remaining requests (based on subscription)
  hasRemainingRequests: () => {
    const { user } = get();
    if (!user) return false;
    if (user.role === 'admin') return true; // Admins have unlimited
    const limits = { free: 10, starter: 50, pro: 100, enterprise: -1 };
    const limit = limits[user.subscription_tier] || 10;
    return limit === -1 || user.monthly_request_count < limit;
  }
}));

export default useAuthStore;

// stores/pdfStore.js
import { create } from 'zustand';
import api from '../services/api';

const usePdfStore = create((set, get) => ({
  currentSession: null,
  selectedText: '',
  currentExplanation: null,
  difficulty: 'moderate',
  isExplaining: false,

  setSelectedText: (text) => set({ selectedText: text }),
  setDifficulty: (difficulty) => set({ difficulty }),

  explain: async () => {
    const { selectedText, difficulty } = get();
    if (!selectedText) return;

    set({ isExplaining: true });
    try {
      const { data } = await api.post('/explain', { text: selectedText, difficulty });
      set({ currentExplanation: data.data.explanation, isExplaining: false });
      return data.data;
    } catch (error) {
      set({ isExplaining: false });
      throw error;
    }
  }
}));

export default usePdfStore;

// stores/bookmarkStore.js
import { create } from 'zustand';
import api from '../services/api';

const useBookmarkStore = create((set) => ({
  bookmarks: [],
  isLoading: false,
  pagination: null,

  fetchBookmarks: async (filters = {}) => {
    set({ isLoading: true });
    const params = new URLSearchParams(filters).toString();
    const { data } = await api.get(`/bookmarks?${params}`);
    set({
      bookmarks: data.data.bookmarks,
      pagination: data.data.pagination,
      isLoading: false
    });
  },

  addBookmark: async (bookmarkData) => {
    const { data } = await api.post('/bookmarks', bookmarkData);
    set((state) => ({ bookmarks: [data.data.bookmark, ...state.bookmarks] }));
  },

  toggleFavorite: async (id) => {
    const { data } = await api.put(`/bookmarks/${id}/favorite`);
    set((state) => ({
      bookmarks: state.bookmarks.map(b => b.id === id ? data.data.bookmark : b)
    }));
  },

  deleteBookmark: async (id) => {
    await api.delete(`/bookmarks/${id}`);
    set((state) => ({ bookmarks: state.bookmarks.filter(b => b.id !== id) }));
  }
}));

export default useBookmarkStore;
```

---

## Key Features to Implement

### 1. PDF Text Selection & Explanation

- User selects text in PDF viewer
- Selected text appears in side panel
- User selects difficulty level
- Click "Explain" to get AI explanation
- Option to save as bookmark

### 2. Smart Usage Tracking (Based on New Pricing)

- Show remaining pages prominently (e.g., "5/10 pages used")
- Free users: 10 pages/month
- Starter users (₹199): 50 pages/month
- Pro users (₹299): 100 pages/month
- Admins: Unlimited (enterprise plan)
- Warn when approaching limit (80%, 90%, 100%)
- Block requests when limit reached with upgrade CTA
- Reset counter display (days until reset)

### 3. Subscription Flow with Razorpay (INR Payments)

- Clear plan comparison table showing ₹199/₹299 pricing
- Free tier requires no payment - instant access
- Razorpay integration for paid plans (Starter ₹199, Pro ₹299)
- Upgrade modal with Razorpay checkout
- Payment success/failure handling
- Downgrade/cancel flow (reverts to free tier)
- Admins automatically get enterprise plan (no payment needed)

**Razorpay Integration Example:**

```javascript
// components/subscription/RazorpayButton.jsx
import { useCallback } from "react";
import api from "../../services/api";

export default function RazorpayButton({ plan, onSuccess }) {
  const handlePayment = useCallback(async () => {
    // Create order on backend
    const { data } = await api.post("/subscriptions/create-order", {
      plan_name: plan.name,
    });

    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: plan.price_monthly * 100, // in paise
      currency: "INR",
      name: "PDF Explainer",
      description: `${plan.display_name} Plan - Monthly`,
      order_id: data.data.order_id,
      handler: async (response) => {
        // Verify payment on backend
        await api.post("/subscriptions/verify-payment", {
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          plan_name: plan.name,
        });
        onSuccess();
      },
      prefill: {
        email: user.email,
        name: user.full_name,
      },
      theme: { color: "#3B82F6" },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  }, [plan, onSuccess]);

  return (
    <button onClick={handlePayment} className="btn-primary">
      Subscribe for ₹{plan.price_monthly}/month
    </button>
  );
}
```

### 4. Bookmark Organization

- Search across all bookmarks
- Filter by PDF, tags, favorites
- Quick favorite toggle
- Bulk export to PDF/CSV
- Tag management

### 5. History Management

- View past explanations
- Re-explain with different difficulty
- Delete individual items
- Clear all history

---

## Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_APP_NAME=PDF Explainer
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
```

---

## File Structure (JavaScript - NO TypeScript)

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.jsx
│   │   ├── register/page.jsx
│   │   ├── forgot-password/page.jsx
│   │   └── reset-password/page.jsx
│   ├── (dashboard)/
│   │   ├── dashboard/page.jsx
│   │   ├── pdf/[id]/page.jsx
│   │   ├── upload/page.jsx
│   │   ├── bookmarks/page.jsx
│   │   ├── history/page.jsx
│   │   ├── profile/page.jsx
│   │   └── subscription/page.jsx
│   ├── (admin)/
│   │   ├── admin/page.jsx
│   │   ├── admin/users/page.jsx
│   │   ├── admin/feedback/page.jsx
│   │   └── admin/logs/page.jsx
│   ├── pricing/page.jsx
│   ├── verify-email/[token]/page.jsx
│   ├── layout.jsx
│   └── page.jsx
├── components/
│   ├── layout/
│   ├── auth/
│   ├── pdf/
│   ├── bookmarks/
│   ├── dashboard/
│   ├── subscription/
│   ├── admin/
│   └── ui/
├── services/
│   ├── api.js
│   ├── auth.service.js
│   ├── user.service.js
│   ├── bookmark.service.js
│   ├── subscription.service.js
│   ├── explain.service.js
│   ├── pdf.service.js
│   ├── feedback.service.js
│   └── admin.service.js
├── stores/
│   ├── authStore.js
│   ├── pdfStore.js
│   └── bookmarkStore.js
├── hooks/
│   ├── useAuth.js
│   ├── useBookmarks.js
│   └── usePdf.js
├── lib/
│   └── utils.js
└── styles/
    └── globals.css
```

---

## Important Implementation Notes

1. **Auth Headers**: Always send `Authorization: Bearer <token>` for protected routes
2. **Error Handling**: All API errors return `{ success: false, error: "message" }`
3. **Pagination**: Use `?page=1&limit=20` query params, response includes `pagination` object
4. **File Upload**: Use `multipart/form-data` for PDF uploads, field name is `pdf`
5. **Rate Limiting**: API has rate limits, handle 429 responses gracefully
6. **Token Refresh**: Access tokens expire in 7 days, refresh tokens in 30 days
7. **CORS**: Backend allows configured origins, ensure frontend URL is whitelisted
8. **Admin Privileges**: Users with `role: 'admin'` automatically have enterprise plan (unlimited pages). Do NOT show payment/upgrade options to admins.
9. **Page Limits**: Free=10, Starter=50, Pro=100, Enterprise=-1 (unlimited). Check `monthly_request_count` against these limits.
10. **Currency**: All prices are in INR (₹). Use Razorpay for payment processing.

---

## Admin Role Handling

```javascript
// Check if user is admin
const isAdmin = user?.role === "admin";

// Admins get unlimited access - skip payment flows
if (isAdmin) {
  // Show admin dashboard link
  // Hide upgrade/payment buttons
  // Show "Unlimited" instead of page count
}

// Check remaining pages
const getPageLimit = (tier) => {
  const limits = { free: 10, starter: 50, pro: 100, enterprise: -1 };
  return limits[tier] || 10;
};

const hasRemainingPages = (user) => {
  if (user.role === "admin") return true;
  const limit = getPageLimit(user.subscription_tier);
  return limit === -1 || user.monthly_request_count < limit;
};
```

---

## UI/UX Guidelines

- Use a clean, modern design with plenty of whitespace
- Primary color: Blue (#3B82F6) for actions
- Success: Green (#10B981), Error: Red (#EF4444), Warning: Yellow (#F59E0B)
- Show loading states for all async operations
- Disable buttons during API calls
- Show toast notifications for success/error feedback
- Mobile-responsive design (sidebar collapses to hamburger menu)
- Dark mode support (optional but recommended)

---

## Pricing Display Component

```jsx
// components/subscription/PricingTable.jsx
const plans = [
  {
    name: "free",
    displayName: "Free",
    price: 0,
    pages: 10,
    features: ["10 pages/month", "Basic AI explanations", "1 PDF at a time"],
    cta: "Get Started",
    popular: false,
  },
  {
    name: "starter",
    displayName: "Starter",
    price: 199,
    pages: 50,
    features: [
      "50 pages/month",
      "Advanced AI explanations",
      "Unlimited bookmarks",
      "Priority processing",
      "Email support",
    ],
    cta: "Subscribe",
    popular: true,
  },
  {
    name: "pro",
    displayName: "Professional",
    price: 299,
    pages: 100,
    features: [
      "100 pages/month",
      "All Starter features",
      "Export to PDF/CSV",
      "Custom difficulty modes",
      "Priority support",
    ],
    cta: "Subscribe",
    popular: false,
  },
];

// Don't show enterprise plan to regular users - it's admin-only
```

---

## Quick Start Implementation Order

1. **Auth Flow** - Login, Register, Forgot/Reset Password
2. **Dashboard** - Usage stats, quick actions (keep existing UI)
3. **PDF Viewer** - Upload, view, text selection (keep existing UI)
4. **Explain Feature** - AI explanations with difficulty selector
5. **Bookmarks** - Save, list, favorite, export
6. **Pricing/Subscription** - Plan display with Razorpay integration
7. **Profile** - User settings, password change
8. **Admin Panel** - Stats, user management (admin role only)

**IMPORTANT:** Do not modify existing UI components. Replicate the current interface exactly for the user role. Only add new features as specified.
