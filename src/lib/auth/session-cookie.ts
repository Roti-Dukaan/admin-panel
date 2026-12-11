/** Set on login; middleware treats absence as unauthenticated (avoids stale workspace cookies). */
export const ADMIN_SESSION_COOKIE = "rd-admin-session"

export const AUTH_ROLE_COOKIE = "user-role"
export const AUTH_WORKSPACE_COOKIE = "workspace"
export const AUTH_BRANCH_COOKIE = "branch-id"

export function hasAdminSessionCookie(cookieHeader: string | undefined | null): boolean {
  if (!cookieHeader) return false
  return cookieHeader.includes(`${ADMIN_SESSION_COOKIE}=1`)
}