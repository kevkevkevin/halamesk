import { createClerkClient } from "@clerk/backend";

export class CmsHttpError extends Error {
  constructor(message, status = 500, code = "CMS_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function allowedOrigins() {
  const configured = (process.env.CMS_ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const automatic = [
    "https://halamesk.com",
    "https://www.halamesk.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null,
  ].filter(Boolean);
  return [...new Set([...configured, ...automatic])];
}

export async function requireCmsAdmin(request) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  const publishableKey = process.env.CLERK_PUBLISHABLE_KEY || process.env.VITE_CLERK_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!secretKey || !publishableKey) {
    throw new CmsHttpError("CMS authentication is not configured.", 503, "CMS_AUTH_NOT_CONFIGURED");
  }

  const clerk = createClerkClient({ secretKey, publishableKey });
  const requestState = await clerk.authenticateRequest(request, {
    authorizedParties: allowedOrigins(),
  });

  if (!requestState.isAuthenticated) {
    throw new CmsHttpError("Sign in is required.", 401, "CMS_UNAUTHORIZED");
  }

  const auth = requestState.toAuth();
  const allowedUserIds = (process.env.CMS_ADMIN_USER_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (allowedUserIds.length && !allowedUserIds.includes(auth.userId)) {
    throw new CmsHttpError("This account is not authorized to manage Halamesk.", 403, "CMS_FORBIDDEN");
  }

  return auth;
}

export function cmsErrorResponse(error) {
  const status = error?.status || 500;
  const code = error?.code || "CMS_ERROR";
  const message = status >= 500 && code === "CMS_ERROR" ? "The CMS could not complete this request." : error.message;
  return Response.json({ error: message, code }, { status });
}
