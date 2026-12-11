"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { isSidebarRoute, SidebarProvider } from "@/components/layout/sidebar-provider"
import { AdminAuthGuard } from "@/features/admin-auth/components/AdminAuthGuard"
import { BranchOrderAlertProvider } from "@/features/orders/components/BranchOrderAlertProvider"
import { useWorkspace } from "@/contexts/WorkspaceContext"
import { hydrateAdminAuth } from "@/lib/auth/hydrate-admin-auth"
import { markAlertSessionStart } from "@/lib/realtime/alert-session"

const PUBLIC_ROUTES = ["/login", "/invitations"]

function isPublicRoute(pathname: string): boolean {
  return pathname === "/" || PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
}

const AUTH_GUARD_ROUTES = ["/delivery"]

function isAuthGuardRoute(pathname: string): boolean {
  return AUTH_GUARD_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  )
}
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { isBranchManager } = useWorkspace()
  const showSidebar = isSidebarRoute(pathname)
  const needsAuth = showSidebar || isAuthGuardRoute(pathname)
  const [authReady, setAuthReady] = React.useState(false)

  const isPublic = isPublicRoute(pathname)

  React.useEffect(() => {
    markAlertSessionStart()
    return hydrateAdminAuth(() => setAuthReady(true))
  }, [])

  // Public routes (login, invitations) render immediately — never block behind auth hydration.
  if (!authReady && !isPublic) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
      </div>
    )
  }

  const page = showSidebar ? (
    <SidebarProvider>
      <AdminAuthGuard>{children}</AdminAuthGuard>
    </SidebarProvider>
  ) : needsAuth ? (
    <AdminAuthGuard>{children}</AdminAuthGuard>
  ) : (
    children
  )

  if (isBranchManager && !isPublicRoute(pathname)) {
    return <BranchOrderAlertProvider>{page}</BranchOrderAlertProvider>
  }

  return <>{page}</>
}