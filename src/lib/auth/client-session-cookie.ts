import {
  ADMIN_SESSION_COOKIE,
  AUTH_BRANCH_COOKIE,
  AUTH_ROLE_COOKIE,
  AUTH_WORKSPACE_COOKIE,
} from "./session-cookie"

const MAX_AGE = 7 * 24 * 60 * 60

export function setAdminSessionCookies(opts: {
  workspace: string
  role: string
  branchId?: string | null
}) {
  if (typeof document === "undefined") return
  document.cookie = `${ADMIN_SESSION_COOKIE}=1; path=/; max-age=${MAX_AGE}; SameSite=Lax`
  document.cookie = `${AUTH_WORKSPACE_COOKIE}=${opts.workspace}; path=/; max-age=${MAX_AGE}; SameSite=Lax`
  document.cookie = `${AUTH_ROLE_COOKIE}=${opts.role}; path=/; max-age=${MAX_AGE}; SameSite=Lax`
  if (opts.branchId) {
    document.cookie = `${AUTH_BRANCH_COOKIE}=${opts.branchId}; path=/; max-age=${MAX_AGE}; SameSite=Lax`
  }
}

export function clearAdminSessionCookies() {
  if (typeof document === "undefined") return
  for (const name of [
    ADMIN_SESSION_COOKIE,
    AUTH_WORKSPACE_COOKIE,
    AUTH_ROLE_COOKIE,
    AUTH_BRANCH_COOKIE,
  ]) {
    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`
  }
}