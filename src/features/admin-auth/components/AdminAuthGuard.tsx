"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAdminAuthStore } from "../store/admin-auth-store"
import {
  isDeliveryBoyAllowedPath,
  resolvePrimaryRole,
  workspaceFromRole,
} from "../utils/role-utils"
import { isSuperAdminRoute } from "@/lib/rbac/super-admin-routes"
import { setAdminSessionCookies } from "@/lib/auth/client-session-cookie"

const PUBLIC_PATHS = ["/login", "/invitations"]

function syncAuthCookies(state: ReturnType<typeof useAdminAuthStore.getState>) {
  if (typeof document === "undefined") return
  if (!state.isAuthenticated) return

  const role = state.role || resolvePrimaryRole(state.user?.roles ?? [])
  const workspace = state.workspace || workspaceFromRole(role)

  if (workspace && role) {
    setAdminSessionCookies({
      workspace,
      role,
      branchId: state.branchId,
    })
  }
}

export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const isAuthenticated = useAdminAuthStore((s) => s.isAuthenticated)
  const workspace = useAdminAuthStore((s) => s.workspace)
  const role = useAdminAuthStore((s) => s.role)

  const isPublic =
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    pathname === "/"

  React.useLayoutEffect(() => {
    const state = useAdminAuthStore.getState()
    syncAuthCookies(state)

    if (!state.isAuthenticated && !isPublic) {
      const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : ""
      router.replace(`/login${next}`)
      return
    }

    const currentWorkspace =
      state.workspace || workspaceFromRole(state.role)

    if (state.isAuthenticated && (pathname === "/login" || pathname === "/")) {
      if (currentWorkspace === "DELIVERY_BOY") {
        router.replace("/delivery")
      } else if (currentWorkspace === "BRANCH_MANAGER") {
        router.replace("/branch/dashboard")
      } else {
        router.replace("/dashboard")
      }
      return
    }

    if (
      state.isAuthenticated &&
      currentWorkspace === "DELIVERY_BOY" &&
      !isPublic &&
      !isDeliveryBoyAllowedPath(pathname)
    ) {
      router.replace("/delivery")
      return
    }

    if (
      state.isAuthenticated &&
      currentWorkspace === "BRANCH_MANAGER" &&
      !isPublic &&
      isSuperAdminRoute(pathname)
    ) {
      router.replace("/branch/dashboard")
    }
  }, [pathname, router, isAuthenticated, workspace, role, isPublic])

  if (isPublic) return <>{children}</>

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
      </div>
    )
  }

  return <>{children}</>
}