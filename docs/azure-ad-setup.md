# Azure AD Authentication Setup

Developer documentation for Azure AD (Microsoft Entra ID) authentication in the kvenno-app lab-reports SPA.

## Overview

The lab-reports app uses Microsoft Authentication Library (MSAL.js) to authenticate users with their Kvennaskólinn school accounts (`@kvenno.is`). Authentication is implemented client-side using the redirect flow -- no backend auth server is needed.

Key libraries:

- `@azure/msal-browser` -- Core authentication library
- `@azure/msal-react` -- React integration (hooks, components, provider)

## Azure AD App Registration

To configure authentication, an App Registration is needed in the Azure AD (Microsoft Entra ID) portal.

### Required Settings

1. **Supported account types**: Single tenant (Kvennaskólinn organization only)
2. **Platform**: Single-page application (SPA)
3. **Redirect URIs**:
   - Production: `https://kvenno.app/auth/callback`
   - Development: `http://localhost:5173/auth/callback` -- this is what the app actually sends (`authConfig.ts`, verified 2026-08-17); 5173 is Vite's default port and no app sets `server.port`, so a second dev server running first will shift it. Override with `VITE_REDIRECT_URI` and register whatever value you use. If the registration currently lists port 3000, dev login will fail with AADSTS50011.
4. **API permissions**: `User.Read` (delegated) -- for basic profile info (name, email)

### Important Notes

- The app uses a **centralized redirect URI** (`/auth/callback`) rather than per-deployment-path URIs. This allows the same registration to work for lab-reports deployed at both `/efnafraedi/2-ar/lab-reports/` and `/efnafraedi/3-ar/lab-reports/`.
- The user's original URL is saved in `sessionStorage` before the redirect and restored after authentication.

## Environment Variables

Set these in the `.env` file for the lab-reports app (or in CI/CD):

```bash
# Required: Azure AD App Registration credentials
VITE_AZURE_CLIENT_ID=your-azure-client-id
VITE_AZURE_TENANT_ID=your-azure-tenant-id

# Optional: Base path for the deployment (set by build script)
VITE_BASE_PATH=/efnafraedi/2-ar/lab-reports/

# Optional: Skip authentication in development
VITE_BYPASS_AUTH=true

# Optional: Override the development redirect URI (default http://localhost:5173/auth/callback)
VITE_REDIRECT_URI=http://localhost:5173/auth/callback
```

The `VITE_AZURE_CLIENT_ID` and `VITE_AZURE_TENANT_ID` values are public (baked into client-side JavaScript at build time). They identify the app but do not grant access on their own.

## Auth Flow

The authentication flow uses MSAL's redirect method:

```
1. User visits a protected page (wrapped in AuthGuard)
2. AuthGuard detects user is not authenticated
3. AuthGuard saves current URL to sessionStorage
4. AuthGuard triggers MSAL loginRedirect() -> user goes to Azure AD login page
5. User authenticates with @kvenno.is credentials
6. Azure AD redirects to /auth/callback with auth response
7. AuthCallback component processes the redirect response
8. AuthCallback reads saved URL from sessionStorage
9. User is navigated back to their original page, now authenticated
```

### MSAL Configuration

Defined in `apps/lab-reports/src/config/authConfig.ts`:

- **Authority**: `https://login.microsoftonline.com/{tenantId}`
- **Redirect URI**: `https://kvenno.app/auth/callback` (production) or `VITE_REDIRECT_URI`, defaulting to `http://localhost:5173/auth/callback` (dev)
- **Cache location**: `sessionStorage`
- **Scopes**: `['User.Read']`
- **navigateToLoginRequestUrl**: `false` (manual navigation handling)

### MSAL Instance

The MSAL `PublicClientApplication` is created once in `apps/lab-reports/src/utils/msalInstance.ts` and shared across the entire app. Do not create multiple instances.

Initialization (`initializeMsal()`) must be called before rendering the app. It:

1. Initializes the MSAL instance
2. Handles any pending redirect promises (if returning from Azure AD)
3. Redirects to the saved return URL if on the `/auth/callback` route

## Teacher Role System

**The server decides who is a teacher** (since 2026-12-24). The browser has no list of teachers
and no role check of its own: `VITE_TEACHER_EMAILS` and `apps/lab-reports/src/utils/roles.ts` are
gone, since a list in the page's JavaScript could be read and a check in the browser could be
skipped.

`LAB_REPORTS_TEACHERS` in `server/.env` lists the teachers' sign-in names or account object ids,
separated by commas. The server reads the signed-in user's ID token (`server/src/lib/auth.ts`,
`server/src/lab-reports/roles.ts`) and answers a teacher with the criteria, the suggested level
for each row of the marking sheet and the lab's reference. Everyone else gets a student's answer,
which holds none of those. With the list empty everyone is a student.

### Adding Teachers

Add the sign-in name to `LAB_REPORTS_TEACHERS` in `server/.env` on the server and restart the
backend. No rebuild of the page is needed.

```bash
LAB_REPORTS_TEACHERS=existing.teacher@kvenno.is,new.teacher@kvenno.is
```

## Components

### AuthButton (`apps/lab-reports/src/components/AuthButton.tsx`)

Login/logout button for the header. Shows:

- "Skra inn" (Log in) with login icon when unauthenticated
- User name + "Skra ut" (Log out) when authenticated

Uses MSAL's `loginRedirect()` and `logoutRedirect()` methods. Styled with the Kvenno design system (orange border, 8px radius).

### AuthGuard (`apps/lab-reports/src/components/AuthGuard.tsx`)

Wrapper component that protects routes/content requiring authentication:

```tsx
<AuthGuard>
  <ProtectedContent />
</AuthGuard>
```

Behavior:

- If user is authenticated, renders children
- If user is not authenticated, saves current URL and triggers redirect login
- Shows a loading spinner during authentication
- Supports `VITE_BYPASS_AUTH=true` in development mode to skip auth

### AuthCallback (`apps/lab-reports/src/components/AuthCallback.tsx`)

Handles the redirect from Azure AD after authentication. Mounted at the `/auth/callback` route.

Behavior:

- Processes the MSAL redirect response
- Extracts the saved return URL from sessionStorage
- Navigates user back to their original page
- Shows loading state while processing
- Shows error state with "Til baka" (Back) button on failure

## Troubleshooting

### Redirect URI mismatch

**Error**: `AADSTS50011: The redirect URI specified in the request does not match...`

**Fix**: Ensure the redirect URI registered in Azure AD portal exactly matches what the app sends. Check:

- Production: `https://kvenno.app/auth/callback`
- Development: `http://localhost:5173/auth/callback` (the `authConfig.ts` default), or whatever `VITE_REDIRECT_URI` is set to
- The URI must include the correct protocol (http vs https) and port. Vite increments the port when 5173 is already taken, which is a common cause of this error locally.

### CORS errors

**Error**: `Access to XMLHttpRequest at 'https://login.microsoftonline.com/...' has been blocked by CORS`

**Fix**: This usually means the app is making API calls instead of using redirect flow. Ensure `loginRedirect()` is used (not `loginPopup()` or direct API calls).

### Token expired / silent token acquisition failed

**Error**: `InteractionRequiredAuthError`

**Fix**: MSAL handles token refresh automatically. If tokens expire and silent refresh fails, the user needs to re-authenticate. The AuthGuard component handles this automatically by triggering a new login redirect.

### Authentication works locally but not in production

**Check**:

1. `VITE_AZURE_CLIENT_ID` and `VITE_AZURE_TENANT_ID` are set in the production build environment
2. The production redirect URI (`https://kvenno.app/auth/callback`) is registered in Azure AD
3. The app is served over HTTPS (required for MSAL in production)

### Auth bypass in development

Set `VITE_BYPASS_AUTH=true` in your `.env` file to skip authentication during local development. This only works when `import.meta.env.DEV` is true (Vite dev server). It will not work in production builds.
