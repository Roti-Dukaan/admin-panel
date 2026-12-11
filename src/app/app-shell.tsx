"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { isSidebarRoute, SidebarProvider } from "@/components/layout/sidebar-provider"
import { AdminAuthGuard } from "@/features/admin-auth/components/AdminAuthGuard"
import { BranchOrderAlertProvider } from "@/features/orders/components/BranchOrderAlertProvider"
import { useWorkspace } from "@/contexts/WorkspaceContext"
import { useAdminAuthStore } from "@/features/admin-auth/store/admin-auth-store"
import { hydrateAdminAuth } from "@/lib/auth/hydrate-admin-auth"
import { markAlertSessionStart } from "@/lib/realtime/alert-session"
import { clearAdminSessionCookies } from "@/lib/auth/client-session-cookie"

const PUBLIC_ROUTES = ["/login", "/invitations"]

function isPublicRoute(pathname: string): boolean {
  return pathname === "/" || PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { isBranchManager } = useWorkspace()
  const isAuthenticated = useAdminAuthStore((s) => s.isAuthenticated)
  const showSidebar = isSidebarRoute(pathname)
  const [authReady, setAuthReady] = React.useState(false)

  const isPublic = isPublicRoute(pathname)

  React.useEffect(() => {
    markAlertSessionStart()
    return hydrateAdminAuth(() => {
      const state = useAdminAuthStore.getState()
      if (!state.isAuthenticated && !state.accessToken) {
        clearAdminSessionCookies()
      }
      setAuthReady(true)
    })
  }, [])

  if (!authReady && !isPublic) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
      </div>
    )
  }

  if (authReady && !isPublic && !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
      </div>
    )
  }

  if (isPublic) {
    return <>{children}</>
  }

  const guardedContent =
    showSidebar ? (
      <SidebarProvider>
        {children}
      </SidebarProvider>
    ) : (
      children
    )

  const page = <AdminAuthGuard>{guardedContent}</AdminAuthGuard>

  if (isBranchManager) {
    return <BranchOrderAlertProvider>{page}</BranchOrderAlertProvider>
  }

  return page
}