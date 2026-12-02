# Authentication and authorization (middleware)

This document summarizes the behavior implemented for role-based access middleware and the admin dashboard (issue scope).

## Middleware (src/middleware/auth.js)

- `requireApiLogin()`
  - If no authenticated session user (`req.session.user.id` missing): respond **401 JSON**
    ```json
    { "error": { "code": "unauthenticated", "message": "Authentication is required." } }
    ```
  - Otherwise call `next()`.

- `requirePageLogin()`
  - If not authenticated: redirect to `/login?returnTo=<encoded safe local path>`.
  - Safe path: only relative paths starting with `/` that are not protocol-relative (`//`, `/\\` treated as unsafe → `/`).
  - Otherwise call `next()`.

- `requireApiRole(role)`
  - If not authenticated: **401 JSON** same shape as `requireApiLogin()`.
  - If authenticated but `req.session.user.role !== role`: respond **403 JSON**
    ```json
    { "error": { "code": "forbidden", "message": "You do not have permission to access this resource." } }
    ```
  - Otherwise call `next()`.

- `requirePageRole(role)`
  - If not authenticated: redirect to `/login?returnTo=<encoded safe local path>` (same safety rules).
  - If authenticated but wrong role: redirect to `/403`.
  - Otherwise call `next()`.

## Forbidden page

- `GET /403` renders the forbidden EJS page with HTTP **403** (`src/views/errors/403.ejs`).

## Admin dashboard

- `GET /admin` is protected by `requirePageRole('admin')` and renders `src/views/admin/dashboard.ejs` showing: **“Welcome to the Admin Dashboard”**.

## EJS templates

- `res.locals.currentUser` is set from `req.session?.user || null` in `src/middleware/global.js` (minimal info only; no secrets).

## Public routes (unchanged)

Existing public routes remain available (e.g. home, about, trains, trips pages/APIs as implemented, etc.). This work does not broaden authorization to unrelated business routes beyond adding the admin/403 routes described above.

## Test plan (covered by automated tests)

- Signed-out page access to a protected page (e.g. `/admin`) redirects to login.
- Signed-out API access to a protected API route returns JSON 401 with `error.code === "unauthenticated"`.
- Signed-in customer accessing `/admin` is redirected to `/403`; fetching `/403` returns 403.
- Signed-in admin can view `/admin` and sees “Welcome to the Admin Dashboard”.
- Existing public routes continue to work (covered alongside auth route tests in the suite).
